"""Supabase client lazy loader.

Loads SUPABASE_URL and SUPABASE_KEY from backend/.env using python-dotenv.
Creates a Supabase client on the first call and caches it.
Raises RuntimeError with a clear message if the variables are missing.
"""

import os
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from supabase import create_client, Client

# Cached client instance
_client: Optional[Client] = None

def _load_env() -> None:
    """Load the .env file located at the project root (backend/.env)."""
    env_path = Path(__file__).resolve().parents[1] / ".env"
    load_dotenv(dotenv_path=env_path)

def get_supabase() -> Client:
    """Return a singleton Supabase client.

    The client is created on the first call after loading environment
    variables. If the required variables are missing, a RuntimeError is
    raised so the server (and the /health endpoint) can still start.
    """
    global _client
    if _client is not None:
        return _client

    _load_env()
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")
    if not url or not key:
        raise RuntimeError(
            "Supabase environment variables not set. Check backend/.env for SUPABASE_URL and SUPABASE_KEY."
        )
    _client = create_client(url, key)
    return _client
