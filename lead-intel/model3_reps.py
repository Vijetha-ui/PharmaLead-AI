"""Model 3: transparent weighted rep recommendation with reasons and load caps."""
import pandas as pd
from config import REP_WEIGHTS as W, REP_CAP

def match(lead, rep, open_leads):
    terr = 1.0 if rep.city == lead.city else 0.5 if rep.territory == lead.territory else 0.0
    spec = float(rep.specialty == lead.product_interest)
    seg = float(rep.segment == lead.org_type)
    work = min(open_leads / REP_CAP, 1.0)
    rel = 0.0   # no relationship history in the data; weight kept so you can plug it in later
    score = (W["territory"] * terr + W["specialty"] * spec + W["segment"] * seg
             + W["workload"] * (1 - work) + W["relationship"] * rel)
    why = []
    if terr == 1: why.append("same city")
    elif terr == .5: why.append("same region")
    if spec: why.append(f"specialises in {lead.product_interest}")
    if seg: why.append(f"handles {lead.org_type} accounts")
    why.append(f"{open_leads} open leads")
    return round(score, 3), ", ".join(why)

def recommend(lead, reps, loads, top=3):
    out = []
    for r in reps.itertuples():
        if r.available != 1 or loads[r.rep_id] >= REP_CAP:
            continue
        s, why = match(lead, r, loads[r.rep_id])
        out.append(dict(rep_id=r.rep_id, rep=r.name, match=s, reason=why))
    return sorted(out, key=lambda x: -x["match"])[:top]

def assign_all(scored: pd.DataFrame, reps: pd.DataFrame) -> pd.DataFrame:
    """Hot/Warm leads only. Highest expected value picks first; each assignment raises that rep's load."""
    loads = dict(zip(reps.rep_id, reps.open_leads))
    todo = scored[scored.band.isin(["Hot", "Warm"])].copy()
    todo["_ev"] = todo.probability * todo.est_value_lakh
    rows = []
    for lead in todo.sort_values("_ev", ascending=False).itertuples():
        recs = recommend(lead, reps, loads)
        if not recs:
            rows.append(dict(lead_id=lead.lead_id, assigned_rep="UNASSIGNED (no capacity)", rep_match=None,
                             rep_reason="", top3_reps=""))
            continue
        loads[recs[0]["rep_id"]] += 1
        rows.append(dict(lead_id=lead.lead_id, assigned_rep=recs[0]["rep"], rep_match=recs[0]["match"],
                         rep_reason=recs[0]["reason"],
                         top3_reps=" | ".join(f'{r["rep"]} ({r["match"]})' for r in recs)))
    return pd.DataFrame(rows)
