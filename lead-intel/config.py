"""All tunable business settings live here."""
from pathlib import Path

DATA_DIR = Path(".")          # folder holding leads.csv and reps.csv
OUT_DIR = Path("outputs")
SEED = 42

# --- Model 1: scoring bands (score = calibrated probability x 100) ---
# With a ~30% base rate, calibrated scores rarely exceed 60, so 70/40 gives almost no Hot leads.
# Check the what-if table printed by run_all.py and tune these two numbers.
HOT, WARM = 50, 30
INTENT_STRENGTH = {"Demo Request": 3, "Quotation Request": 2, "Product Inquiry": 1, "General Inquiry": 0}
XGB_PARAMS = dict(n_estimators=150, max_depth=3, learning_rate=0.05,
                  subsample=0.9, eval_metric="logloss", random_state=SEED)

# --- Model 2: duplicates ---
DUP_REVIEW = 0.75             # >= this: send to human review
DUP_HIGH = 0.90               # >= this: strong match, one-click confirm
# exact email/phone match => auto-merge; fuzzy matches are never merged automatically

# --- Model 3: rep recommendation (weights should sum to 1) ---
REP_WEIGHTS = dict(territory=0.35, specialty=0.30, segment=0.15, workload=0.15, relationship=0.05)
REP_CAP = 40                  # max open leads per rep

# --- Model 4: stalled / risk rules ---
STALLED_DAYS = 14
ESCALATE_DAYS = 21

# --- LLM (optional; templates are used if no key or the call fails) ---
LLM_MODEL = "claude-sonnet-5-5"
