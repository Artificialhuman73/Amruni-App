"""Consent records (SRS FR-010, FR-011, FR-012).

One row per consent *event*, never edited: agreeing and withdrawing are both
new rows, so the history shows what she agreed to, which notice text she saw,
when, and through which channel. `current` is the latest event per purpose.
Withdrawing an optional consent only records the withdrawal here; stopping the
processing it covered (e.g. research use) is the job of whatever reads it.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .auth import current_user
from .db import get_db

router = APIRouter()

PURPOSES = ("account", "health_data", "teleconsultation", "assessment", "research", "analytics", "sharing")
# These cannot be withdrawn while the account stays open; closing the account is
# the way to withdraw them (SRS FR-006).
REQUIRED = ("account", "health_data")


class ConsentBody(BaseModel):
    purpose: str
    granted: bool
    textVersion: str = Field(min_length=1, max_length=32)
    channel: str = Field(default="app", max_length=32)


def _json(row) -> dict:
    return {
        "purpose": row["purpose"],
        "granted": bool(row["granted"]),
        "textVersion": row["text_version"],
        "channel": row["channel"],
        "at": row["created_at"],
    }


@router.get("/me/consents")
def list_consents(user: dict = Depends(current_user)):
    with get_db() as db:
        rows = db.execute(
            "SELECT purpose, granted, text_version, channel, created_at FROM consents "
            "WHERE user_id = ? ORDER BY id",
            (user["id"],),
        ).fetchall()
    history = [_json(r) for r in rows]
    current = {r["purpose"]: r for r in history}  # later rows overwrite earlier ones
    return {"current": current, "history": history[-200:]}


@router.post("/me/consents", status_code=201)
def record_consent(body: ConsentBody, user: dict = Depends(current_user)):
    if body.purpose not in PURPOSES:
        raise HTTPException(422, f"purpose must be one of: {', '.join(PURPOSES)}.")
    if body.purpose in REQUIRED and not body.granted:
        raise HTTPException(409, "This consent is needed to keep an account. To withdraw it, close your account.")
    with get_db() as db:
        cur = db.execute(
            "INSERT INTO consents (user_id, purpose, granted, text_version, channel) VALUES (?, ?, ?, ?, ?)",
            (user["id"], body.purpose, int(body.granted), body.textVersion, body.channel),
        )
        row = db.execute(
            "SELECT purpose, granted, text_version, channel, created_at FROM consents WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
    return _json(row)
