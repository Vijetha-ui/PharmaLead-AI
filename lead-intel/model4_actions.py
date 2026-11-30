"""Model 4: stalled/risk rules, next-best-action rules, and consent-gated email drafting."""
import os
from config import STALLED_DAYS, ESCALATE_DAYS, LLM_MODEL
from audit import audit

def stalled_status(r):
    stalled = r.band in ("Hot", "Warm") and r.days_since_contact >= STALLED_DAYS
    escalate = r.band in ("Hot", "Warm") and r.days_since_contact >= ESCALATE_DAYS
    flags = []
    if r.band == "Hot" and r.website_visits <= 1 and r.webinar_attended == 0:
        flags.append("high score but little engagement")
    if r.consent == 0:
        flags.append("missing consent")
    return ("Stalled" if stalled else "Active"), escalate, "; ".join(flags)

def next_best_action(r):
    """Rules decide the action; the LLM only writes the wording."""
    if r.intent == "Demo Request":            # a demo request always gets a call, whatever the band
        return "Call within 24h and book a demo"
    if r.band == "Hot":
        if r.intent == "Demo Request":
            return "Call within 24h and book a demo"
        if r.intent == "Quotation Request":
            return "Send quotation and call within 24h"
        return "Call within 48h and qualify the need"
    if r.band == "Warm":
        return "Email product material and follow up in a week"
    return "Add to nurture campaign"

def _llm(prompt):
    if not os.getenv("ANTHROPIC_API_KEY"):
        return None
    try:
        import anthropic
        msg = anthropic.Anthropic().messages.create(
            model=LLM_MODEL, max_tokens=400, messages=[{"role": "user", "content": prompt}])
        return msg.content[0].text.strip()
    except Exception:
        return None   # fall back to the template

def draft_email(r, rep_name):
    if r.consent == 0:
        audit("email_blocked", lead_id=r.lead_id, reason="no consent")
        return None
    action = next_best_action(r)
    prompt = (f"Write a short, polite sales email (under 120 words) from {rep_name} to {r.name} "
              f"({r.org_type} in {r.city}). They showed interest in {r.product_interest} via {r.intent}. "
              f"Planned next step: {action}. Do not invent facts, prices or discounts.")
    body = _llm(prompt)
    used = "llm"
    if body is None:
        used = "template"
        body = (f"Hello {r.name} team,\n\nThank you for your interest in our {r.product_interest} range. "
                f"I would be glad to arrange a short call at a time that suits you.\n\nRegards,\n{rep_name}")
    audit("email_drafted", lead_id=r.lead_id, rep=rep_name, source=used)
    return body
