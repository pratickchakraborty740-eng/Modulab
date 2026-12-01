"""Password hashing, password policy, JWT creation/validation, opaque tokens."""
from __future__ import annotations

import hashlib
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from .config import settings

_hasher = PasswordHasher()  # Argon2id, library defaults
# Verified against when the account does not exist, so timing does not reveal whether it does.
_DUMMY_HASH = _hasher.hash("modulab-dummy-password-for-timing")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    return _hasher.check_needs_rehash(password_hash)


COMMON_PASSWORDS = {
    "password", "password1", "password123", "passw0rd", "qwerty123", "letmein123", "welcome123",
    "admin123", "admin12345", "iloveyou123", "12345678", "123456789", "1234567890", "qwertyuiop",
    "abc12345", "changeme123", "modulab123", "p@ssw0rd", "p@ssword1", "password1!",
}


def password_problems(password: str, email: str = "", full_name: str = "") -> list[str]:
    problems: list[str] = []
    if len(password) < 10:
        problems.append("Use at least 10 characters.")
    if len(password) > 128:
        problems.append("Use at most 128 characters.")
    if not re.search(r"[a-z]", password):
        problems.append("Include a lowercase letter.")
    if not re.search(r"[A-Z]", password):
        problems.append("Include an uppercase letter.")
    if not re.search(r"\d", password):
        problems.append("Include a digit.")
    lowered = password.lower()
    if lowered in COMMON_PASSWORDS:
        problems.append("This password is too common.")
    local = email.split("@")[0].lower() if email else ""
    if local and len(local) >= 4 and local in lowered:
        problems.append("Do not include your email name in the password.")
    return problems


def create_access_token(user_id: int, role: str) -> tuple[str, int]:
    cfg = settings()
    now = datetime.now(timezone.utc)
    ttl = timedelta(minutes=cfg.access_ttl_minutes)
    payload = {"iss": cfg.jwt_issuer, "aud": cfg.jwt_audience, "sub": str(user_id),
               "role": role,  # informational only: authorization always re-reads the database
               "type": "access", "jti": uuid.uuid4().hex, "iat": now, "nbf": now, "exp": now + ttl}
    return jwt.encode(payload, cfg.jwt_secret, algorithm=cfg.jwt_algorithm), int(ttl.total_seconds())


class TokenError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code, self.message = code, message


def decode_access_token(token: str) -> dict:
    cfg = settings()
    try:
        claims = jwt.decode(token, cfg.jwt_secret, algorithms=[cfg.jwt_algorithm],  # pinned: rejects "none"
                            audience=cfg.jwt_audience, issuer=cfg.jwt_issuer,
                            options={"require": ["exp", "iat", "sub", "aud", "iss"]})
    except jwt.ExpiredSignatureError:
        raise TokenError("token_expired", "Your session has expired.")
    except jwt.PyJWTError:
        raise TokenError("token_invalid", "Invalid authentication token.")
    if claims.get("type") != "access":
        raise TokenError("token_invalid", "Invalid authentication token.")
    return claims


def new_opaque_token() -> str:
    return secrets.token_urlsafe(48)


def hash_token(token: str) -> str:
    """Only the SHA-256 of refresh/reset tokens is stored, so a database leak yields no usable tokens."""
    return hashlib.sha256(token.encode()).hexdigest()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def in_future_iso(**delta) -> str:
    return (datetime.now(timezone.utc) + timedelta(**delta)).isoformat(timespec="seconds")
