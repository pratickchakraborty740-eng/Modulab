"""Registration, login, refresh-token rotation, logout, profile, password change/reset."""
from __future__ import annotations

import logging
import secrets
import sqlite3
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from .. import ratelimit
from ..auth_schemas import (ChangePasswordRequest, ForgotPasswordRequest, LoginRequest, RegisterRequest,
                            ResetPasswordRequest, UpdateProfileRequest)
from ..config import settings
from ..db import users as repo
from ..deps import current_user
from ..security import (create_access_token, hash_password, in_future_iso, needs_rehash, new_opaque_token,
                        now_iso, password_problems, verify_password)

router = APIRouter(prefix="/api/auth", tags=["auth"])
mail_log = logging.getLogger("modulab.mail")

REFRESH_COOKIE = "modulab_rt"
CSRF_COOKIE = "modulab_csrf"
CSRF_HEADER = "x-csrf-token"
REUSE_GRACE_SECONDS = 10  # a just-rotated token reused within this window is a benign multi-tab race


def _err(code: int, key: str, message: str, headers: dict | None = None) -> HTTPException:
    return HTTPException(code, detail={"code": key, "message": message}, headers=headers)


def _client_key(request: Request, email: str) -> str:
    return f"{request.client.host if request.client else 'unknown'}|{email.lower()}"


def _set_session_cookies(response: Response, refresh_token: str) -> None:
    cfg = settings()
    max_age = cfg.refresh_ttl_days * 86400
    # Refresh token: HttpOnly (JavaScript cannot read it), scoped to the auth routes only.
    response.set_cookie(REFRESH_COOKIE, refresh_token, max_age=max_age, httponly=True, secure=cfg.cookie_secure,
                        samesite=cfg.cookie_samesite, path="/api/auth")
    # CSRF token: readable by the frontend and echoed in a header (double-submit). Rotates on every refresh.
    response.set_cookie(CSRF_COOKIE, secrets.token_urlsafe(32), max_age=max_age, httponly=False,
                        secure=cfg.cookie_secure, samesite=cfg.cookie_samesite, path="/")


def _clear_session_cookies(response: Response) -> None:
    cfg = settings()
    response.delete_cookie(REFRESH_COOKIE, path="/api/auth", secure=cfg.cookie_secure, httponly=True, samesite=cfg.cookie_samesite)
    response.delete_cookie(CSRF_COOKIE, path="/", secure=cfg.cookie_secure, samesite=cfg.cookie_samesite)


def _check_csrf(request: Request) -> None:
    cookie, header = request.cookies.get(CSRF_COOKIE), request.headers.get(CSRF_HEADER)
    if not cookie or not header or not secrets.compare_digest(cookie, header):
        raise _err(status.HTTP_403_FORBIDDEN, "csrf_failed", "Security check failed. Please reload the page.")


def _issue_session(response: Response, user: dict, family_id: str | None = None) -> dict:
    cfg = settings()
    refresh = new_opaque_token()
    repo.store_refresh_token(user["id"], family_id or uuid.uuid4().hex, refresh, in_future_iso(days=cfg.refresh_ttl_days))
    _set_session_cookies(response, refresh)
    token, ttl = create_access_token(user["id"], user["role"])
    return {"access_token": token, "token_type": "bearer", "expires_in": ttl}


@router.post("/register", status_code=201)
def register(req: RegisterRequest) -> dict:
    # Public registration ALWAYS creates a student; the schema has no role field at all.
    try:
        user = repo.create_user(str(req.email), req.full_name, hash_password(req.password), role="student")
    except sqlite3.IntegrityError:
        raise _err(status.HTTP_409_CONFLICT, "email_taken", "An account with this email already exists.")
    repo.audit("user_registered", actor=user, target=user)
    return {"user": repo.public_user(user)}


@router.post("/login")
def login(req: LoginRequest, request: Request, response: Response) -> dict:
    key = _client_key(request, str(req.email))
    wait = ratelimit.retry_after(key)
    if wait:
        raise _err(status.HTTP_429_TOO_MANY_REQUESTS, "too_many_attempts",
                   f"Too many failed attempts. Try again in {wait} seconds.", {"Retry-After": str(wait)})
    user = repo.get_by_email(str(req.email))
    ok = verify_password(req.password, user["password_hash"] if user else None)
    if not user or not ok:
        ratelimit.record_failure(key)
        raise _err(status.HTTP_401_UNAUTHORIZED, "invalid_credentials", "Incorrect email or password.")
    if not user["is_active"]:
        raise _err(status.HTTP_403_FORBIDDEN, "account_disabled", "This account has been deactivated.")
    ratelimit.clear(key)
    if needs_rehash(user["password_hash"]):
        repo.update_password(user["id"], hash_password(req.password))
    repo.touch_login(user["id"])
    return _issue_session(response, user)


