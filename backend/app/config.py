"""
Runtime configuration from environment variables. Nothing secret is hardcoded.
If MODULAB_JWT_SECRET is unset in development a random per-process secret is generated (tokens stop
working after a restart). With MODULAB_ENV=production a missing or short secret is a startup error.
"""
from __future__ import annotations

import logging
import os
import secrets
from dataclasses import dataclass

log = logging.getLogger("modulab.config")
_ephemeral_secret: str | None = None


def _bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    return default if raw is None else raw.strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    env: str
    jwt_secret: str
    jwt_algorithm: str
    jwt_issuer: str
    jwt_audience: str
    access_ttl_minutes: int
    refresh_ttl_days: int
    reset_ttl_minutes: int
    cookie_secure: bool
    cookie_samesite: str
    cors_origins: list[str]
    frontend_url: str
    dev_print_reset_links: bool
    login_max_attempts: int
    login_window_seconds: int

    @property
    def is_production(self) -> bool:
        return self.env == "production"


def load_settings() -> Settings:
    global _ephemeral_secret
    env = os.environ.get("MODULAB_ENV", "development").lower()
    secret = os.environ.get("MODULAB_JWT_SECRET", "")
    if not secret:
        if env == "production":
            raise RuntimeError("MODULAB_JWT_SECRET must be set when MODULAB_ENV=production.")
        if _ephemeral_secret is None:
            _ephemeral_secret = secrets.token_urlsafe(48)
            log.warning("MODULAB_JWT_SECRET is not set; using a random per-process secret. "
                        "Sessions will not survive a restart. Set it in backend/.env.")
        secret = _ephemeral_secret
    elif env == "production" and len(secret) < 32:
        raise RuntimeError("MODULAB_JWT_SECRET must be at least 32 characters in production.")
    return Settings(
        env=env, jwt_secret=secret, jwt_algorithm="HS256", jwt_issuer="modulab-api", jwt_audience="modulab-web",
        access_ttl_minutes=int(os.environ.get("MODULAB_ACCESS_TTL_MINUTES", "15")),
        refresh_ttl_days=int(os.environ.get("MODULAB_REFRESH_TTL_DAYS", "7")),
        reset_ttl_minutes=int(os.environ.get("MODULAB_RESET_TTL_MINUTES", "30")),
        cookie_secure=_bool("MODULAB_COOKIE_SECURE", env == "production"),
        cookie_samesite=os.environ.get("MODULAB_COOKIE_SAMESITE", "lax").lower(),
        cors_origins=[o.strip() for o in os.environ.get(
            "MODULAB_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:4173,http://127.0.0.1:4173").split(",") if o.strip()],
        frontend_url=os.environ.get("MODULAB_FRONTEND_URL", "http://localhost:5173").rstrip("/"),
        dev_print_reset_links=_bool("MODULAB_DEV_PRINT_RESET_LINKS", env != "production"),
        login_max_attempts=int(os.environ.get("MODULAB_LOGIN_MAX_ATTEMPTS", "5")),
        login_window_seconds=int(os.environ.get("MODULAB_LOGIN_WINDOW_SECONDS", "900")),
    )


_cached: Settings | None = None


def settings() -> Settings:
    global _cached
    if _cached is None:
        _cached = load_settings()
    return _cached


def reset_settings_cache() -> None:
    global _cached
    _cached = None
