"""Administrator-only endpoints. The whole router depends on require_admin."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..auth_schemas import RoleUpdate, StatusUpdate
from ..db import users as repo
from ..deps import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


def _target(user_id: int) -> dict:
    user = repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"code": "not_found", "message": "User not found."})
    return user


def _bad(message: str) -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, detail={"code": "not_allowed", "message": message})


@router.get("/dashboard")
def dashboard() -> dict:
    return {**repo.admin_stats(), "audit": repo.list_audit(10)}


@router.get("/users")
def list_users(search: str = Query("", max_length=100), role: str | None = Query(None, pattern="^(student|instructor|admin)$"),
               is_active: bool | None = None, page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=100)) -> dict:
    users, total = repo.list_users(search.strip(), role, is_active, page, page_size)
    return {"users": users, "total": total, "page": page, "page_size": page_size, "pages": max(1, -(-total // page_size))}


@router.patch("/users/{user_id}/role")
def change_role(user_id: int, req: RoleUpdate, admin: dict = Depends(require_admin)) -> dict:
    target = _target(user_id)
    if target["id"] == admin["id"]:
        raise _bad("You cannot change your own role.")  # also guarantees the last administrator cannot be removed
    if target["role"] == req.role:
        return {"user": repo.public_user(target)}
    repo.set_role(user_id, req.role)
    repo.audit("role_changed", actor=admin, target=target, detail=f"{target['role']} -> {req.role}")
    return {"user": repo.public_user(repo.get_by_id(user_id))}


@router.patch("/users/{user_id}/status")
def change_status(user_id: int, req: StatusUpdate, admin: dict = Depends(require_admin)) -> dict:
    target = _target(user_id)
    if target["id"] == admin["id"]:
        raise _bad("You cannot deactivate your own account.")
    repo.set_active(user_id, req.is_active)
    if not req.is_active:
        repo.revoke_all_for_user(user_id)
    repo.audit("user_activated" if req.is_active else "user_deactivated", actor=admin, target=target)
    return {"user": repo.public_user(repo.get_by_id(user_id))}


@router.get("/audit")
def audit(limit: int = Query(50, ge=1, le=200)) -> dict:
    return {"entries": repo.list_audit(limit)}
