"""Model 1: lead score. Logistic regression is the main model (exact, stable explanations);
XGBoost + SHAP is trained alongside as a comparison."""
import math, numpy as np, pandas as pd
import shap
from xgboost import XGBClassifier
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, brier_score_loss, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

import config
from config import SEED, XGB_PARAMS
from features import CAT, NUM, build_features, source_rates

def make_pre():
    return ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT),
        ("num", StandardScaler(), NUM)])

def precision_at_top(y, p, frac=0.2):
    k = max(1, math.ceil(frac * len(y)))
    return float(np.asarray(y)[np.argsort(-np.asarray(p))[:k]].mean())

def assign_bands(score, mode=None, hot=None, warm=None):
    """Rank mode: top HOT_PCT% = Hot, up to WARM_PCT% = Warm (stable however scores are spread).
    Threshold mode: fixed score cut-offs."""
    mode = mode or config.BAND_MODE
    s = pd.Series(np.asarray(score, dtype=float))
    if mode == "rank":
        hot = config.HOT_PCT if hot is None else hot
        warm = config.WARM_PCT if warm is None else warm
        pct = s.rank(ascending=False, method="first", pct=True) * 100
        return np.where(pct <= hot, "Hot", np.where(pct <= warm, "Warm", "Cold"))
    hot = config.HOT if hot is None else hot
    warm = config.WARM if warm is None else warm
    return np.where(s >= hot, "Hot", np.where(s >= warm, "Warm", "Cold"))

# Only things a rep can actually change are used in the "what would raise this score?" hint.
ACTIONS = [("intent", "Demo Request", "Booking a demo"),
           ("webinar_attended", 1, "Getting them to attend a webinar")]

class LeadScorer:
    def fit(self, df: pd.DataFrame, reps: pd.DataFrame):
        self.reps = reps
        train, test = train_test_split(df, test_size=0.2, stratify=df.converted, random_state=SEED)
        self.train_ids = set(train.lead_id)
        self.rate_map, self.base_rate = source_rates(train)      # train split only: no leakage
        Xtr, Xte = self._X(train), self._X(test)
        ytr, yte = train.converted.values, test.converted.values

        # main model
        self.logreg = Pipeline([("pre", make_pre()), ("clf", LogisticRegression(max_iter=2000))]).fit(Xtr, ytr)
        self.z_mean = self.logreg.named_steps["pre"].transform(Xtr).mean(0)
        # comparison model
        self.pre = make_pre().fit(Xtr)
        self.xgb = XGBClassifier(**XGB_PARAMS).fit(self.pre.transform(Xtr), ytr)
        self.explainer = shap.TreeExplainer(self.xgb)

        p_lr = self.logreg.predict_proba(Xte)[:, 1]
        p_xgb = self.xgb.predict_proba(self.pre.transform(Xte))[:, 1]
        k = math.ceil(config.WARM_PCT / 100 * len(yte))           # flag the top WARM_PCT% as Warm-or-better
        flagged = np.zeros(len(yte), dtype=bool); flagged[np.argsort(-p_lr)[:k]] = True
        tn, fp, fn, tp = confusion_matrix(yte, flagged).ravel()
        self.metrics = dict(
            n_train=len(train), n_test=len(test), base_rate=float(df.converted.mean()),
            auc_logreg=roc_auc_score(yte, p_lr), auc_xgb=roc_auc_score(yte, p_xgb),
            precision_top20_logreg=precision_at_top(yte, p_lr), precision_top20_xgb=precision_at_top(yte, p_xgb),
            brier_logreg=brier_score_loss(yte, p_lr), brier_xgb=brier_score_loss(yte, p_xgb),
            confusion_logreg_top_warm_pct=dict(tn=int(tn), fp=int(fp), fn=int(fn), tp=int(tp)),
            note="Synthetic data: metrics reflect how the labels were generated, not real-world performance. "
                 "Test set is only 100 rows, so calibration bins are noisy.")
        self.test = dict(y=yte, p_lr=p_lr, p_xgb=p_xgb)
        return self

    def _X(self, df):
        return build_features(df, self.reps, self.rate_map, self.base_rate)

    def predict_proba(self, df):
        return self.logreg.predict_proba(self._X(df))[:, 1]

    # ---------- explanations ----------
    def _groups(self):
        """Map the one-hot columns back to their original feature so reasons read 'intent = Demo Request'."""
        enc = self.pre.named_transformers_["cat"]
        groups, pos = [], 0
        for c, cats in zip(CAT, enc.categories_):
            groups.append((c, list(range(pos, pos + len(cats))))); pos += len(cats)
        return groups + [(n, [pos + i]) for i, n in enumerate(NUM)]

    def _group_sum(self, contrib):
        groups = self._groups()
        return np.column_stack([contrib[:, idx].sum(1) for _, idx in groups]), [g for g, _ in groups]

    def explain(self, df):
        """Exact per-feature contributions (log-odds) of the logistic model: coef x (value - training mean).
        Returns top-3 reasons per lead, the grouped contribution matrix and its labels."""
        X = self._X(df)
        Z = self.logreg.named_steps["pre"].transform(X)
        contrib = (Z - self.z_mean) * self.logreg.named_steps["clf"].coef_[0]
        grouped, labels = self._group_sum(contrib)
        reasons = []
        for i in range(len(X)):
            top = np.argsort(-np.abs(grouped[i]))[:3]
            reasons.append("; ".join(
                f"{'+' if grouped[i, j] > 0 else '-'} {labels[j]} = "
                f"{X.iloc[i][labels[j]] if labels[j] in CAT else round(float(X.iloc[i][labels[j]]), 1)}"
                for j in top))
        return reasons, grouped, labels

    def xgb_importance(self, df):
        """Mean |SHAP| of the comparison XGBoost model, per original feature."""
        sv = np.asarray(self.explainer.shap_values(self.pre.transform(self._X(df))))
        grouped, labels = self._group_sum(sv)
        return pd.Series(np.abs(grouped).mean(0), index=labels)

    def hints(self, df):
        """Re-score with one actionable input changed; report the best gain in points."""
        base = self.predict_proba(df)
        best_gain = np.zeros(len(df)); best_txt = np.array([""] * len(df), dtype=object)
        for col, val, label in ACTIONS:
            d2 = df.copy(); d2[col] = val
            gain = (self.predict_proba(d2) - base) * 100
            gain = np.where(df[col].values == val, 0, gain)
            better = gain > best_gain
            best_gain = np.where(better, gain, best_gain)
            best_txt = np.where(better, [f"{label} would add about {g:.0f} points" for g in gain], best_txt)
        return [t if g >= config.MIN_HINT_POINTS else "" for t, g in zip(best_txt, best_gain)]
