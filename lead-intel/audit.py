import json, time
from config import OUT_DIR

def audit(event: str, **fields):
    """Append one line per score / assignment / email to outputs/audit_log.jsonl."""
    OUT_DIR.mkdir(exist_ok=True)
    with open(OUT_DIR / "audit_log.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%d %H:%M:%S"), "event": event, **fields}, default=str) + "\n")
