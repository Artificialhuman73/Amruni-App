"""Everything around the consultation: her full profile, plans, the store,
guided programs, camp registration, support messages, reviewed reading, a copy
of her data, and closing the account.

Payments reuse the provider in payments.py. A `purchase` is one thing being
paid for (an order, a plan, a program); confirming it is what makes the thing
real, so an abandoned payment leaves nothing half-active.
"""
import json
import re
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from . import crypto, payments
from .auth import current_user, require_admin
from .db import get_db, new_id, utcnow_iso
from .routes_me import me_payload

router = APIRouter()

SCHEMA = """
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,                 -- one encrypted JSON object
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS purchases (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,                 -- order | plan | program
  title      TEXT NOT NULL,
  detail     TEXT NOT NULL DEFAULT '{}',    -- encrypted JSON (address, items)
  provider   TEXT NOT NULL,
  order_id   TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  status     TEXT NOT NULL DEFAULT 'created',  -- created | paid | cancelled
  fulfilment TEXT,                          -- orders: placed | shipped | delivered
  created_at TEXT NOT NULL,
  paid_at    TEXT
);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id, created_at);
CREATE TABLE IF NOT EXISTS subscriptions (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  plan_id    TEXT NOT NULL,
  period     TEXT NOT NULL,
  starts_on  TEXT NOT NULL,
  ends_on    TEXT NOT NULL,
  cancelled  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  contents    TEXT NOT NULL DEFAULT '[]',
  price_inr   INTEGER NOT NULL,
  stock       INTEGER NOT NULL DEFAULT 0,
  image       TEXT,
  active      INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS camp_registrations (
  camp_id    TEXT NOT NULL REFERENCES camps(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (camp_id, user_id)
);
CREATE TABLE IF NOT EXISTS support_messages (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic      TEXT NOT NULL,
  body       TEXT NOT NULL,                 -- encrypted
  status     TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS closure_requests (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  reason     TEXT,                          -- encrypted
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS content_items (
  id          TEXT PRIMARY KEY,
  data        TEXT NOT NULL,                -- public JSON: title, body, author, reviewer, reviewedOn, ...
  status      TEXT NOT NULL DEFAULT 'draft',
  updated_at  TEXT NOT NULL
);
"""
with get_db() as _db:
    _db.executescript(SCHEMA)


# ── profile ──────────────────────────────────────────────────────────────

PROFILE_FIELDS = {"stage", "goals", 
    "gender", "email", "address", "city", "state", "country", "language", "occupation", "student", "institution",
    "emergencyName", "emergencyPhone", "emergencyRelation", "heightCm", "weightKg", "maritalStatus", "familyHistory",
    "smoking", "alcohol", "activity", "diet", "sleepHours", "snoring", "stress", "muscleLoss", "surgeries",
    "hospitalisations", "addictions", "periods", "photo", "channels", "programDays",
}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")
MAX_PROFILE_CHARS = 700_000   # a downscaled photo and a page of text


class ProfileBody(BaseModel):
    profile: dict = Field(default_factory=dict)


def profile_of(db, user_id: int) -> dict:
    row = db.execute("SELECT data FROM user_profiles WHERE user_id = ?", (user_id,)).fetchone()
    return crypto.dec_json(row["data"], {}) if row else {}


@router.get("/me/profile")
def get_profile(user: dict = Depends(current_user)):
    with get_db() as db:
        return {"profile": profile_of(db, user["id"])}


@router.put("/me/profile")
def put_profile(body: ProfileBody, user: dict = Depends(current_user)):
    data = {k: v for k, v in body.profile.items() if k in PROFILE_FIELDS and v not in (None, "")}
    if data.get("email") and not EMAIL_RE.match(str(data["email"])):
        raise HTTPException(422, "Enter a valid email address.")
    for key, lo, hi, label in (("heightCm", 50, 250, "Height"), ("weightKg", 10, 350, "Weight"), ("sleepHours", 0, 24, "Sleep")):
        if key in data:
            try:
                ok = lo <= float(data[key]) <= hi
            except (TypeError, ValueError):
                ok = False
            if not ok:
                raise HTTPException(422, f"{label} is out of range.")
    if len(json.dumps(data)) > MAX_PROFILE_CHARS:
        raise HTTPException(413, "That photo is too large.")
    with get_db() as db:
        db.execute(
            """INSERT INTO user_profiles (user_id, data, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at""",
            (user["id"], crypto.enc_json(data), utcnow_iso()),
        )
    return {"profile": data}


