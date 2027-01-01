"""Medicines — the list, the schedule, and whether doses were actually taken.

The prescription a doctor writes used to live and die inside one consultation
record. This module is what carries it forward: when a record is saved, every
prescribed medicine becomes a row here with a schedule derived from the
frequency the doctor typed, so it shows up on her phone the same day rather
than waiting to be remembered.

Adherence is recorded as one row per (medicine, date, slot) — present means
taken. Absent means not taken *yet*, never "missed": the difference matters,
because a schedule that starts marking her a failure at 8:01am is one she stops
opening.
"""
import json
import re
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .auth import current_user
from . import crypto
from .db import get_db, new_id, utcnow_iso

router = APIRouter()

# Default clock times per doses-per-day. Chosen around meals, which is how
# people actually remember medicine, and avoiding a 6am alarm nobody wants.
DEFAULT_TIMES = {
    1: ["09:00"],
    2: ["09:00", "21:00"],
    3: ["09:00", "14:00", "21:00"],
    4: ["08:00", "12:00", "17:00", "21:00"],
}

# "1-0-1" is how Indian prescriptions are most often written: morning-noon-night,
# sometimes with a fourth place for bedtime.
_PATTERN = re.compile(r"(?<![\d-])([0-2])\s*[-–]\s*([0-2])\s*[-–]\s*([0-2])(?:\s*[-–]\s*([0-2]))?(?![\d-])")
# Anything that is not "so many times every day". No daily reminder may be made from these.
_NOT_DAILY = re.compile(
    r"\b(week|weeks|weekly|fortnight|fortnightly|month|months|monthly|alternate|other day|every (?:[2-9]|two|three|four|five|six) days"
    r"|sos|prn|as needed|as required|as advised|as directed|if|when|whenever|only|stat|single dose|one dose|once only"
    r"|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b")
_WORDS = {"one": 1, "once": 1, "two": 2, "twice": 2, "three": 3, "thrice": 3, "four": 4}
_COUNT = re.compile(r"\b(\d+|one|two|three|four)\s*(?:x|times?)\s*(?:a\s+|per\s+|every\s+|/\s*)?(?:day|daily)\b")
# "Once" alone may be a single dose, so it needs a word for the day or night beside it.
_WORD_DAILY = re.compile(r"\b(once(?=.*\b(?:day|daily|night|bedtime|morning|evening)\b)|twice|thrice)\b")
_HOURLY = re.compile(r"\b(?:every|each|q)\s*(\d+)\s*(?:h|hr|hrs|hours?|hourly)\b|\b(\d+)\s*hourly\b")
_CODES = {"od": 1, "bd": 2, "bid": 2, "tds": 3, "tid": 3, "qid": 4, "qds": 4}
_NIGHT = re.compile(r"\b(hs|bedtime|bed time|night|nightly)\b")


