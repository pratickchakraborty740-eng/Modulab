import sqlite3

import pytest

from app.cli import create_admin, promote
from app.db.database import MIGRATIONS, db_path, init_db
from tests.conftest import PASSWORD, auth, login, make_user, register, token_for

ADMIN_ONLY = [("get", "/api/admin/dashboard"), ("get", "/api/admin/users"), ("get", "/api/admin/audit")]
PROTECTED = ADMIN_ONLY + [("get", "/api/student/dashboard"), ("get", "/api/instructor/dashboard"),
                          ("get", "/api/history"), ("get", "/api/quiz/results"), ("get", "/api/progress"),
                          ("get", "/api/ml/models"), ("get", "/api/constellation/QPSK")]


def call(client, method, path, headers=None, **kw):
    return getattr(client, method)(path, headers=headers, **kw)


def test_every_protected_endpoint_returns_401_without_a_token(client):
    for method, path in PROTECTED:
        assert call(client, method, path).status_code == 401, path
    assert client.post("/api/simulate", json={"scheme": "QPSK", "snr_db": 10}).status_code == 401
    assert client.post("/api/adaptive/select", json={"snr_db": 10, "target_ber": 1e-3}).status_code == 401
    assert client.post("/api/ml/train", json={}).status_code == 401
    assert client.get("/api/health").status_code == 200  # intentionally public


def test_student_permissions(client, student):
    assert call(client, "get", "/api/student/dashboard", student).status_code == 200
    assert call(client, "get", "/api/history", student).status_code == 200
    assert client.post("/api/simulate", json={"scheme": "QPSK", "snr_db": 10, "bit_count": 2000}, headers=student).status_code == 200
    for method, path in ADMIN_ONLY + [("get", "/api/instructor/dashboard")]:
        assert call(client, method, path, student).status_code == 403, path


def test_student_cannot_escalate_via_admin_endpoints(client, student):
    me = client.get("/api/auth/me", headers=student).json()["user"]
    for payload in ({"role": "admin"}, {"role": "instructor"}):
        assert client.patch(f"/api/admin/users/{me['id']}/role", json=payload, headers=student).status_code == 403
    assert client.patch(f"/api/admin/users/{me['id']}/status", json={"is_active": True}, headers=student).status_code == 403
    assert client.get("/api/auth/me", headers=student).json()["user"]["role"] == "student"


def test_instructor_permissions(client, instructor):
    assert call(client, "get", "/api/instructor/dashboard", instructor).status_code == 200
    assert call(client, "get", "/api/history", instructor).status_code == 200
    assert call(client, "get", "/api/student/dashboard", instructor).status_code == 403
    for method, path in ADMIN_ONLY:
        assert call(client, method, path, instructor).status_code == 403, path
    uid = client.get("/api/auth/me", headers=instructor).json()["user"]["id"]
    assert client.patch(f"/api/admin/users/{uid}/role", json={"role": "admin"}, headers=instructor).status_code == 403


def test_instructor_analytics_are_aggregate_only(client, instructor):
    make_user("s1@example.com", name="Alice Private"); make_user("s2@example.com", name="Bob Private")
    for email, score in (("s1@example.com", 8), ("s2@example.com", 6)):
        h = auth(token_for(client, email))
        client.post("/api/history", headers=h, json={"experiment_id": "exp2", "modulation": "QPSK", "snr_db": 10, "ber": 0.001,
                    "bit_count": 1000, "error_count": 1, "target_ber": 0.001, "recommendation": "QPSK", "target_met": True})
        client.post("/api/quiz/results", headers=h, json={"experiment_id": "exp2", "experiment_title": "QPSK", "score": score, "total": 10})
    r = client.get("/api/instructor/dashboard", headers=instructor)
    body = r.json()
    assert body["student_count"] == 2
    exp2 = next(e for e in body["experiments"] if e["experiment_id"] == "exp2")
    assert exp2["students_ran"] == 2 and exp2["students_completed"] == 2 and exp2["quiz_attempts"] == 2
    assert exp2["avg_score_pct"] == 70.0
    for private in ("s1@example.com", "Alice", "Bob", "email", "full_name"):
        assert private not in r.text