# ── her data, and leaving ────────────────────────────────────────────────

@router.get("/me/export")
def export_data(user: dict = Depends(current_user)):
    uid = user["id"]
    with get_db() as db:
        def rows(sql):
            return db.execute(sql, (uid,)).fetchall()
        return {
            "exportedAt": utcnow_iso(),
            **me_payload(uid),
            "profile": {k: v for k, v in profile_of(db, uid).items() if k != "photo"},
            "moods": [{"date": r["date"], "scope": r["scope"], "valence": r["valence"], "words": crypto.dec_json(r["words"], []),
                       "factors": crypto.dec_json(r["factors"], [])} for r in rows("SELECT * FROM mood_logs WHERE user_id = ? ORDER BY logged_at")],
            "journal": [{"date": r["date"], "text": crypto.dec(r["text"])} for r in rows("SELECT * FROM journal_entries WHERE user_id = ? ORDER BY date")],
            "screenings": [{"tool": r["tool"], "score": r["score"], "at": r["created_at"]} for r in rows("SELECT * FROM screenings WHERE user_id = ?")],
            "appointments": [{"date": r["date"], "time": r["time"], "status": r["status"], "reason": crypto.dec(r["reason"])}
                             for r in rows("SELECT * FROM appointments WHERE user_id = ?")],
            "medicines": [{"name": crypto.dec(r["name"]), "dose": crypto.dec(r["dose"]), "frequency": crypto.dec(r["frequency"])}
                          for r in rows("SELECT * FROM medications WHERE user_id = ?")],
        }


class ReasonBody(BaseModel):
    reason: str | None = Field(default=None, max_length=1000)


@router.get("/me/closure")
def closure_status(user: dict = Depends(current_user)):
    with get_db() as db:
        row = db.execute("SELECT created_at FROM closure_requests WHERE user_id = ?", (user["id"],)).fetchone()
    return {"requestedAt": row["created_at"] if row else None}


@router.post("/me/closure", status_code=201)
def request_closure(body: ReasonBody, user: dict = Depends(current_user)):
    """Records the request. Deletion itself is a reviewed step, because medical
    records may have to be kept for a period the law sets."""
    with get_db() as db:
        db.execute("INSERT OR REPLACE INTO closure_requests (user_id, reason, created_at) VALUES (?, ?, ?)",
                   (user["id"], crypto.enc(body.reason), utcnow_iso()))
    return {"success": True}


@router.delete("/me/closure")
def withdraw_closure(user: dict = Depends(current_user)):
    with get_db() as db:
        db.execute("DELETE FROM closure_requests WHERE user_id = ?", (user["id"],))
    return {"success": True}


# ── catalogue: plans, programs, products ─────────────────────────────────

