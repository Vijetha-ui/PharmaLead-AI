import numpy as np, pandas as pd
from config import INTENT_STRENGTH

CAT = ["org_type", "source", "intent", "product_interest", "territory"]
NUM = ["website_visits", "webinar_attended", "est_value_lakh", "days_since_contact",
       "engagement", "recency_weight", "intent_strength", "log_value", "territory_fit", "source_rate"]

def source_rates(train_df: pd.DataFrame, prior_strength: int = 20):
    """Smoothed historical conversion rate per source. Fit on the TRAIN split only (avoids leakage)."""
    base = float(train_df.converted.mean())
    g = train_df.groupby("source").converted.agg(["sum", "count"])
    rate = (g["sum"] + prior_strength * base) / (g["count"] + prior_strength)
    return rate.to_dict(), base

def build_features(df: pd.DataFrame, reps: pd.DataFrame, rate_map: dict, base_rate: float) -> pd.DataFrame:
    X = df[CAT + ["website_visits", "webinar_attended", "est_value_lakh", "days_since_contact"]].copy()
    X["engagement"] = df.website_visits + 2 * df.webinar_attended
    X["recency_weight"] = np.exp(-df.days_since_contact / 30.0)
    X["intent_strength"] = df.intent.map(INTENT_STRENGTH)
    X["log_value"] = np.log1p(df.est_value_lakh)
    avail = reps[reps.available == 1]
    covered = set(zip(avail.territory, avail.specialty))   # an available rep covers this region + product
    X["territory_fit"] = [int((t, p) in covered) for t, p in zip(df.territory, df.product_interest)]
    X["source_rate"] = df.source.map(rate_map).fillna(base_rate)
    return X[CAT + NUM]
