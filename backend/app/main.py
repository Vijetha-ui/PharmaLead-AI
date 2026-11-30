# FastAPI application entry point

from fastapi import FastAPI
import os
from dotenv import load_dotenv

# Load environment variables from .env (if present)
load_dotenv()

# Load Supabase connection info from environment (placeholders for now)
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

app = FastAPI(title="PharmaLead AI Backend")

# Import the Supabase client singleton
from ..supabase_client import supabase
from fastapi.responses import JSONResponse


@app.get("/health")
def health_check():
    """Simple health check endpoint used by monitoring tools.

    Returns a JSON object indicating the service is up.
    """
    return {"status": "ok"}

# ---------------------------------------------------------------------------
# Data endpoints – fetch rows from Supabase tables and return JSON.
# Each endpoint uses the shared `supabase` client defined in supabase_client.py.
# Errors (e.g., network issues or missing tables) are caught and reported as
# a 500 JSON response with a clear message.
# ---------------------------------------------------------------------------

@app.get("/leads")
def get_leads():
    try:
        res = supabase.from_("leads").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Unable to fetch leads: {e}"})

@app.get("/reps")
def get_reps():
    try:
        res = supabase.from_("reps").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Unable to fetch reps: {e}"})

@app.get("/assignments")
def get_assignments():
    try:
        res = supabase.from_("assignments").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Unable to fetch assignments: {e}"})

@app.get("/opportunities")
def get_opportunities():
    try:
        res = supabase.from_("opportunities").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Unable to fetch opportunities: {e}"})

@app.get("/interactions")
def get_interactions():
    try:
        res = supabase.from_("interactions").select("*").execute()
        return res.data
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Unable to fetch interactions: {e}"})
