"""Run from backend/server with python -m unittest test_mobile_fixes."""
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
from app import db


class MobileFixes(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        path = patch.object(db, "DB_PATH", Path(tmp.name) / "test.db")
        path.start()
        self.addCleanup(path.stop)
        db.init_db()
        from app.main import app
        self.client = self.enterContext(TestClient(app))
        phone = {"phone": "9000000781"}
        with patch("app.auth.send_sms"):
            code = self.request("POST", "/auth/request-otp", phone)["devCode"]
        auth = self.request("POST", "/auth/verify-otp", dict(phone, code=code))
        self.client.headers["Authorization"] = "Bearer " + auth["token"]

    def request(self, method, path, body=None):
        r = self.client.request(method, "/api" + path, json=body)
        self.assertTrue(r.is_success, r.text[:120])
        return r.json()

    def test_taken_dose_survives_edit_and_stop(self):
        base = "/me/medications"
        med = self.request("POST", base, {"name": "QA", "times": ["00:00"]})
        path = base + "/" + med["id"]
        self.request("POST", path + "/doses", {"date": date.today().isoformat(), "slot": "00:00"})
        for method, url, body in [("PATCH", path, {"name": "QA", "times": ["00:01"]}),
                                  ("POST", path + "/stop", None)]:
            self.request(method, url, body)
            counts = self.request("GET", base + "/adherence?days=14")
            self.assertEqual(counts["taken"], 1)
            self.assertEqual(counts["scheduled"], 1)

    def test_policy_changes(self):
        p = dict(country="IN", payerType="private", insurer="Test", policyNumber="123",
                 relationship="Parent", policyHolder="Example")
        self.request("PUT", "/insurance", p)
        self.request("PUT", "/insurance", dict(p, relationship="Myself"))
        self.assertFalse(self.request("GET", "/insurance").get("policyHolder"))
        self.request("PUT", "/insurance", dict(p, payerType="self"))
        self.assertFalse(self.request("GET", "/insurance").get("policyNumber"))

    def test_profile_age(self):
        self.assertEqual(self.client.patch("/api/me", json={"dob": "1900-01-01"}).status_code, 422)
        self.request("PATCH", "/me", {"dob": "1990-01-01"})