PLANS = {
    "free": {"name": "Free", "monthly": 0, "yearly": 0},
    "plus": {"name": "Plus", "monthly": 199, "yearly": None},
    "premium": {"name": "Premium", "monthly": 499, "yearly": None},
    "bliss-plus": {"name": "Harmony Bliss Plus", "monthly": 399, "yearly": 2999},
}
PROGRAMS = {
    "menopause-21": ("21-Day Menopause Wellness", 999), "stress-30": ("30-Day Stress Reset", 499),
    "sleep-21": ("21-Day Better Sleep", 499), "postnatal-recovery": ("Postnatal Recovery", 999),
    "new-mother": ("New Mother Wellness", 999), "pcos-lifestyle": ("PCOS Lifestyle Support", 999),
    "weight-lifestyle": ("Weight and Lifestyle", 999), "healthy-ageing": ("Healthy Ageing", 499),
    "student-mind": ("Student Mental Wellness", 0),
}
# Programs a plan already pays for. "all" means every one.
PLAN_PROGRAMS = {"plus": {"menopause-21", "stress-30", "sleep-21", "healthy-ageing"}, "bliss-plus": "all", "premium": "all"}
SEED_PRODUCTS = [
    ("period-care", "Period Care Kit", "Period care", "Comfort for the days that need it.", ["Sanitary pads", "Heat patch", "Herbal tea", "Period tracker card"], 399),
    ("menopause-comfort", "Menopause Comfort Kit", "Menopause", "Small comforts for hot flushes and broken sleep.", ["Cooling towel", "Sleep mask", "Calming tea", "Symptom diary"], 799),
    ("new-mother", "New Mother Kit", "Postpartum", "For recovery and feeding in the first weeks.", ["Nursing pads", "Maternity pads", "Nipple balm", "Feeding log"], 999),
    ("mind-body", "Mind and Body Kit", "Mental wellness", "A quiet corner in a box.", ["Journal", "Aroma roll-on", "Meditation cards", "Stress ball"], 699),
    ("corporate-wellness", "Corporate Wellness Kit", "Corporate", "For teams. Bulk orders are arranged with our staff.", ["Desk stretch guide", "Herbal tea", "Stress ball"], 299),
]
with get_db() as _db:
    if not _db.execute("SELECT 1 FROM products LIMIT 1").fetchone():
        _db.executemany(
            "INSERT INTO products (id, name, category, description, contents, price_inr, stock) VALUES (?, ?, ?, ?, ?, ?, 50)",
            [(i, n, c, d, json.dumps(k), p) for i, n, c, d, k, p in SEED_PRODUCTS],
        )


def product_json(r) -> dict:
    return {"id": r["id"], "name": r["name"], "category": r["category"], "description": r["description"],
            "contents": json.loads(r["contents"] or "[]"), "price": r["price_inr"], "stock": r["stock"],
            "image": r["image"], "active": bool(r["active"])}


@router.get("/products")
def list_products():
    with get_db() as db:
        return [product_json(r) for r in db.execute("SELECT * FROM products WHERE active = 1 ORDER BY category, name")]


class ProductBody(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=60)
    description: str = Field(default="", max_length=2000)
    contents: list[str] = Field(default_factory=list, max_length=30)
    price: int = Field(ge=1, le=100000)
    stock: int = Field(default=0, ge=0, le=100000)
    image: str | None = Field(default=None, max_length=1000)
    active: bool = True


@router.post("/products", status_code=201)
def create_product(body: ProductBody, _: dict = Depends(require_admin)):
    pid = new_id("prod")
    with get_db() as db:
        db.execute("INSERT INTO products (id, name, category, description, contents, price_inr, stock, image, active) VALUES (?,?,?,?,?,?,?,?,?)",
                   (pid, body.name, body.category, body.description, json.dumps(body.contents), body.price, body.stock, body.image, int(body.active)))
        return product_json(db.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone())


@router.put("/products/{product_id}")
def update_product(product_id: str, body: ProductBody, _: dict = Depends(require_admin)):
    with get_db() as db:
        cur = db.execute("UPDATE products SET name=?, category=?, description=?, contents=?, price_inr=?, stock=?, image=?, active=? WHERE id=?",
                         (body.name, body.category, body.description, json.dumps(body.contents), body.price, body.stock, body.image, int(body.active), product_id))
        if not cur.rowcount:
            raise HTTPException(404, "Product not found")
        return product_json(db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone())


# ── buying ───────────────────────────────────────────────────────────────

class Line(BaseModel):
    productId: str
    qty: int = Field(ge=1, le=10)


class Address(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=8, max_length=20)
    line: str = Field(min_length=5, max_length=300)
    city: str = Field(min_length=2, max_length=80)
    pin: str = Field(pattern=r"^[1-9]\d{5}$")


