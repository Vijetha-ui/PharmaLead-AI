"""FastAPI application entry point

Provides health check and data endpoints for the PharmaLead AI backend.
All Supabase interactions are performed lazily via `get_supabase()` to
avoid import‑time failures when environment variables are missing.
"""

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
import os
from dotenv import load_dotenv

# Load .env (project root) – this does not raise if vars are missing.
load_dotenv()

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="PharmaLead AI Backend")

# Add CORS middleware – allow the two local dev origins, any method/header, no credentials.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)



# Import the lazy Supabase loader
from .supabase_client import get_supabase


@app.get("/health")
def health_check():
    """Simple health check endpoint used by monitoring tools.
    Returns a JSON object indicating the service is up.
    """
    return {"status": "ok"}


# ---------------------------------------------------------------------------
# Leads endpoint – supports filtering, pagination, and sorting.
# ---------------------------------------------------------------------------
from typing import Optional, List, Dict

@app.get("/leads")
def get_leads(
    priority: Optional[str] = None,
    city: Optional[str] = None,
    status: Optional[str] = None,
    territory: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
):
    """Return a list of leads.
    Filters are applied only when the corresponding query parameter is
    provided. Results are sorted by `score` descending.
    """
    try:
        client = get_supabase()
        query = client.from_("leads").select("*")
        if priority:
            query = query.eq("band", priority)
        if city:
            query = query.eq("city", city)
        if status:
            query = query.eq("status", status)
        if territory:
            query = query.eq("territory", territory)
        # Supabase pagination uses range start‑end inclusive.
        start = offset
        end = offset + limit - 1
        query = query.order("score", desc=True).range(start, end)
        res = query.execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ---------------------------------------------------------------------------
# Single lead lookup
# ---------------------------------------------------------------------------
@app.get("/leads/{lead_id}")
def get_lead_by_id(lead_id: int):
    """Return a single lead by its `lead_id`. 404 if not found."""
    try:
        client = get_supabase()
        res = client.from_("leads").select("*").eq("lead_id", lead_id).single().execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Lead not found")
        return res.data
    except HTTPException:
        raise
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ---------------------------------------------------------------------------
# Reps endpoint
# ---------------------------------------------------------------------------
@app.get("/reps")
def get_reps():
    """Return all reps."""
    try:
        client = get_supabase()
        res = client.from_("reps").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": str(e)})


# ---------------------------------------------------------------------------
# Dashboard statistics aggregation (paging through leads)
# ---------------------------------------------------------------------------
@app.get("/dashboard/stats")
def get_dashboard_stats():
    """Aggregate various lead statistics.
    Data is fetched in pages of 1000 rows to avoid large payloads.
    """
    try:
        client = get_supabase()
        page_size = 1000
        start = 0
        total_leads = 0
        by_priority: Dict[str, int] = {}
        by_status: Dict[str, int] = {}
        escalations = 0
        missing_consent = 0
        total_estimated_value = 0.0
        leads_per_rep: Dict[str, int] = {}

        while True:
            res = (
                client.from_("leads")
                .select("band,status,escalate_to_manager,consent,est_value_lakh,assigned_rep")
                .range(start, start + page_size - 1)
                .execute()
            )
            rows = res.data or []
            if not rows:
                break
            for row in rows:
                total_leads += 1
                # priority (band)
                band = row.get("band")
                if band:
                    by_priority[band] = by_priority.get(band, 0) + 1
                # status
                st = row.get("status")
                if st:
                    by_status[st] = by_status.get(st, 0) + 1
                # escalations – treat truthy values as escalation
                esc = row.get("escalate_to_manager")
                if esc in (True, 1, "true", "1"):
                    escalations += 1
                # missing consent – false / 0 / "false"
                cons = row.get("consent")
                if cons in (False, 0, "false", "0"):
                    missing_consent += 1
                # estimated value – assume numeric, ignore None
                val = row.get("est_value_lakh")
                if isinstance(val, (int, float)):
                    total_estimated_value += val
                # leads per rep – ignore empty or null
                rep = row.get("assigned_rep")
                if rep:
                    leads_per_rep[rep] = leads_per_rep.get(rep, 0) + 1
            start += page_size

        return {
            "total_leads": total_leads,
            "by_priority": by_priority,
            "by_status": by_status,
            "escalations": escalations,
            "missing_consent": missing_consent,
            "total_estimated_value_lakh": total_estimated_value,
            "leads_per_rep": leads_per_rep,
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": str(e)})
