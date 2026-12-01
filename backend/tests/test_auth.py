import sqlite3
from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.config import settings
from app.db.database import db_path
from app.routers import auth as auth_router
from tests.conftest import PASSWORD, auth, login, make_user, register, token_for


# ---------------------------------------------------------------- registration
def test_register_creates_student_and_never_returns_hash(client):
    r = register(client, "new@example.com", "New Person")
    assert r.status_code == 201
    user = r.json()["user"]
    assert user["role"] == "student" and user["is_active"] is True
    assert set(user) == {"id", "email", "full_name", "role", "is_active", "created_at", "last_login_at"}
    assert PASSWORD not in r.text


def test_password_is_stored_as_argon2_hash_not_plaintext(client):
    register(client, "hash@example.com")
    row = sqlite3.connect(db_path()).execute("SELECT password_hash FROM users WHERE email='hash@example.com'").fetchone()
    assert row[0].startswith("$argon2id$") and PASSWORD not in row[0]


def test_public_registration_cannot_choose_a_role(client):
    r = client.post("/api/auth/register", json={
        "full_name": "Sneaky", "email": "sneaky@example.com", "password": PASSWORD,
        "confirm_password": PASSWORD, "role": "admin"})
    assert r.status_code == 422
    assert login(client, "sneaky@example.com").status_code == 401  # account was not created


def test_duplicate_email_is_rejected_case_insensitively(client):
    assert register(client, "dup@example.com").status_code == 201
    r = register(client, "DUP@Example.com")
    assert r.status_code == 409 and r.json()["detail"]["code"] == "email_taken"


@pytest.mark.parametrize("password,fragment", [
    ("short1A", "at least 10"), ("alllowercase123", "uppercase"), ("ALLUPPERCASE123", "lowercase"),
    ("NoDigitsHereAtAll", "digit"), ("Password123", "too common")])
def test_weak_passwords_rejected_without_echoing_them(client, password, fragment):
    r = register(client, "weak@example.com", password=password)
    assert r.status_code == 422 and fragment in r.json()["detail"]["message"]
    assert password not in r.text  # the validation error must never echo the password back


def test_mismatched_passwords_and_bad_email_rejected(client):
    r = client.post("/api/auth/register", json={"full_name": "A B", "email": "m@example.com",
                                                "password": PASSWORD, "confirm_password": PASSWORD + "x"})
    assert r.status_code == 422 and "do not match" in r.json()["detail"]["message"]
    assert register(client, "not-an-email").status_code == 422


# ----------------------------------------------------------------------- login
def test_login_success_and_me(client):
    register(client, "me@example.com", "Me Person")
    r = login(client, "me@example.com")
    assert r.status_code == 200
    body = r.json()
    assert body["token_type"] == "bearer" and body["expires_in"] == settings().access_ttl_minutes * 60
    me = client.get("/api/auth/me", headers=auth(body["access_token"])).json()["user"]
    assert me["email"] == "me@example.com" and me["role"] == "student" and "password_hash" not in me


def test_invalid_credentials_are_indistinguishable(client):
    register(client, "real@example.com")
    wrong_pw, no_user = login(client, "real@example.com", "WrongPassw0rd!"), login(client, "ghost@example.com")
    assert wrong_pw.status_code == no_user.status_code == 401 and wrong_pw.json() == no_user.json()


def test_login_throttling_blocks_even_the_correct_password(client):
    register(client, "brute@example.com")
    for _ in range(settings().login_max_attempts):
        assert login(client, "brute@example.com", "WrongPassw0rd!").status_code == 401
    r = login(client, "brute@example.com")
    assert r.status_code == 429 and "Retry-After" in r.headers


def test_login_sets_httponly_refresh_cookie_scoped_to_auth_routes(client):
    register(client, "cookie@example.com")
    cookies = login(client, "cookie@example.com").headers.get_list("set-cookie")
    refresh = next(c for c in cookies if c.startswith(auth_router.REFRESH_COOKIE))
    assert "HttpOnly" in refresh and "Path=/api/auth" in refresh and "SameSite=lax" in refresh
    assert "access_token" not in "".join(cookies)