def test_admin_permissions_and_user_management(client, admin):
    for method, path in ADMIN_ONLY:
        assert call(client, method, path, admin).status_code == 200, path
    assert call(client, "get", "/api/instructor/dashboard", admin).status_code == 200
    register(client, "target@example.com", "Target User")
    users = client.get("/api/admin/users?search=target", headers=admin).json()
    assert users["total"] == 1
    uid = users["users"][0]["id"]
    r = client.patch(f"/api/admin/users/{uid}/role", json={"role": "instructor"}, headers=admin)
    assert r.status_code == 200 and r.json()["user"]["role"] == "instructor"
    audit = client.get("/api/admin/audit", headers=admin).json()["entries"]
    assert any(e["action"] == "role_changed" and e["detail"] == "student -> instructor" for e in audit)


def test_role_change_takes_effect_immediately_on_existing_token(client, admin):
    make_user("promo@example.com"); tok = auth(token_for(client, "promo@example.com"))
    uid = client.get("/api/auth/me", headers=tok).json()["user"]["id"]
    assert client.get("/api/admin/users", headers=tok).status_code == 403
    client.patch(f"/api/admin/users/{uid}/role", json={"role": "admin"}, headers=admin)
    assert client.get("/api/admin/users", headers=tok).status_code == 200
    client.patch(f"/api/admin/users/{uid}/role", json={"role": "student"}, headers=admin)
    assert client.get("/api/admin/users", headers=tok).status_code == 403


def test_admin_cannot_lock_themselves_out(client, admin):
    me = client.get("/api/auth/me", headers=admin).json()["user"]
    assert client.patch(f"/api/admin/users/{me['id']}/role", json={"role": "student"}, headers=admin).status_code == 400
    assert client.patch(f"/api/admin/users/{me['id']}/status", json={"is_active": False}, headers=admin).status_code == 400


def test_admin_input_validation(client, admin):
    assert client.patch("/api/admin/users/999/role", json={"role": "student"}, headers=admin).status_code == 404
    assert client.patch("/api/admin/users/1/role", json={"role": "superuser"}, headers=admin).status_code == 422
    assert client.get("/api/admin/users?role=hacker", headers=admin).status_code == 422
    assert client.get("/api/admin/users?page_size=1000", headers=admin).status_code == 422


def test_admin_user_list_pagination_search_and_filters(client, admin):
    for i in range(12):
        make_user(f"p{i:02d}@example.com", name=f"Paged {i}")
    make_user("teach@example.com", "instructor")
    page1 = client.get("/api/admin/users?page=1&page_size=5", headers=admin).json()
    assert page1["total"] == 14 and page1["pages"] == 3 and len(page1["users"]) == 5
    assert len(client.get("/api/admin/users?page=3&page_size=5", headers=admin).json()["users"]) == 4
    assert client.get("/api/admin/users?role=instructor", headers=admin).json()["total"] == 1
    assert client.get("/api/admin/users?search=100%25", headers=admin).json()["total"] == 0  # LIKE wildcards escaped


def test_admin_dashboard_numbers_come_from_the_database(client, admin):
    make_user("a@example.com"); make_user("b@example.com", "instructor")
    d = client.get("/api/admin/dashboard", headers=admin).json()
    assert d["total_users"] == 3 and d["users_by_role"] == {"student": 1, "instructor": 1, "admin": 1}
    assert d["active_users"] == 3 and len(d["recent_registrations"]) == 3
    assert all("password_hash" not in u for u in d["recent_registrations"])


def test_cli_creates_admin_securely(monkeypatch, client):
    monkeypatch.setenv("MODULAB_ADMIN_PASSWORD", PASSWORD)
    create_admin("first.admin@example.com", "First Admin")
    me = client.get("/api/auth/me", headers=auth(token_for(client, "first.admin@example.com"))).json()["user"]
    assert me["role"] == "admin"


def test_cli_rejects_weak_password_and_duplicates(monkeypatch):
    monkeypatch.setenv("MODULAB_ADMIN_PASSWORD", "weak")
    with pytest.raises(SystemExit):
        create_admin("weak.admin@example.com", "Weak")
    monkeypatch.setenv("MODULAB_ADMIN_PASSWORD", PASSWORD)
    create_admin("dup.admin@example.com", "Dup")
    with pytest.raises(SystemExit):
        create_admin("dup.admin@example.com", "Dup")


def test_promote_command(client):
    register(client, "grow@example.com")
    promote("grow@example.com", "instructor")
    assert client.get("/api/auth/me", headers=auth(token_for(client, "grow@example.com"))).json()["user"]["role"] == "instructor"


def test_no_default_admin_exists_on_a_fresh_database(client):
    assert sqlite3.connect(db_path()).execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0


