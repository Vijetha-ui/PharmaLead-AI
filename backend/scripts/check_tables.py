"""Check Supabase tables and print row counts and sample column names.

This script imports the lazy Supabase client via `get_supabase()` and
queries the specified tables. It prints:
    Table name
    Row count
    Column names from the first row (if any)

The script never logs or prints the Supabase URL or KEY.
"""

import json
import os
import sys

# Add backend directory to sys.path so we can import app.supabase_client
script_dir = os.path.dirname(__file__)
backend_dir = os.path.abspath(os.path.join(script_dir, ".."))
sys.path.append(backend_dir)

from app.supabase_client import get_supabase


def check_table(table_name: str) -> None:
    client = get_supabase()
    # Get row count (Supabase returns count in header; request with count=exact)
    count_res = client.from_(table_name).select("*", count="exact").execute()
    row_count = getattr(count_res, "count", len(count_res.data) if count_res.data else 0)
    # Get a sample row
    sample_res = client.from_(table_name).select("*").limit(1).execute()
    sample = sample_res.data[0] if sample_res.data else {}
    columns = list(sample.keys())
    print(f"Table: {table_name}")
    print(f"Row count: {row_count}")
    print(f"Columns: {', '.join(columns) if columns else '(none)'}")
    print()


def main():
    for tbl in ["leads", "reps"]:
        try:
            check_table(tbl)
        except Exception as e:
            print(f"Error checking {tbl}: {e}")


if __name__ == "__main__":
    main()