# ------------------------------------------------------------------ JWT checks
def _forge(**overrides):
    cfg, now = settings(), datetime.now(timezone.utc)
    return {"iss": cfg.jwt_issuer, "aud": cfg.jwt_audience, "sub": "1", "type": "access",
            "iat": now, "exp": now + timedelta(minutes=5), **overrides}


def test_missing_expired_tampered_and_foreign_tokens_get_401(client):
    make_user("jwt@example.com")
    cfg = settings()
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers=auth("garbage")).status_code == 401
    expired = jwt.encode(_forge(exp=datetime.now(timezone.utc) - timedelta(seconds=5)), cfg.jwt_secret, "HS256")
    r = client.get("/api/auth/me", headers=auth(expired))
    assert r.status_code == 401 and r.json()["detail"]["code"] == "token_expired"
    for bad in (jwt.encode(_forge(), "some-other-secret-" + "y" * 40, "HS256"),
                jwt.encode(_forge(aud="someone-else"), cfg.jwt_secret, "HS256"),
                jwt.encode(_forge(type="refresh"), cfg.jwt_secret, "HS256"),
                jwt.encode(_forge(), None, algorithm="none")):
        assert client.get("/api/auth/me", headers=auth(bad)).status_code == 401


def test_token_claiming_admin_does_not_grant_admin(client, student):
    """The role claim is informational: authorization re-reads the database."""
    forged = jwt.encode(_forge(sub="1", role="admin"), settings().jwt_secret, "HS256")
    assert client.get("/api/admin/users", headers=auth(forged)).status_code == 403


# ------------------------------------------------------- refresh / logout
def _refresh(client, csrf=True):
    headers = {auth_router.CSRF_HEADER: client.cookies.get(auth_router.CSRF_COOKIE)} if csrf else {}
    return client.post("/api/auth/refresh", headers=headers)


def test_refresh_requires_csrf_header(client):
    register(client, "csrf@example.com"); login(client, "csrf@example.com")
    assert _refresh(client, csrf=False).status_code == 403
    assert _refresh(client, csrf=True).status_code == 200


def test_refresh_rotates_and_restores_session(client):
    register(client, "rot@example.com"); login(client, "rot@example.com")
    r = _refresh(client)
    assert r.status_code == 200
    me = client.get("/api/auth/me", headers=auth(r.json()["access_token"]))
    assert me.status_code == 200 and me.json()["user"]["email"] == "rot@example.com"


def test_replaying_an_old_refresh_token_kills_the_whole_session(client, monkeypatch):
    monkeypatch.setattr(auth_router, "REUSE_GRACE_SECONDS", -1)
    register(client, "theft@example.com"); login(client, "theft@example.com")
    stolen = client.cookies.get(auth_router.REFRESH_COOKIE)

    def headers():  # the CSRF token rotates with every refresh, so always read the current one
        return {auth_router.CSRF_HEADER: client.cookies.get(auth_router.CSRF_COOKIE)}

    assert _refresh(client).status_code == 200
    legit_newer = client.cookies.get(auth_router.REFRESH_COOKIE)
    assert legit_newer != stolen
    client.cookies.set(auth_router.REFRESH_COOKIE, stolen, path="/api/auth")
    assert client.post("/api/auth/refresh", headers=headers()).status_code == 401   # attacker replays old token
    client.cookies.set(auth_router.REFRESH_COOKIE, legit_newer, path="/api/auth")
    assert client.post("/api/auth/refresh", headers=headers()).status_code == 401   # family revoked: newer token dead too


def test_benign_double_refresh_within_grace_window_does_not_log_the_user_out(client):
    """Two tabs refreshing at once must not be mistaken for theft."""
    register(client, "tabs@example.com"); login(client, "tabs@example.com")
    first = client.cookies.get(auth_router.REFRESH_COOKIE)
    headers = lambda: {auth_router.CSRF_HEADER: client.cookies.get(auth_router.CSRF_COOKIE)}  # noqa: E731
    assert client.post("/api/auth/refresh", headers=headers()).status_code == 200
    newer = client.cookies.get(auth_router.REFRESH_COOKIE)
    client.cookies.set(auth_router.REFRESH_COOKIE, first, path="/api/auth")
    assert client.post("/api/auth/refresh", headers=headers()).status_code == 401   # the late tab is refused...
    client.cookies.set(auth_router.REFRESH_COOKIE, newer, path="/api/auth")
    assert client.post("/api/auth/refresh", headers=headers()).status_code == 200   # ...but the session survives


