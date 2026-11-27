"""Chat sessions, reports and triage rules. MongoDB and Ollama are replaced by in-memory fakes."""
import copy
from datetime import timedelta
from types import SimpleNamespace

import pytest
from bson import ObjectId
from fastapi.testclient import TestClient

from app.agents.llm import LLMError
from app.triage.guideline_verifier import mentioned_conditions
from app.triage.triage_engine import evaluate_triage


class FakeCollection:
    """The few Motor collection calls app/main.py uses."""

    def __init__(self):
        self.docs = []

    def _hits(self, query):
        return [d for d in self.docs if all(d.get(k) == v for k, v in query.items())]

    async def find_one(self, query, sort=None):
        hits = self._hits(query)
        for key, direction in reversed(sort or []):
            hits.sort(key=lambda d: d[key], reverse=direction < 0)
        return copy.deepcopy(hits[0]) if hits else None

    async def insert_one(self, doc):
        doc["_id"] = ObjectId()
        self.docs.append(doc)
        return SimpleNamespace(inserted_id=doc["_id"])

    async def update_one(self, query, update, upsert=False):
        hits = self._hits(query)
        if not hits:
            assert upsert
            hits = [dict(query, _id=ObjectId())]
            self.docs.append(hits[0])
        for field, value in update.get("$push", {}).items():
            hits[0].setdefault(field, []).extend(value["$each"])
        hits[0].update(update.get("$set", {}))


@pytest.fixture()
def api(monkeypatch):
    """`api.as_user(email)` returns a logged-in client; `api.main` is the app module with fake storage."""
    from app import main
    for name in ("sessions", "summaries", "diagnoses", "health_plans"):
        monkeypatch.setattr(main, name, FakeCollection())
    monkeypatch.setattr(main, "log_session", lambda *a, **k: None)
    monkeypatch.setattr(main, "doctor_reply", lambda history, ctx, lang: (f"reply {len(history)}", False))
    monkeypatch.setattr(main, "extract_structured", lambda text: {"chief_complaint": "cough", "associated_symptoms": [], "vitals": {}})
    seen = {}

    def report(kind):
        def agent(conversation, language, *extra):
            seen[kind] = {"conversation": conversation, "extra": extra}
            return f"{kind} of {len(conversation)} messages"
        return agent

    monkeypatch.setattr(main, "generate_summary", report("summary"))
    monkeypatch.setattr(main, "generate_differential_diagnosis", report("diagnosis"))
    monkeypatch.setattr(main, "generate_health_plan", report("plan"))

    def as_user(email):
        main.app.dependency_overrides[main.get_current_user] = lambda: {"email": email}
        return TestClient(main.app)

    yield SimpleNamespace(main=main, as_user=as_user, seen=seen)
    main.app.dependency_overrides.clear()


def chat(client, session_id, message):
    r = client.post("/api/chat", json={"session_id": session_id, "message": message})
    assert r.status_code == 200, r.text
    return r.json()


# ----------------------------------------------------------------------------- sessions
def test_history_is_kept_per_session_and_sent_to_the_doctor(api):
    alice = api.as_user("alice@example.test")
    assert chat(alice, "s1", "I have a cough")["reply"] == "reply 1"
    assert chat(alice, "s1", "for two days")["reply"] == "reply 3"   # 2 earlier messages + the new one
    assert chat(alice, "s2", "my knee hurts")["reply"] == "reply 1"  # a new session starts empty


def test_one_users_conversation_never_reaches_another_users_report(api):
    chat(api.as_user("alice@example.test"), "same-id", "alice has a cough")
    bob = api.as_user("bob@example.test")
    assert bob.post("/api/generate_summary?session_id=same-id").json() == {"summary": "No conversation found yet."}

    chat(bob, "same-id", "bob has a sore knee")   # same session id, different user
    assert bob.post("/api/generate_summary?session_id=same-id").json()["saved"]
    assert [m["message"] for m in api.seen["summary"]["conversation"]] == ["bob has a sore knee", "reply 1"]