class OrderBody(BaseModel):
    items: list[Line] = Field(min_length=1, max_length=20)
    address: Address


class PlanBody(BaseModel):
    planId: str
    period: str = "monthly"


class ConfirmBody(BaseModel):
    providerPaymentId: str | None = None
    signature: str | None = None


def purchase_json(r) -> dict:
    return {"id": r["id"], "kind": r["kind"], "title": r["title"], "amount": r["amount_inr"], "status": r["status"],
            "fulfilment": r["fulfilment"], "createdAt": r["created_at"], "paidAt": r["paid_at"],
            "invoiceNo": f"AMR-{r['id'][-8:].upper()}" if r["status"] == "paid" else None,
            **({"detail": crypto.dec_json(r["detail"], {})} if r["kind"] == "order" else {})}


def start_purchase(db, user_id: int, kind: str, title: str, amount: int, detail: dict) -> dict:
    pid = new_id("buy")
    order = payments.create_order(amount, receipt=pid)
    db.execute("""INSERT INTO purchases (id, user_id, kind, title, detail, provider, order_id, amount_inr, created_at)
                  VALUES (?,?,?,?,?,?,?,?,?)""",
               (pid, user_id, kind, title, crypto.enc_json(detail), order["provider"], order["order_id"], amount, utcnow_iso()))
    return {"paymentId": pid, "appointmentId": "", "provider": order["provider"], "orderId": order["order_id"],
            "amount": amount, "currency": "INR", "status": "created", "keyId": order.get("key_id")}


@router.post("/orders", status_code=201)
def create_order(body: OrderBody, user: dict = Depends(current_user)):
    with get_db() as db:
        total, lines = 0, []
        # The same product on two lines is one amount to check against the stock.
        wanted: dict[str, int] = {}
        for item in body.items:
            wanted[item.productId] = wanted.get(item.productId, 0) + item.qty
        for product_id, qty in wanted.items():
            p = db.execute("SELECT * FROM products WHERE id = ? AND active = 1", (product_id,)).fetchone()
            if not p:
                raise HTTPException(404, "One of these products is no longer sold.")
            if p["stock"] < qty:
                raise HTTPException(409, f"Only {p['stock']} of {p['name']} left.")
            total += p["price_inr"] * qty
            lines.append({"productId": p["id"], "name": p["name"], "qty": qty, "price": p["price_inr"]})
        title = lines[0]["name"] if len(lines) == 1 else f"{lines[0]['name']} and {len(lines) - 1} more"
        return start_purchase(db, user["id"], "order", title, total, {"items": lines, "address": body.address.model_dump()})


@router.post("/me/subscription", status_code=201)
def subscribe(body: PlanBody, user: dict = Depends(current_user)):
    plan = PLANS.get(body.planId)
    price = plan.get(body.period) if plan and body.period in ("monthly", "yearly") else None
    if not plan or not price:
        raise HTTPException(422, "Choose a plan from the list.")
    with get_db() as db:
        return start_purchase(db, user["id"], "plan", f"{plan['name']} · {body.period}", price, {"planId": body.planId, "period": body.period})


@router.post("/programs/{program_id}/join", status_code=201)
def join_program(program_id: str, user: dict = Depends(current_user)):
    if program_id not in PROGRAMS:
        raise HTTPException(404, "Program not found")
    title, price = PROGRAMS[program_id]
    with get_db() as db:
        mine = db.execute("SELECT detail FROM purchases WHERE user_id = ? AND kind = 'program' AND status = 'paid'", (user["id"],)).fetchall()
        if any(crypto.dec_json(r["detail"], {}).get("programId") == program_id for r in mine):
            raise HTTPException(409, "You already have this program.")
        plan = db.execute("SELECT plan_id FROM subscriptions WHERE user_id = ? AND ends_on >= ?", (user["id"], date.today().isoformat())).fetchone()
        covered = PLAN_PROGRAMS.get(plan["plan_id"], ()) if plan else ()
        if covered == "all" or program_id in covered:
            price = 0
        return start_purchase(db, user["id"], "program", title, price, {"programId": program_id})