def test_logout_revokes_refresh_token(client):
    register(client, "out@example.com"); login(client, "out@example.com")
    saved, csrf = client.cookies.get(auth_router.REFRESH_COOKIE), client.cookies.get(auth_router.CSRF_COOKIE)
    assert client.post("/api/auth/logout", headers={auth_router.CSRF_HEADER: csrf}).status_code == 200
    client.cookies.set(auth_router.REFRESH_COOKIE, saved, path="/api/auth")
    client.cookies.set(auth_router.CSRF_COOKIE, csrf, path="/")
    assert client.post("/api/auth/refresh", headers={auth_router.CSRF_HEADER: csrf}).status_code == 401


def test_refresh_without_cookie_is_401(client):
    assert client.post("/api/auth/refresh").status_code == 401


# --------------------------------------------------------- account lifecycle
def test_deactivated_account_is_locked_out_immediately(client, admin):
    make_user("victim@example.com")
    tok = token_for(client, "victim@example.com")
    uid = client.get("/api/auth/me", headers=auth(tok)).json()["user"]["id"]
    assert client.patch(f"/api/admin/users/{uid}/status", json={"is_active": False}, headers=admin).status_code == 200
    assert client.get("/api/auth/me", headers=auth(tok)).status_code == 401
    assert login(client, "victim@example.com").status_code == 403


def test_change_password_flow(client):
    register(client, "chg@example.com"); tok = token_for(client, "chg@example.com")
    new = "Another1Passw0rd"
    assert client.post("/api/auth/change-password", headers=auth(tok), json={
        "current_password": "WrongPassw0rd!", "new_password": new, "confirm_password": new}).status_code == 400
    assert client.post("/api/auth/change-password", headers=auth(tok), json={
        "current_password": PASSWORD, "new_password": new, "confirm_password": new}).status_code == 200
    assert login(client, "chg@example.com").status_code == 401
    assert login(client, "chg@example.com", new).status_code == 200


def test_password_reset_flow(client, monkeypatch):
    captured = {}
    monkeypatch.setattr(auth_router, "deliver_reset_link", lambda user, token: captured.update(token=token))
    register(client, "reset@example.com"); login(client, "reset@example.com")
    r1 = client.post("/api/auth/forgot-password", json={"email": "reset@example.com"})
    r2 = client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"})
    assert r1.status_code == r2.status_code == 202 and r1.json() == r2.json()  # no account enumeration
    token, new = captured["token"], "Brand1NewPassw0rd"
    assert client.post("/api/auth/reset-password", json={"token": token, "new_password": "weak", "confirm_password": "weak"}).status_code == 422
    assert client.post("/api/auth/reset-password", json={"token": token, "new_password": new, "confirm_password": new}).status_code == 200
    assert client.post("/api/auth/reset-password", json={"token": token, "new_password": new, "confirm_password": new}).status_code == 400
    assert login(client, "reset@example.com", new).status_code == 200


def test_invalid_reset_token_rejected(client):
    r = client.post("/api/auth/reset-password", json={"token": "x" * 40, "new_password": PASSWORD, "confirm_password": PASSWORD})
    assert r.status_code == 400


def test_profile_update_cannot_smuggle_a_role(client, student):
    assert client.patch("/api/auth/me", headers=student, json={"full_name": "New Name"}).status_code == 200
    assert client.patch("/api/auth/me", headers=student, json={"full_name": "X Y", "role": "admin"}).status_code == 422
    assert client.get("/api/auth/me", headers=student).json()["user"]["role"] == "student"


def test_production_refuses_to_start_without_a_strong_secret(monkeypatch):
    from app.config import load_settings
    monkeypatch.setenv("MODULAB_ENV", "production")
    monkeypatch.delenv("MODULAB_JWT_SECRET", raising=False)
    with pytest.raises(RuntimeError):
        load_settings()
    monkeypatch.setenv("MODULAB_JWT_SECRET", "short")
    with pytest.raises(RuntimeError):
        load_settings()
    monkeypatch.setenv("MODULAB_JWT_SECRET", "z" * 40)
    assert load_settings().cookie_secure is True
