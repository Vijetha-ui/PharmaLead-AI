"""Model 1: calibrated lead score with SHAP reasons and a 'what would raise this score' hint."""
import math, numpy as np, pandas as pd
import shap
from xgboost import XGBClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, brier_score_loss, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from config import SEED, XGB_PARAMS, HOT, WARM
from features import CAT, NUM, build_features, source_rates

def make_pre():
    return ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT),
        ("num", StandardScaler(), NUM)])

def precision_at_top(y, p, frac=0.2):
    k = max(1, math.ceil(frac * len(y)))
    idx = np.argsort(-np.asarray(p))[:k]
    return float(np.asarray(y)[idx].mean())

def band(score, hot=HOT, warm=WARM):
    return np.where(score >= hot, "Hot", np.where(score >= warm, "Warm", "Cold"))

# Only things a rep can actually change are used in the "what would raise this score?" hint.
ACTIONS = [("intent", "Demo Request", "Booking a demo"),
           ("webinar_attended", 1, "Getting them to attend a webinar")]

class LeadScorer:
    def fit(self, df: pd.DataFrame, reps: pd.DataFrame):
        self.reps = reps
        train, test = train_test_split(df, test_size=0.2, stratify=df.converted, random_state=SEED)
        self.train_ids = set(train.lead_id)
        self.rate_map, self.base_rate = source_rates(train)
        Xtr, Xte = self._X(train), self._X(test)
        ytr, yte = train.converted.values, test.converted.values

        # 1) baseline: logistic regression
        self.logreg = Pipeline([("pre", make_pre()), ("clf", LogisticRegression(max_iter=2000))]).fit(Xtr, ytr)
        # 2) raw XGBoost (used by SHAP)
        self.pre = make_pre().fit(Xtr)
        self.xgb = XGBClassifier(**XGB_PARAMS).fit(self.pre.transform(Xtr), ytr)
        self.explainer = shap.TreeExplainer(self.xgb)
        # 3) calibrated XGBoost (cross-validated inside the training split; test set untouched)
        self.cal = CalibratedClassifierCV(
            Pipeline([("pre", make_pre()), ("clf", XGBClassifier(**XGB_PARAMS))]),
            cv=5, method="sigmoid").fit(Xtr, ytr)

        p_lr = self.logreg.predict_proba(Xte)[:, 1]
        p_raw = self.xgb.predict_proba(self.pre.transform(Xte))[:, 1]
        p_cal = self.cal.predict_proba(Xte)[:, 1]
        tn, fp, fn, tp = confusion_matrix(yte, p_cal >= WARM / 100).ravel()
        self.metrics = dict(
            n_train=len(train), n_test=len(test), base_rate=float(df.converted.mean()),
            auc_logreg=roc_auc_score(yte, p_lr), auc_xgb_raw=roc_auc_score(yte, p_raw),
            auc_xgb_calibrated=roc_auc_score(yte, p_cal),
            precision_top20_logreg=precision_at_top(yte, p_lr),
            precision_top20_xgb=precision_at_top(yte, p_cal),
            brier_raw=brier_score_loss(yte, p_raw), brier_calibrated=brier_score_loss(yte, p_cal),
            confusion_at_warm_threshold=dict(tn=int(tn), fp=int(fp), fn=int(fn), tp=int(tp)),
            note="Synthetic data: metrics reflect how the labels were generated, not real-world performance.")
        self.test = dict(y=yte, p_lr=p_lr, p_raw=p_raw, p_cal=p_cal)
        return self

    def _X(self, df):
        return build_features(df, self.reps, self.rate_map, self.base_rate)

    def predict_proba(self, df):
        return self.cal.predict_proba(self._X(df))[:, 1]

    # ---------- explanations ----------
    def explain(self, df):
        """Top-3 SHAP reasons per lead. One-hot columns are summed back into their original feature,
        so you see 'intent = Demo Request' rather than separate yes/no columns.
        SHAP values are in log-odds units of the raw XGBoost model."""
        X = self._X(df)
        sv = np.asarray(self.explainer.shap_values(self.pre.transform(X)))
        enc = self.pre.named_transformers_["cat"]
        groups, pos = [], 0                       # (label, column indices in sv)
        for c, cats in zip(CAT, enc.categories_):
            groups.append((c, list(range(pos, pos + len(cats))))); pos += len(cats)
        groups += [(n, [pos + i]) for i, n in enumerate(NUM)]
        grouped = np.column_stack([sv[:, idx].sum(1) for _, idx in groups])
        labels = [g for g, _ in groups]
        reasons = []
        for i in range(len(X)):
            top = np.argsort(-np.abs(grouped[i]))[:3]
            reasons.append("; ".join(
                f"{'+' if grouped[i, j] > 0 else '-'} {labels[j]} = {X.iloc[i][labels[j]] if labels[j] in CAT else round(float(X.iloc[i][labels[j]]), 1)}"
                for j in top))
        return reasons, grouped, labels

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
        return [t if g >= 1 else "" for t, g in zip(best_txt, best_gain)]