@router.post("/purchases/{purchase_id}/confirm")
def confirm_purchase(purchase_id: str, body: ConfirmBody, user: dict = Depends(current_user)):
    with get_db() as db:
        row = db.execute("SELECT * FROM purchases WHERE id = ? AND user_id = ?", (purchase_id, user["id"])).fetchone()
        if not row:
            raise HTTPException(404, "Purchase not found")
        if row["status"] == "paid":
            return purchase_json(row)
        payments.verify(row, body.providerPaymentId, body.signature)
        # Claimed before anything is given out: of two confirmations at once, only one goes on.
        if not db.execute("UPDATE purchases SET status = 'paid', paid_at = ?, fulfilment = ? WHERE id = ? AND status = 'created'",
                          (utcnow_iso(), "placed" if row["kind"] == "order" else None, purchase_id)).rowcount:
            return purchase_json(db.execute("SELECT * FROM purchases WHERE id = ?", (purchase_id,)).fetchone())
        detail = crypto.dec_json(row["detail"], {})
        if row["kind"] == "order":
            for line in detail["items"]:
                # Money is already taken here, so stock may dip below zero rather
                # than lose the order; staff see it and restock.
                db.execute("UPDATE products SET stock = stock - ? WHERE id = ?", (line["qty"], line["productId"]))
        elif row["kind"] == "plan":
            days = 365 if detail["period"] == "yearly" else 30
            today = date.today()
            # Paying again for the same plan before it ends adds to the days left.
            now_on = db.execute("SELECT * FROM subscriptions WHERE user_id = ? AND plan_id = ? AND ends_on >= ?",
                                (user["id"], detail["planId"], today.isoformat())).fetchone()
            starts = now_on["starts_on"] if now_on else today.isoformat()
            ends = (date.fromisoformat(now_on["ends_on"]) if now_on else today) + timedelta(days=days)
            db.execute("""INSERT INTO subscriptions (user_id, plan_id, period, starts_on, ends_on, cancelled) VALUES (?,?,?,?,?,0)
                          ON CONFLICT(user_id) DO UPDATE SET plan_id=excluded.plan_id, period=excluded.period,
                            starts_on=excluded.starts_on, ends_on=excluded.ends_on, cancelled=0""",
                       (user["id"], detail["planId"], detail["period"], starts, ends.isoformat()))
        return purchase_json(db.execute("SELECT * FROM purchases WHERE id = ?", (purchase_id,)).fetchone())


@router.get("/me/purchases")
def my_purchases(user: dict = Depends(current_user)):
    with get_db() as db:
        return [purchase_json(r) for r in db.execute(
            "SELECT * FROM purchases WHERE user_id = ? AND status = 'paid' ORDER BY created_at DESC", (user["id"],))]


def local_day(stamp: str) -> str:
    """The day in India. Stamps are UTC, which is still yesterday there until 5:30 in the morning."""
    return datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone().date().isoformat()


@router.get("/me/programs")
def my_programs(user: dict = Depends(current_user)):
    with get_db() as db:
        rows = db.execute("SELECT * FROM purchases WHERE user_id = ? AND kind = 'program' AND status = 'paid'", (user["id"],)).fetchall()
    return [{"programId": crypto.dec_json(r["detail"], {}).get("programId"), "startedOn": local_day(r["paid_at"])} for r in rows]


@router.get("/me/subscription")
def my_subscription(user: dict = Depends(current_user)):
    with get_db() as db:
        r = db.execute("SELECT * FROM subscriptions WHERE user_id = ?", (user["id"],)).fetchone()
    if not r or r["ends_on"] < date.today().isoformat():
        return {"planId": "free", "period": None, "endsOn": None, "cancelled": False}
    return {"planId": r["plan_id"], "period": r["period"], "endsOn": r["ends_on"], "cancelled": bool(r["cancelled"])}


