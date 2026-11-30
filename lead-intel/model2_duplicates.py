"""Model 2: duplicate detection (exact email/phone + fuzzy name inside city blocks)."""
import re, itertools, pandas as pd
from rapidfuzz import fuzz
from config import DUP_REVIEW, DUP_HIGH

def _norm(s: str) -> str:
    s = s.lower().replace("hosp.", "hospital")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s)).strip()

def _name_sim(a: str, b: str) -> float:
    sim = fuzz.token_sort_ratio(a, b) / 100
    da, db = set(re.findall(r"\d+", a)), set(re.findall(r"\d+", b))
    if da and db and da != db:       # "Apex Clinic 12" vs "Apex Clinic 21" are different accounts
        sim *= 0.5
    return sim

def find_duplicates(leads: pd.DataFrame) -> pd.DataFrame:
    d = leads.copy()
    d["_n"] = d.name.map(_norm)
    d["_e"] = d.email.str.lower().str.strip()
    d["_p"] = d.phone.astype(str).str.replace(r"\D", "", regex=True)
    byid = d.set_index("lead_id")
    pairs = {}

    # exact matches anywhere in the file
    for key, label in (("_e", "email"), ("_p", "phone")):
        for _, g in d.groupby(key):
            for a, b in itertools.combinations(sorted(g.lead_id), 2):
                pairs.setdefault((a, b), {"exact": True, "fields": set()})["fields"].add(label)

    # fuzzy matches, blocked by city so it stays fast
    for _, g in d.groupby("city"):
        for a, b in itertools.combinations(sorted(g.lead_id), 2):
            ra, rb = byid.loc[a], byid.loc[b]
            if ra.org_type != rb.org_type:
                continue
            sim = _name_sim(ra._n, rb._n)
            if sim >= DUP_REVIEW:
                p = pairs.setdefault((a, b), {"exact": False, "fields": set()})
                p["sim"] = sim
                p["fields"].update(["city", "org_type"] + (["name"] if sim >= DUP_HIGH else []))

    rows = []
    for (a, b), p in pairs.items():
        sim = 1.0 if p["exact"] else p["sim"]
        status = "auto_merge" if p["exact"] else ("review_high" if sim >= DUP_HIGH else "review")
        rows.append(dict(lead_a=a, lead_b=b, name_a=byid.loc[a, "name"], name_b=byid.loc[b, "name"],
                         similarity=round(sim, 3), matched_fields=",".join(sorted(p["fields"])), status=status))
    cols = ["lead_a", "lead_b", "name_a", "name_b", "similarity", "matched_fields", "status"]
    return pd.DataFrame(rows, columns=cols).sort_values("similarity", ascending=False).reset_index(drop=True)

def drop_merged(leads, pairs):
    """Keep the earlier lead of each exact-match pair; fuzzy pairs stay for human review."""
    drop = set(pairs.loc[pairs.status == "auto_merge", "lead_b"])
    return leads[~leads.lead_id.isin(drop)].reset_index(drop=True)

def planted_eval(pairs, leads, first_planted_id=501):
    """Synthetic-data check only: lead_ids >= 501 were planted as duplicates."""
    planted = set(leads.lead_id[leads.lead_id >= first_planted_id])
    found = planted & (set(pairs.lead_a) | set(pairs.lead_b))
    precision = float((pairs.lead_b >= first_planted_id).mean()) if len(pairs) else 0.0
    return dict(planted=len(planted), found=len(found), recall=len(found) / max(1, len(planted)),
                pairs_flagged=len(pairs), precision=precision)
