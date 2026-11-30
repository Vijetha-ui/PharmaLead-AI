# FastAPI application entry point

from fastapi import FastAPI
import os
from dotenv import load_dotenv

# Load environment variables from .env (if present)
load_dotenv()

app = FastAPI(title="PharmaLead AI Backend")

@app.get("/health")
def health_check():
    """Simple health check endpoint used by monitoring tools.

    Returns a JSON object indicating the service is up.
    """
    return {"status": "ok"}