@router.delete("/me/subscription")
def cancel_subscription(user: dict = Depends(current_user)):
    """Ends at the close of the period already paid for; never cuts it short."""
    with get_db() as db:
        cur = db.execute("UPDATE subscriptions SET cancelled = 1 WHERE user_id = ?", (user["id"],))
        if not cur.rowcount:
            raise HTTPException(404, "You have no plan to cancel.")
    return my_subscription(user)


# ── camps: registering ───────────────────────────────────────────────────

class CampJoinBody(BaseModel):
    consentVersion: str = Field(min_length=1, max_length=20)


@router.get("/me/camps")
def my_camps(user: dict = Depends(current_user)):
    with get_db() as db:
        return [r["camp_id"] for r in db.execute("SELECT camp_id FROM camp_registrations WHERE user_id = ?", (user["id"],))]


@router.post("/camps/{camp_id}/register", status_code=201)
def register_camp(camp_id: str, body: CampJoinBody, user: dict = Depends(current_user)):
    with get_db() as db:
        camp = db.execute("SELECT * FROM camps WHERE id = ?", (camp_id,)).fetchone()
        if not camp:
            raise HTTPException(404, "Camp not found")
        if camp["cancelled"] or camp["ends_on"] < date.today().isoformat():
            raise HTTPException(409, "This camp is no longer taking registrations.")
        db.execute("INSERT OR IGNORE INTO camp_registrations (camp_id, user_id, consent_version, created_at) VALUES (?,?,?,?)",
                   (camp_id, user["id"], body.consentVersion, utcnow_iso()))
    return {"success": True}


@router.delete("/camps/{camp_id}/register")
def leave_camp(camp_id: str, user: dict = Depends(current_user)):
    with get_db() as db:
        db.execute("DELETE FROM camp_registrations WHERE camp_id = ? AND user_id = ?", (camp_id, user["id"]))
    return {"success": True}


# ── support ──────────────────────────────────────────────────────────────

class SupportBody(BaseModel):
    topic: str = Field(min_length=2, max_length=60)
    message: str = Field(min_length=10, max_length=4000)


@router.post("/support", status_code=201)
def send_support(body: SupportBody, user: dict = Depends(current_user)):
    sid = new_id("help")
    with get_db() as db:
        db.execute("INSERT INTO support_messages (id, user_id, topic, body, created_at) VALUES (?,?,?,?,?)",
                   (sid, user["id"], body.topic, crypto.enc(body.message), utcnow_iso()))
    return {"id": sid}


@router.get("/support")
def list_support(_: dict = Depends(require_admin)):
    with get_db() as db:
        return [{"id": r["id"], "topic": r["topic"], "message": crypto.dec(r["body"]), "status": r["status"], "createdAt": r["created_at"]}
                for r in db.execute("SELECT * FROM support_messages ORDER BY created_at DESC LIMIT 200")]


# ── reviewed reading ─────────────────────────────────────────────────────

@router.get("/content")
def list_content():
    """Only published items. Publishing needs a named reviewer and a review date."""
    with get_db() as db:
        return [{"id": r["id"], **json.loads(r["data"])} for r in db.execute(
            "SELECT * FROM content_items WHERE status = 'published' ORDER BY updated_at DESC")]


class ContentBody(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    summary: str = Field(default="", max_length=500)
    body: str = Field(min_length=20, max_length=40000)
    kind: str = "article"
    author: str = Field(min_length=2, max_length=120)
    reviewer: str = Field(min_length=2, max_length=120)
    reviewedOn: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    language: str = "en"
    stages: list[str] = Field(default_factory=list)
    minutes: int | None = None
    url: str | None = None


@router.put("/content/{item_id}")
def put_content(item_id: str, body: ContentBody, _: dict = Depends(require_admin)):
    with get_db() as db:
        db.execute("""INSERT INTO content_items (id, data, status, updated_at) VALUES (?, ?, 'published', ?)
                      ON CONFLICT(id) DO UPDATE SET data = excluded.data, status = 'published', updated_at = excluded.updated_at""",
                   (item_id, json.dumps(body.model_dump()), utcnow_iso()))
    return {"id": item_id, **body.model_dump()}