def _record(**over):
    return {"modulation": "QPSK", "snr_db": 12.0, "ber": 0.001, "bit_count": 1000, "error_count": 1,
            "target_ber": 0.001, "recommendation": "QPSK", "target_met": True, **over}


def test_users_cannot_see_or_delete_each_others_records(client):
    make_user("alice@example.com"); make_user("bob@example.com")
    alice, bob = auth(token_for(client, "alice@example.com")), auth(token_for(client, "bob@example.com"))
    rec = client.post("/api/history", json=_record(), headers=alice).json()
    client.post("/api/quiz/results", json={"experiment_id": "exp1", "experiment_title": "BPSK", "score": 9, "total": 10}, headers=alice)
    assert len(client.get("/api/history", headers=alice).json()["records"]) == 1
    assert client.get("/api/history", headers=bob).json()["records"] == []
    assert client.get("/api/quiz/results", headers=bob).json()["results"] == []
    assert client.delete(f"/api/history/{rec['id']}", headers=bob).status_code == 404
    client.delete("/api/history", headers=bob)
    assert len(client.get("/api/history", headers=alice).json()["records"]) == 1
    assert client.delete(f"/api/history/{rec['id']}", headers=alice).status_code == 200


def test_ml_models_are_private_to_their_owner(client):
    make_user("m1@example.com"); make_user("m2@example.com")
    a, b = auth(token_for(client, "m1@example.com")), auth(token_for(client, "m2@example.com"))
    model = client.post("/api/ml/train", json={"samples": 100}, headers=a).json()
    assert client.post("/api/ml/predict", json={"model_id": model["model_id"], "snr": 15}, headers=a).status_code == 200
    assert client.post("/api/ml/predict", json={"model_id": model["model_id"], "snr": 15}, headers=b).status_code == 404
    assert client.get("/api/ml/models", headers=b).json()["models"] == []


def test_progress_tracks_runs_and_quizzes_per_user(client, student):
    assert client.get("/api/progress", headers=student).json()["progress"] == []
    client.post("/api/history", json=_record(experiment_id="exp2"), headers=student)
    p = {x["experiment_id"]: x for x in client.get("/api/progress", headers=student).json()["progress"]}
    assert p["exp2"]["status"] == "in_progress" and p["exp2"]["simulation_runs"] == 1
    for score in (7, 4):
        client.post("/api/quiz/results", json={"experiment_id": "exp2", "experiment_title": "QPSK", "score": score, "total": 10}, headers=student)
    p = {x["experiment_id"]: x for x in client.get("/api/progress", headers=student).json()["progress"]}
    assert p["exp2"]["status"] == "completed" and p["exp2"]["quiz_best"] == 7  # best score kept, not latest
    assert client.get("/api/student/dashboard", headers=student).json()["counts"] == {"simulations": 1, "quiz_attempts": 2, "experiments_completed": 1}


def test_validation_errors_for_records(client, student):
    assert client.post("/api/history", json=_record(experiment_id="exp99"), headers=student).status_code == 422
    assert client.post("/api/quiz/results", json={"experiment_id": "nope", "experiment_title": "x", "score": 1, "total": 10}, headers=student).status_code == 422
    assert client.post("/api/quiz/results", json={"experiment_id": "exp1", "experiment_title": "x", "score": 12, "total": 10}, headers=student).status_code == 422


def test_migration_upgrades_a_v1_database_in_place(tmp_path, monkeypatch):
    legacy = tmp_path / "legacy.sqlite3"
    conn = sqlite3.connect(legacy)
    conn.executescript(MIGRATIONS[0][1])
    conn.execute("INSERT INTO simulation_history VALUES ('old1','2026-01-01T00:00:00','Lab','QPSK',10,'AWGN',0.01,1000,10,0.001,'QPSK',1)")
    conn.commit(); conn.close()
    monkeypatch.setenv("MODULAB_DB", str(legacy))
    assert init_db() == 2 and init_db() == 2  # idempotent
    conn = sqlite3.connect(legacy)
    assert {"user_id", "experiment_id"} <= {r[1] for r in conn.execute("PRAGMA table_info(simulation_history)")}
    assert conn.execute("SELECT COUNT(*) FROM simulation_history").fetchone()[0] == 1       # data preserved
    assert conn.execute("SELECT user_id FROM simulation_history").fetchone()[0] is None     # unowned: visible to nobody
    conn.close()
