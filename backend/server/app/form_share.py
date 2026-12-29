"""Which filled health forms a doctor may read, and which answers in them.

By default a doctor reads what was meant for them: a form sent for an
appointment with them, and the newest form of the kind their specialty asks
for. Nothing else, until the person switches it on. The person can also switch
a form off, or keep single answers private. The doctor is told how many answers
were kept private, never which, so a gap is not read as a "no".

A form sent for an anonymous appointment stays with that appointment. In the
chart, which carries a name, it would tell the doctor who the person was.
"""
import json

from pydantic import BaseModel, Field

from . import crypto
from .db import utcnow_iso

# The same map as formForSpecialty in the app. Anything not listed gets "general".
SPECIALTY_FORMS = {
    "gynaecology": "gynaecology", "pregnancy": "gynaecology", "fertility": "gynaecology", "menopause": "gynaecology", "obstetrics": "gynaecology",
    "mental health": "psychiatry", "psychiatry": "psychiatry", "psychology": "psychiatry",
    "nutrition": "nutrition", "dietetics": "nutrition", "nutrition & dietetics": "nutrition",
    "cardiology": "cardiology", "pulmonology": "pulmonology",
    "orthopaedics": "orthopaedics", "physiotherapy": "orthopaedics", "rheumatology": "orthopaedics",
    "urology": "urology", "nephrology": "urology", "ophthalmology": "ophthalmology",
    "homeopathy": "homeopathy", "ayurveda": "ayurveda", "yoga": "yoga",
    "reiki": "reiki", "holistic healing": "reiki", "counselling": "counselling", "samadhana": "counselling",
}
MAX_FORMS = 100
MAX_HIDDEN = 300


class FormChoice(BaseModel):
    id: str = Field(max_length=80)
    shown: bool
    hidden: list[str] = Field(default_factory=list, max_length=MAX_HIDDEN)


def form_for_specialty(specialty: str | None) -> str:
    t = (specialty or "").strip().lower()
    return SPECIALTY_FORMS.get(t) or next((f for s, f in SPECIALTY_FORMS.items() if s in t), "general")


def _rows(db, user_id: int):
    return db.execute(
        """SELECT s.*, a.doctor_id AS sent_to, COALESCE(a.anonymous, 0) AS sent_anonymously
           FROM intake_submissions s LEFT JOIN appointments a ON a.id = s.appointment_id
           WHERE s.user_id = ? ORDER BY s.submitted_at DESC, s.rowid DESC LIMIT ?""",
        (user_id, MAX_FORMS),
    ).fetchall()


def _choices(db, doctor_id: int, user_id: int) -> dict:
    """The person's own choices for this doctor. The latest one stands, so an answer kept private stays so after a new booking."""
    rows = db.execute(
        "SELECT * FROM form_shares WHERE doctor_id = ? AND user_id = ? ORDER BY updated_at, rowid", (doctor_id, user_id)
    ).fetchall()
    return {r["submission_id"]: r for r in rows}


def forms_for(db, doctor_id: int, user_id: int, share_mode: str = "all") -> list[tuple]:
    """Every form that may be offered to this doctor: (row, shown, hidden answer ids)."""
    doctor = db.execute("SELECT specialty FROM doctors WHERE id = ?", (doctor_id,)).fetchone()
    kind = form_for_specialty(doctor["specialty"] if doctor else None)
    chosen = _choices(db, doctor_id, user_id)
    out, newest_seen = [], False
    for r in _rows(db, user_id):
        if r["sent_anonymously"]:
            continue
        shown = r["sent_to"] == doctor_id
        if r["form_id"] == kind and not newest_seen:
            newest_seen = True
            # "Share nothing" at booking also covers a form that was not sent to this doctor.
            shown = shown or share_mode != "none"
        c = chosen.get(r["id"])
        out.append((r, bool(c["shown"]) if c else shown, json.loads(c["hidden"]) if c else []))
    return out


def forms_for_visit(db, appt) -> list[tuple]:
    """An anonymous visit has the form sent for it, and no other."""
    if not appt["anonymous"]:
        from .routes_history import effective_share
        return forms_for(db, appt["doctor_id"], appt["user_id"], effective_share(db, appt["doctor_id"], appt["user_id"])["mode"])
    chosen = _choices(db, appt["doctor_id"], appt["user_id"])
    out = []
    for r in _rows(db, appt["user_id"]):
        if r["appointment_id"] == appt["id"]:
            c = chosen.get(r["id"])
            out.append((r, bool(c["shown"]) if c else True, json.loads(c["hidden"]) if c else []))
    return out


def for_patient(forms: list[tuple]) -> list[dict]:
    return [
        {"id": r["id"], "formId": r["form_id"], "submittedAt": r["submitted_at"], "appointmentId": r["appointment_id"], "shown": shown, "hidden": hidden}
        for r, shown, hidden in forms
    ]


def for_doctor(forms: list[tuple], limit: int = 10) -> list[dict]:
    out = []
    for r, shown, hidden in forms:
        if not shown:
            continue
        answers = crypto.dec_json(r["answers"], {})
        kept = [k for k in hidden if k in answers]
        out.append({
            "id": r["id"], "formId": r["form_id"], "submittedAt": r["submitted_at"],
            "skipped": json.loads(r["skipped"] or "[]"),
            # The dosha sketch is worked out from the answers, so it would speak for a hidden one.
            "prakriti": json.loads(r["prakriti"]) if r["prakriti"] and not kept else None,
            "answers": {k: v for k, v in answers.items() if k not in kept},
            "hiddenCount": len(kept),
        })
    return out[:limit]


def save_choices(db, appt, choices: list[FormChoice]):
    """A form that is not the person's own, or not on offer for this visit, is dropped and not trusted."""
    own = {r["id"] for r, _, _ in forms_for_visit(db, appt)}
    for c in choices[:MAX_FORMS]:
        if c.id not in own:
            continue
        db.execute(
            """INSERT INTO form_shares (appointment_id, submission_id, user_id, doctor_id, shown, hidden, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(appointment_id, submission_id) DO UPDATE SET
                 shown = excluded.shown, hidden = excluded.hidden, updated_at = excluded.updated_at""",
            (appt["id"], c.id, appt["user_id"], appt["doctor_id"], int(c.shown), json.dumps(list(dict.fromkeys(k[:80] for k in c.hidden))), utcnow_iso()),
        )
