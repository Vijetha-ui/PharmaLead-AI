"""Supabase client singleton.

Loads SUPABASE_URL and SUPABASE_KEY from the environment (via .env) and
creates a single `supabase` client instance that can be imported throughout
the backend.

If the environment variables are missing or the client cannot be created, the
module raises a clear RuntimeError so the FastAPI routes can handle the
failure gracefully.
"""

from dotenv import load_dotenv
import os
from supabase import create_client, Client

# Load .env located at project root (backend/.env is a sibling of this file's
# parent directory). `load_dotenv` will search upwards, so calling it here is
# sufficient.
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "Supabase environment variables not set. Check .env for SUPABASE_URL and SUPABASE_KEY."
    )

# Create the client – this is a lightweight object that can be reused.
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

__all__ = ["supabase"]