@router.post("/refresh")
def refresh(request: Request, response: Response) -> dict:
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise _err(status.HTTP_401_UNAUTHORIZED, "no_session", "No active session.")
    _check_csrf(request)
    record = repo.get_refresh_token(token)
    if record is None:
        _clear_session_cookies(response)
        raise _err(status.HTTP_401_UNAUTHORIZED, "session_invalid", "Session is no longer valid.")
    if record["revoked_at"]:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(record["revoked_at"])).total_seconds()
        if age > REUSE_GRACE_SECONDS:
            repo.revoke_family(record["family_id"])  # replay of an old token: assume theft, kill the session
        raise _err(status.HTTP_401_UNAUTHORIZED, "session_invalid", "Session is no longer valid.")
    if record["expires_at"] < now_iso():
        raise _err(status.HTTP_401_UNAUTHORIZED, "session_expired", "Your session has expired. Please sign in again.")
    user = repo.get_by_id(record["user_id"])
    if user is None or not user["is_active"]:
        repo.revoke_family(record["family_id"])
        raise _err(status.HTTP_401_UNAUTHORIZED, "account_unavailable", "This account is unavailable.")
    repo.revoke_refresh_token(record["id"])  # rotation: each refresh token works exactly once
    return _issue_session(response, user, family_id=record["family_id"])


@router.post("/logout")
def logout(request: Request, response: Response) -> dict:
    token = request.cookies.get(REFRESH_COOKIE)
    if token:
        _check_csrf(request)
        record = repo.get_refresh_token(token)
        if record:
            repo.revoke_family(record["family_id"])
    _clear_session_cookies(response)
    return {"detail": "Logged out."}


@router.get("/me")
def me(user: dict = Depends(current_user)) -> dict:
    return {"user": repo.public_user(user)}


@router.patch("/me")
def update_me(req: UpdateProfileRequest, user: dict = Depends(current_user)) -> dict:
    repo.update_name(user["id"], req.full_name)
    return {"user": repo.public_user(repo.get_by_id(user["id"]))}


@router.post("/change-password")
def change_password(req: ChangePasswordRequest, response: Response, user: dict = Depends(current_user)) -> dict:
    if not verify_password(req.current_password, user["password_hash"]):
        raise _err(status.HTTP_400_BAD_REQUEST, "wrong_password", "Current password is incorrect.")
    if req.new_password != req.confirm_password:
        raise _err(status.HTTP_422_UNPROCESSABLE_ENTITY, "mismatch", "Passwords do not match.")
    problems = password_problems(req.new_password, user["email"], user["full_name"])
    if problems:
        raise _err(status.HTTP_422_UNPROCESSABLE_ENTITY, "weak_password", " ".join(problems))
    repo.update_password(user["id"], hash_password(req.new_password))
    repo.revoke_all_for_user(user["id"])
    repo.audit("password_changed", actor=user, target=user)
    _clear_session_cookies(response)
    return {"detail": "Password changed. Please sign in again."}


def deliver_reset_link(user: dict, token: str) -> None:
    """
    No mail server is configured, so this is a DEVELOPMENT channel: the link is written to the server
    console when MODULAB_DEV_PRINT_RESET_LINKS is on. In production, replace with a real mail sender.
    """
    cfg = settings()
    if cfg.dev_print_reset_links:
        mail_log.warning("DEV MAIL to %s: reset your password at %s/reset-password?token=%s",
                         user["email"], cfg.frontend_url, token)


@router.post("/forgot-password", status_code=202)
def forgot_password(req: ForgotPasswordRequest, request: Request) -> dict:
    key = "reset|" + _client_key(request, str(req.email))
    if ratelimit.retry_after(key):
        raise _err(status.HTTP_429_TOO_MANY_REQUESTS, "too_many_attempts", "Too many requests. Try again later.")
    ratelimit.record_failure(key)
    user = repo.get_by_email(str(req.email))
    if user and user["is_active"]:
        token = new_opaque_token()
        repo.store_reset_token(user["id"], token, in_future_iso(minutes=settings().reset_ttl_minutes))
        deliver_reset_link(user, token)
    # Identical response whether or not the account exists: no email enumeration.
    return {"detail": "If an account exists for that email, a reset link has been sent."}


@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest) -> dict:
    if req.new_password != req.confirm_password:
        raise _err(status.HTTP_422_UNPROCESSABLE_ENTITY, "mismatch", "Passwords do not match.")
    peeked = repo.peek_reset_token(req.token)
    if peeked is None:
        raise _err(status.HTTP_400_BAD_REQUEST, "invalid_token", "This reset link is invalid or has expired.")
    user = repo.get_by_id(peeked)
    problems = password_problems(req.new_password, user["email"], user["full_name"])
    if problems:
        raise _err(status.HTTP_422_UNPROCESSABLE_ENTITY, "weak_password", " ".join(problems))
    user_id = repo.consume_reset_token(req.token)  # atomic single use
    if user_id is None:
        raise _err(status.HTTP_400_BAD_REQUEST, "invalid_token", "This reset link is invalid or has expired.")
    repo.update_password(user_id, hash_password(req.new_password))
    repo.revoke_all_for_user(user_id)
    repo.audit("password_reset", actor=user, target=user)
    return {"detail": "Password updated. You can now sign in."}
