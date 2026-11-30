"""Run the whole pipeline:  python run_all.py   (put leads.csv and reps.csv in this folder)"""
import json, numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.calibration import calibration_curve
from sklearn.metrics import roc_curve

from config import DATA_DIR, OUT_DIR
from audit import audit
from model1_scoring import LeadScorer, assign_bands
from model2_duplicates import find_duplicates, drop_merged, planted_eval
from model3_reps import assign_all
from model4_actions import stalled_status, next_best_action, draft_email

def plots(scorer, contrib, labels):
    t = scorer.test
    fig, ax = plt.subplots(1, 3, figsize=(16, 4.5))
    for key, lab in (("p_lr", "Logistic regression (main)"), ("p_xgb", "XGBoost (comparison)")):
        fpr, tpr, _ = roc_curve(t["y"], t[key]); ax[0].plot(fpr, tpr, label=lab)
    ax[0].plot([0, 1], [0, 1], "k--"); ax[0].set(title="ROC curve (test set)", xlabel="False positive rate", ylabel="True positive rate"); ax[0].legend()
    for key, lab in (("p_lr", "Logistic regression"), ("p_xgb", "XGBoost")):
        fr, mp = calibration_curve(t["y"], t[key], n_bins=5, strategy="quantile"); ax[1].plot(mp, fr, "o-", label=lab)
    ax[1].plot([0, 1], [0, 1], "k--"); ax[1].set(title="Calibration (100 test rows: noisy)", xlabel="Predicted probability", ylabel="Observed rate"); ax[1].legend()
    imp = pd.Series(np.abs(contrib).mean(0), index=labels).sort_values().tail(12)
    ax[2].barh(imp.index, imp.values); ax[2].set(title="Global importance, logistic model (mean |contribution|)")
    plt.tight_layout(); plt.savefig(OUT_DIR / "model_report.png", dpi=130); plt.close()

def main():
    OUT_DIR.mkdir(exist_ok=True)
    leads = pd.read_csv(DATA_DIR / "leads.csv"); reps = pd.read_csv(DATA_DIR / "reps.csv")

    # Model 2 first: duplicates must be removed BEFORE training, or copies leak across train/test
    pairs = find_duplicates(leads); pairs.to_csv(OUT_DIR / "duplicates.csv", index=False)
    print("Duplicates:", planted_eval(pairs, leads)); print(pairs.status.value_counts().to_dict())
    clean = drop_merged(leads, pairs); print(f"Leads: {len(leads)} -> {len(clean)} after merging exact duplicates")

    # Model 1
    scorer = LeadScorer().fit(clean, reps)
    json.dump(scorer.metrics, open(OUT_DIR / "metrics.json", "w"), indent=2)
    print(json.dumps(scorer.metrics, indent=2))

    out = clean.copy()
    out["probability"] = scorer.predict_proba(clean).round(4)
    out["score"] = (out.probability * 100).round(1)
    out["band"] = assign_bands(out.score)
    out["in_training_set"] = out.lead_id.isin(scorer.train_ids)   # scores on training rows are optimistic
    reasons, contrib, labels = scorer.explain(clean)
    out["top_reasons"] = reasons
    out["raise_score_hint"] = scorer.hints(clean)
    plots(scorer, contrib, labels)
    pd.DataFrame({"logistic_mean_abs_contribution": pd.Series(np.abs(contrib).mean(0), index=labels),
                  "xgboost_mean_abs_shap": scorer.xgb_importance(clean)}).round(4).to_csv(OUT_DIR / "feature_importance.csv")

    # Model 3
    out = out.merge(assign_all(out, reps), on="lead_id", how="left")

    # Model 4
    res = [stalled_status(r) for r in out.itertuples()]
    out["status"] = [x[0] for x in res]; out["escalate_to_manager"] = [x[1] for x in res]; out["risk_flags"] = [x[2] for x in res]
    out["next_action"] = [next_best_action(r) for r in out.itertuples()]
    out.to_csv(OUT_DIR / "scored_leads.csv", index=False)

    for r in out.itertuples():
        audit("score", lead_id=r.lead_id, score=r.score, band=r.band, reasons=r.top_reasons)
        if isinstance(r.assigned_rep, str):
            audit("assignment", lead_id=r.lead_id, rep=r.assigned_rep, match=r.rep_match)

    # Email drafts for the top Hot leads (consent-gated)
    with open(OUT_DIR / "email_drafts.md", "w", encoding="utf-8") as f:
        for r in out[out.band == "Hot"].sort_values("score", ascending=False).head(5).itertuples():
            rep = r.assigned_rep if isinstance(r.assigned_rep, str) else "Sales team"
            body = draft_email(r, rep)
            f.write(f"## {r.name} (lead {r.lead_id}, score {r.score})\n" + (body if body else "_Blocked: no consent._") + "\n\n")

    # Expected pipeline value and the what-if threshold table
    out.assign(expected_value_lakh=out.probability * out.est_value_lakh).groupby("territory").expected_value_lakh \
       .sum().round(1).to_csv(OUT_DIR / "pipeline_value_by_territory.csv")
    print("\nWhat-if band settings (Hot / Warm / Cold counts):")
    for mode, h, w in [("rank", 10, 35), ("rank", 5, 25), ("rank", 15, 50), ("threshold", 40, 30), ("threshold", 50, 30)]:
        b = assign_bands(out.score, mode, h, w)
        unit = "% of leads" if mode == "rank" else " points"
        print(f"  {mode:9s} Hot {h}{unit}, Warm {w}{unit}: {pd.Series(b).value_counts().reindex(['Hot','Warm','Cold']).fillna(0).astype(int).to_dict()}")
    print("\nStalled:", int((out.status == "Stalled").sum()), " Escalate:", int(out.escalate_to_manager.sum()))
    print("Outputs written to", OUT_DIR.resolve())

if __name__ == "__main__":
    main()
