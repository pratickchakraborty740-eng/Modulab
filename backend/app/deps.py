"""FastAPI dependencies: authentication and role enforcement. Authorization happens HERE, server-side."""
from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .db import users as users_repo
from .security import TokenError, decode_access_token

_bearer = HTTPBearer(auto_error=False)


def _unauthorized(code: str, message: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail={"code": code, "message": message},
                         headers={"WWW-Authenticate": "Bearer"})


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    if creds is None or creds.scheme.lower() != "bearer":
        raise _unauthorized("not_authenticated", "Authentication required.")
    try:
        claims = decode_access_token(creds.credentials)
        user_id = int(claims["sub"])
    except TokenError as exc:
        raise _unauthorized(exc.code, exc.message)
    except (ValueError, KeyError):
        raise _unauthorized("token_invalid", "Invalid authentication token.")
    # The database is authoritative: role changes and deactivation apply immediately,
    # whatever the (still-valid) token claims.
    user = users_repo.get_by_id(user_id)
    if user is None or not user["is_active"]:
        raise _unauthorized("account_unavailable", "This account is unavailable.")
    return user


def require_roles(*roles: str):
    def dependency(user: dict = Depends(current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN,
                                detail={"code": "forbidden", "message": "You do not have permission to do this."})
        return user
    return dependency


require_admin = require_roles("admin")
require_instructor = require_roles("instructor", "admin")
require_student = require_roles("student")