def times_from_frequency(frequency: str | None) -> list[str]:
    """A doctor's words as clock times, or [] when they cannot be read with certainty.
    [] makes no reminder, and the app shows the doctor's own words. A wrong time is worse than none."""
    f = re.sub(r"[.,;()]", " ", (frequency or "").strip().lower())
    f = re.sub(r"\s+", " ", f).strip()
    if not f or _NOT_DAILY.search(f):
        return []
    found = set()                       # every reading of the text; they have to agree
    m = _PATTERN.search(f)
    if m:
        slots = ["08:00", "12:00", "17:00", "21:00"] if m.group(4) is not None else ["09:00", "14:00", "21:00"]
        return [t for t, n in zip(slots, m.groups()) if n and int(n) > 0]
    for m in _COUNT.finditer(f):
        n = m.group(1); found.add(_WORDS.get(n) or int(n))
    for m in _WORD_DAILY.finditer(f):
        found.add(_WORDS[m.group(1)])
    for m in _HOURLY.finditer(f):
        h = int(m.group(1) or m.group(2)); found.add(24 // h if h and 24 % h == 0 else 0)
    for code, n in _CODES.items():
        if re.search(rf"\b{code}\b", f):
            found.add(n)
    if not found and re.search(r"\b(daily|every day|each day|a day)\b", f):
        found.add(1)
    if _NIGHT.search(f) and found <= {1}:
        return ["21:00"]
    if len(found) != 1:
        return []
    return DEFAULT_TIMES.get(found.pop(), [])


_DURATION = re.compile(r"(\d+)\s*(day|week|month)")


def end_date_from_duration(duration: str | None, start: date) -> str | None:
    """The last day of the course. Seven days from Monday end on Sunday."""
    m = _DURATION.search((duration or "").strip().lower())
    if not m or int(m.group(1)) < 1:
        return None
    return (start + timedelta(days=int(m.group(1)) * {"day": 1, "week": 7, "month": 30}[m.group(2)] - 1)).isoformat()


_TRIPLE = re.compile(r"^\s*([0-2])\s*[-–]\s*([0-2])\s*[-–]\s*([0-2])\s*$")
_TIMES_A_DAY = re.compile(r"(\d+)\s*(?:x|times?)\s*(?:a\s*|per\s*)?day")


def _old_reading(frequency: str | None) -> list[str]:
    """How frequencies were read before. Kept only to find the rows it made: see correct_old_times."""
    if not frequency:
        return DEFAULT_TIMES[1]
    f = frequency.strip().lower()

    m = _TRIPLE.match(f)
    if m:
        slots = ["09:00", "14:00", "21:00"]
        return [t for t, n in zip(slots, m.groups()) if int(n) > 0] or DEFAULT_TIMES[1]

    m = _TIMES_A_DAY.search(f)
    if m:
        n = max(1, min(4, int(m.group(1))))
        return DEFAULT_TIMES[n]

    if any(w in f for w in ("once", "od", "daily", "every day")) and "twice" not in f:
        return DEFAULT_TIMES[1]
    if any(w in f for w in ("twice", "bd", "bid")):
        return DEFAULT_TIMES[2]
    if any(w in f for w in ("thrice", "three times", "tds", "tid")):
        return DEFAULT_TIMES[3]
    if any(w in f for w in ("four times", "qid", "qds")):
        return DEFAULT_TIMES[4]
    return DEFAULT_TIMES[1]


def correct_old_times(db):
    """Once: medicines from a prescription whose times came from the old reading, and
    which nobody has changed since, get the times the doctor's words really say."""
    if db.execute("SELECT 1 FROM one_time_fixes WHERE name = 'medicine-times'").fetchone():
        return
    for r in db.execute("SELECT id, frequency, times FROM medications WHERE active = 1 AND source = 'prescription'").fetchall():
        words, stored = crypto.dec(r["frequency"]), json.loads(r["times"] or "[]")
        right = times_from_frequency(words)
        if words and stored == _old_reading(words) and stored != right:
            db.execute("UPDATE medications SET times = ? WHERE id = ?", (json.dumps(right), r["id"]))
    db.execute("INSERT INTO one_time_fixes (name, done_at) VALUES ('medicine-times', ?)", (utcnow_iso(),))


def sync_from_prescription(db, user_id: int, record_id: int, prescription: list[dict], doctor_name: str | None):
    """Mirrors a saved prescription into her medicine list.

    Keyed on (user, record, name) so a doctor correcting a dose updates the row
    instead of leaving her with two. Medicines dropped from the prescription are
    deactivated rather than deleted — the doses she already took stay true.
    """
    today = date.today()
    seen = []
    # Names are encrypted with a fresh nonce each time, so the same medicine
    # written twice produces two different ciphertexts and no SQL predicate can
    # match them. The rows for one record are a handful, so they are read once
    # and matched in Python — without this, every re-save of a prescription
    # would silently duplicate her whole medicine list.
    existing_rows = db.execute(
        """SELECT id, name, dose, times, frequency, started_on, ends_on, active, stopped_by
           FROM medications WHERE user_id = ? AND record_id = ?""",
        (user_id, record_id),
    ).fetchall()
    by_name = {crypto.dec(r["name"]): r for r in existing_rows}

    for item in prescription or []:
        name = (item.get("name") or "").strip()
        if not name:
            continue
        seen.append(name)
        times = json.dumps(times_from_frequency(item.get("frequency")))
        existing = by_name.get(name)
        # A correction on day five does not start the course again.
        start = today
        if existing and existing["started_on"]:
            try:
                start = date.fromisoformat(existing["started_on"][:10])
            except ValueError:
                pass
        ends = end_date_from_duration(item.get("duration"), start)
        if existing:
            # New words, new times, unless she has set her own.
            before = crypto.dec(existing["frequency"])
            if (before or "") == (item.get("frequency") or "") or json.loads(existing["times"] or "[]") != times_from_frequency(before):
                times = existing["times"]
            # One she stopped herself stays stopped when the doctor only saves the
            # record again. New words or a new dose are a new instruction.
            same = (before or "") == (item.get("frequency") or "") and (crypto.dec(existing["dose"]) or "") == (item.get("dose") or "")
            if not existing["active"] and existing["stopped_by"] == "patient" and same:
                continue
            _remember_schedule(db, existing["id"])
            db.execute(
                """UPDATE medications SET dose = ?, frequency = ?, times = ?, ends_on = ?,
                       doctor_name = ?, active = 1, stopped_by = NULL WHERE id = ?""",
                (crypto.enc(item.get("dose")), crypto.enc(item.get("frequency")), times, ends,
                 crypto.enc(doctor_name), existing["id"]),
            )
        else:
            db.execute(
                """INSERT INTO medications
                     (id, user_id, name, dose, frequency, times, started_on, ends_on,
                      source, record_id, doctor_name, active)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'prescription', ?, ?, 1)""",
                (new_id("med"), user_id, crypto.enc(name), crypto.enc(item.get("dose")),
                 crypto.enc(item.get("frequency")), times, today.isoformat(), ends,
                 record_id, crypto.enc(doctor_name)),
            )

    # Same reason: "which rows are no longer prescribed" is decided on decrypted
    # names, then applied by id.
    dropped = [r["id"] for plain, r in by_name.items() if plain not in seen]
    for med_id in dropped:
        _stop(db, med_id, "doctor")


def _remember_schedule(db, med_id: str):
    # Keep each schedule until the minute it changed. Dose records remain independent.
    db.execute(
        """INSERT INTO medication_schedule_history
           (medication_id, through_minute, times, started_on, ends_on, active)
           SELECT id, ?, COALESCE(times, '[]'), started_on, ends_on, active
           FROM medications WHERE id = ?""",
        (datetime.now().strftime("%Y-%m-%dT%H:%M"), med_id),
    )


def _stop(db, med_id: str, by: str):
    """Keeps the last day, so the days after it are not counted as missed."""
    _remember_schedule(db, med_id)
    db.execute(
        """UPDATE medications SET active = 0, stopped_by = ?,
               ends_on = CASE WHEN ends_on IS NOT NULL AND ends_on < ? THEN ends_on ELSE ? END
           WHERE id = ? AND active = 1""",
        (by, date.today().isoformat(), date.today().isoformat(), med_id),
    )


# ---------- shapes ----------

class MedBody(BaseModel):
    name: str
    dose: str | None = None
    frequency: str | None = None
    times: list[str] | None = None       # [] on an edit clears them; left out keeps them
    startedOn: str | None = None
    endsOn: str | None = None


class DoseBody(BaseModel):
    date: str
    slot: str


def _med_json(row, taken_slots: set[tuple[str, str]] | None = None, today: str | None = None) -> dict:
    times = json.loads(row["times"] or "[]")
    out = {
        "id": row["id"],
        "name": crypto.dec(row["name"]),
        "dose": crypto.dec(row["dose"]),
        "frequency": crypto.dec(row["frequency"]),
        "times": times,
        "startedOn": row["started_on"],
        "endsOn": row["ends_on"],
        "source": row["source"],
        "doctorName": crypto.dec(row["doctor_name"]),
        "active": bool(row["active"]),
    }
    if taken_slots is not None and today:
        out["todayTaken"] = [t for t in times if (row["id"], t) in taken_slots]
    return out


def _is_current(row, today: date) -> bool:
    if not row["active"]:
        return False
    if row["ends_on"]:
        try:
            if date.fromisoformat(row["ends_on"]) < today:
                return False
        except ValueError:
            pass
    return True


# ---------- routes ----------

@router.get("/me/medications")
def list_medications(user: dict = Depends(current_user)):
    today = date.today()
    iso = today.isoformat()
    with get_db() as db:
        rows = db.execute(
            "SELECT * FROM medications WHERE user_id = ? ORDER BY active DESC, created_at DESC",
            (user["id"],),
        ).fetchall()
        doses = db.execute(
            "SELECT medication_id, slot FROM medication_doses WHERE user_id = ? AND date = ?",
            (user["id"], iso),
        ).fetchall()

    taken = {(d["medication_id"], d["slot"]) for d in doses}
    current = [r for r in rows if _is_current(r, today)]
    past = [r for r in rows if not _is_current(r, today)]

    # Everything due today, flattened and sorted by clock time — the list she
    # actually acts on, rather than a set of medicines she has to cross-read
    # against the time.
    schedule = []
    for r in current:
        for t in json.loads(r["times"] or "[]"):
            schedule.append({
                "medicationId": r["id"],
                # Decrypted here like everywhere else: this list once went out as
                # stored, and patients saw "enc:v1:..." where a medicine should be.
                "name": crypto.dec(r["name"]),
                "dose": crypto.dec(r["dose"]),
                "time": t,
                "taken": (r["id"], t) in taken,
            })
    schedule.sort(key=lambda d: d["time"])

    return {
        "date": iso,
        "medications": [_med_json(r, taken, iso) for r in current],
        "past": [_med_json(r) for r in past],
        "today": schedule,
        "dueCount": sum(1 for d in schedule if not d["taken"]),
    }


@router.post("/me/medications", status_code=201)
def add_medication(body: MedBody, user: dict = Depends(current_user)):
    if not body.name.strip():
        raise HTTPException(422, "A medicine needs a name.")
    med_id = new_id("med")
    times = body.times or times_from_frequency(body.frequency)
    with get_db() as db:
        db.execute(
            """INSERT INTO medications
                 (id, user_id, name, dose, frequency, times, started_on, ends_on, source, active)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'self', 1)""",
            (med_id, user["id"], crypto.enc(body.name.strip()), crypto.enc(body.dose),
             crypto.enc(body.frequency), json.dumps(times),
             body.startedOn or date.today().isoformat(), body.endsOn),
        )
        row = db.execute("SELECT * FROM medications WHERE id = ?", (med_id,)).fetchone()
    return _med_json(row)


@router.patch("/me/medications/{med_id}")
def update_medication(med_id: str, body: MedBody, user: dict = Depends(current_user)):
    with get_db() as db:
        existing = db.execute(
            "SELECT * FROM medications WHERE id = ? AND user_id = ?", (med_id, user["id"])
        ).fetchone()
        if not existing:
            raise HTTPException(404, "Medicine not found.")
        _remember_schedule(db, med_id)
        db.execute(
            """UPDATE medications SET name = ?, dose = ?, frequency = ?, times = ?,
                   started_on = ?, ends_on = ? WHERE id = ?""",
            (crypto.enc(body.name.strip() or crypto.dec(existing["name"])), crypto.enc(body.dose),
             crypto.enc(body.frequency),
             json.dumps(body.times if body.times is not None else json.loads(existing["times"] or "[]")),
             body.startedOn or existing["started_on"], body.endsOn, med_id),
        )
        row = db.execute("SELECT * FROM medications WHERE id = ?", (med_id,)).fetchone()
    return _med_json(row)


@router.post("/me/medications/{med_id}/stop")
def stop_medication(med_id: str, user: dict = Depends(current_user)):
    """Stops reminding her, without erasing that she was on it — a medicine
    history a doctor can't see is a medicine history that isn't one."""
    with get_db() as db:
        found = db.execute(
            "SELECT id FROM medications WHERE id = ? AND user_id = ?", (med_id, user["id"])
        ).fetchone()
        if not found:
            raise HTTPException(404, "Medicine not found.")
        _stop(db, med_id, "patient")
    return {"success": True}


@router.post("/me/medications/{med_id}/doses", status_code=201)
def take_dose(med_id: str, body: DoseBody, user: dict = Depends(current_user)):
    with get_db() as db:
        found = db.execute(
            "SELECT id FROM medications WHERE id = ? AND user_id = ?", (med_id, user["id"])
        ).fetchone()
        if not found:
            raise HTTPException(404, "Medicine not found.")
        db.execute(
            """INSERT INTO medication_doses (user_id, medication_id, date, slot, taken_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(user_id, medication_id, date, slot) DO UPDATE SET taken_at = excluded.taken_at""",
            (user["id"], med_id, body.date, body.slot, utcnow_iso()),
        )
    return {"success": True}


@router.delete("/me/medications/{med_id}/doses")
def undo_dose(med_id: str, date: str, slot: str, user: dict = Depends(current_user)):
    """Undo. Tapping the wrong row must be reversible — otherwise the record
    stops being trustworthy and so does the adherence number built on it."""
    with get_db() as db:
        db.execute(
            "DELETE FROM medication_doses WHERE user_id = ? AND medication_id = ? AND date = ? AND slot = ?",
            (user["id"], med_id, date, slot),
        )
    return {"success": True}


def adherence_summary(db, user_id: int, days: int = 14) -> dict:
    """Doses taken against doses scheduled, over the last `days` days.

    Only counts days a medicine was actually running, so starting a course
    yesterday doesn't report two weeks of failure. `byMedication` carries the
    same arithmetic per medicine — an overall percentage hides the case that
    actually matters clinically, which is one medicine being skipped while the
    rest are taken.
    """
    days = max(1, min(90, days))
    today = date.today()
    today_iso = today.isoformat()
    now_hhmm = datetime.now().strftime("%H:%M")
    since = today - timedelta(days=days - 1)

    meds = db.execute("SELECT * FROM medications WHERE user_id = ?", (user_id,)).fetchall()
    doses = db.execute(
        "SELECT medication_id, date, slot FROM medication_doses WHERE user_id = ? AND date >= ?",
        (user_id, since.isoformat()),
    ).fetchall()

    taken = {(d["medication_id"], d["date"], d["slot"]) for d in doses}
    per_med = {m["id"]: {"scheduled": 0, "taken": 0} for m in meds}
    history = {}
    for version in db.execute(
        """SELECT h.* FROM medication_schedule_history h
           JOIN medications m ON m.id = h.medication_id
           WHERE m.user_id = ? AND through_minute >= ? ORDER BY h.id""",
        (user_id, since.isoformat()),
    ):
        history.setdefault(version["medication_id"], []).append(version)

    # Include actual ticks even when a reminder moved or was taken early.
    scheduled_slots = {key for key in taken if key[1] <= today_iso and key[0] in per_med}
    cutoff = f"{today_iso}T{now_hhmm}"
    for m in meds:
        after = ""
        versions = history.get(m["id"], [])
        for version in [*versions, m]:
            until = cutoff if version is m else version["through_minute"]
            slots = json.loads(version["times"] or "[]")
            if version["active"] or (version is m and not versions):
                for offset in range(days):
                    iso = (since + timedelta(days=offset)).isoformat()
                    if version["started_on"] and iso < version["started_on"]:
                        continue
                    if version["ends_on"] and iso > version["ends_on"]:
                        continue
                    for slot in slots:
                        if after < f"{iso}T{slot}" <= min(until, cutoff):
                            scheduled_slots.add((m["id"], iso, slot))
            after = until
    scheduled = len(scheduled_slots)
    done = len(scheduled_slots & taken)
    for key in scheduled_slots:
        counts = per_med[key[0]]
        counts["scheduled"] += 1
        counts["taken"] += int(key in taken)

    return {
        "days": days,
        "scheduled": scheduled,
        "taken": done,
        "rate": round(done / scheduled, 3) if scheduled else None,
        "byMedication": per_med,
    }


def medication_history(db, user_id: int, days: int = 14) -> dict:
    """Her whole medicine history, for a clinician reading the chart.

    Everything she is on and everything she has been on — including medicines
    another doctor prescribed and ones she started herself. A list that only
    showed this doctor's own prescriptions would be the more private answer and
    the more dangerous one: the interaction you miss is with the drug you never
    knew about.

    Each row says where it came from and who wrote it, because "she is on
    metformin" and "someone prescribed her metformin" are different facts, and
    only one of them should be trusted without asking.
    """
    today = date.today()
    rows = db.execute(
        """SELECT * FROM medications WHERE user_id = ?
           ORDER BY active DESC, started_on DESC, created_at DESC""",
        (user_id,),
    ).fetchall()
    adherence = adherence_summary(db, user_id, days)
    per_med = adherence["byMedication"]

    def shape(row) -> dict:
        counts = per_med.get(row["id"], {"scheduled": 0, "taken": 0})
        return {
            **_med_json(row),
            # Doses recorded, not a grade. The doctor is given the two numbers
            # rather than a percentage so a course that ran three days isn't
            # read with the same weight as one that ran three weeks.
            "adherence": counts if counts["scheduled"] else None,
        }

    current = [shape(r) for r in rows if _is_current(r, today)]
    past = [shape(r) for r in rows if not _is_current(r, today)]
    return {
        "current": current,
        "past": past,
        "adherence": {k: adherence[k] for k in ("days", "scheduled", "taken", "rate")},
    }


@router.get("/me/medications/adherence")
def adherence(days: int = 14, user: dict = Depends(current_user)):
    with get_db() as db:
        return adherence_summary(db, user["id"], days)