def test_report_uses_the_requested_session_or_the_latest_one(api):
    alice = api.as_user("alice@example.test")
    chat(alice, "old", "old complaint")
    chat(alice, "new", "new complaint")
    old, new = api.main.sessions.docs
    new["updated_at"] = old["updated_at"] + timedelta(minutes=5)   # both were saved within one clock tick
    alice.post("/api/generate_diagnosis?session_id=old")
    assert api.seen["diagnosis"]["conversation"][0] == {"role": "patient", "message": "old complaint"}
    alice.post("/api/generate_diagnosis")   # the legacy page sends no session id
    assert api.seen["diagnosis"]["conversation"][0]["message"] == "new complaint"


def test_session_id_cannot_be_a_file_path(api):
    r = api.as_user("alice@example.test").post("/api/chat", json={"session_id": "../../evil", "message": "hi"})
    assert r.status_code == 422


# ----------------------------------------------------------------------------- reports
def test_summary_is_only_readable_by_its_owner(api):
    alice = api.as_user("alice@example.test")
    chat(alice, "s1", "I have a cough")
    summary_id = alice.post("/api/generate_summary?session_id=s1").json()["id"]
    assert alice.get(f"/api/summaries/{summary_id}").json()["summary_text"] == "summary of 2 messages"
    assert api.as_user("bob@example.test").get(f"/api/summaries/{summary_id}").status_code == 404
    assert alice.get("/api/summaries/not-an-id").status_code == 404


def test_health_plan_is_saved_and_gets_the_triage_level(api):
    alice = api.as_user("alice@example.test")
    assert alice.post("/api/generate_plan?session_id=s1").json() == {"plan": "⚠ Please have a conversation first."}
    chat(alice, "s1", "I have a cough")
    assert alice.post("/api/generate_plan?session_id=s1").json() == {"plan": "plan of 2 messages", "saved": True}
    assert api.seen["plan"]["extra"] == ("Routine",)
    saved = api.main.health_plans.docs[0]
    assert saved["user_email"] == "alice@example.test" and saved["plan_text"] == "plan of 2 messages"


def test_model_failure_is_a_503_and_nothing_is_saved(api, monkeypatch):
    def down(*a):
        raise LLMError("Ollama request failed: ConnectionError")

    monkeypatch.setattr(api.main, "generate_summary", down)
    alice = api.as_user("alice@example.test")
    chat(alice, "s1", "I have a cough")
    assert alice.post("/api/generate_summary?session_id=s1").status_code == 503
    assert api.main.summaries.docs == []


# ----------------------------------------------------------------------------- triage rules
def test_blood_pressure_string_from_the_extractor_triggers_the_low_bp_rule():
    assert evaluate_triage({"vitals": {"bp": "85/50"}})["level"] == "Emergency"
    assert evaluate_triage({"vitals": {"bp": "120/80", "hr": "80 bpm"}})["level"] == "Routine"


def test_fahrenheit_temperature_is_not_read_as_celsius():
    assert evaluate_triage({"vitals": {"temp": "99 F"}})["level"] == "Routine"
    assert evaluate_triage({"vitals": {"temp": "103 F"}})["level"] == "Urgent"      # 39.4 °C
    assert evaluate_triage({"vitals": {"temp": "40.5"}})["level"] == "Emergency"


def test_malformed_vitals_do_not_crash_triage():
    assert evaluate_triage({"vitals": "not recorded"})["level"] == "Routine"


def test_condition_named_in_the_conversation_upgrades_triage(api, monkeypatch):
    assert mentioned_conditions("Could this be Appendicitis?") == ["appendicitis"]
    assert mentioned_conditions("just a cough") == []
    triage = chat(api.as_user("alice@example.test"), "s1", "my doctor suspected appendicitis last year")["triage"]
    assert triage["level"] == "Emergency" and "appendicitis" in triage["reason"]
