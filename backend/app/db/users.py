"""User, session, audit and aggregate-statistics data access."""
from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone

from ..security import hash_token, now_iso
from .database import get_connection

ROLES = ("student", "instructor", "admin")


def _user(row: sqlite3.Row | None) -> dict | None:
    if row is None:
        return None
    d = dict(row)
    d["is_active"] = bool(d["is_active"])
    return d


def public_user(u: dict) -> dict:
    """The only user shape ever sent to clients: never includes password_hash."""
    return {k: u[k] for k in ("id", "email", "full_name", "role", "is_active", "created_at", "last_login_at")}


def create_user(email: str, full_name: str, password_hash: str, role: str = "student") -> dict:
    if role not in ROLES:
        raise ValueError("invalid role")
    now = now_iso()
    with get_connection() as conn:
        cur = conn.execute("INSERT INTO users(email, full_name, password_hash, role, is_active, created_at, updated_at) "
                           "VALUES (?,?,?,?,1,?,?)", (email.lower(), full_name, password_hash, role, now, now))
        row = conn.execute("SELECT * FROM users WHERE id=?", (cur.lastrowid,)).fetchone()
    return _user(row)


def get_by_email(email: str) -> dict | None:
    with get_connection() as conn:
        return _user(conn.execute("SELECT * FROM users WHERE email=? COLLATE NOCASE", (email,)).fetchone())


def get_by_id(user_id: int) -> dict | None:
    with get_connection() as conn:
        return _user(conn.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone())


def _exec(sql: str, params: tuple) -> None:
    with get_connection() as conn:
        conn.execute(sql, params)


def touch_login(user_id: int) -> None:
    _exec("UPDATE users SET last_login_at=? WHERE id=?", (now_iso(), user_id))


def update_name(user_id: int, full_name: str) -> None:
    _exec("UPDATE users SET full_name=?, updated_at=? WHERE id=?", (full_name, now_iso(), user_id))


def update_password(user_id: int, password_hash: str) -> None:
    _exec("UPDATE users SET password_hash=?, updated_at=? WHERE id=?", (password_hash, now_iso(), user_id))


def set_role(user_id: int, role: str) -> None:
    _exec("UPDATE users SET role=?, updated_at=? WHERE id=?", (role, now_iso(), user_id))


def set_active(user_id: int, active: bool) -> None:
    _exec("UPDATE users SET is_active=?, updated_at=? WHERE id=?", (int(active), now_iso(), user_id))


def list_users(search: str = "", role: str | None = None, active: bool | None = None,
               page: int = 1, page_size: int = 10) -> tuple[list[dict], int]:
    where, params = [], []
    if search:
        where.append("(email LIKE ? ESCAPE '\\' OR full_name LIKE ? ESCAPE '\\')")
        like = "%" + search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        params += [like, like]
    if role:
        where.append("role=?"); params.append(role)
    if active is not None:
        where.append("is_active=?"); params.append(int(active))
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    with get_connection() as conn:
        total = conn.execute(f"SELECT COUNT(*) FROM users {clause}", params).fetchone()[0]
        rows = conn.execute(f"SELECT * FROM users {clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
                            params + [page_size, (page - 1) * page_size]).fetchall()
    return [public_user(_user(r)) for r in rows], total


# ---- refresh tokens (rotation + reuse detection) ----
def store_refresh_token(user_id: int, family_id: str, token: str, expires_at: str) -> None:
    _exec("INSERT INTO refresh_tokens(user_id, family_id, token_hash, created_at, expires_at) VALUES (?,?,?,?,?)",
          (user_id, family_id, hash_token(token), now_iso(), expires_at))


def get_refresh_token(token: str) -> dict | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM refresh_tokens WHERE token_hash=?", (hash_token(token),)).fetchone()
    return dict(row) if row else None


def revoke_refresh_token(token_id: int) -> None:
    _exec("UPDATE refresh_tokens SET revoked_at=? WHERE id=? AND revoked_at IS NULL", (now_iso(), token_id))


def revoke_family(family_id: str) -> None:
    _exec("UPDATE refresh_tokens SET revoked_at=? WHERE family_id=? AND revoked_at IS NULL", (now_iso(), family_id))


def revoke_all_for_user(user_id: int) -> None:
    _exec("UPDATE refresh_tokens SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL", (now_iso(), user_id))


# ---- password reset ----
def store_reset_token(user_id: int, token: str, expires_at: str) -> None:
    with get_connection() as conn:
        conn.execute("UPDATE password_reset_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL", (now_iso(), user_id))
        conn.execute("INSERT INTO password_reset_tokens(user_id, token_hash, created_at, expires_at) VALUES (?,?,?,?)",
                     (user_id, hash_token(token), now_iso(), expires_at))


def peek_reset_token(token: str) -> int | None:
    """Validity check WITHOUT consuming, so a rejected weak password does not burn the link."""
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM password_reset_tokens WHERE token_hash=?", (hash_token(token),)).fetchone()
    if not row or row["used_at"] or row["expires_at"] < now_iso():
        return None
    return row["user_id"]


def consume_reset_token(token: str) -> int | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM password_reset_tokens WHERE token_hash=?", (hash_token(token),)).fetchone()
        if not row or row["used_at"] or row["expires_at"] < now_iso():
            return None
        cur = conn.execute("UPDATE password_reset_tokens SET used_at=? WHERE id=? AND used_at IS NULL", (now_iso(), row["id"]))
        return row["user_id"] if cur.rowcount == 1 else None


# ---- audit ----
def audit(action: str, actor: dict | None = None, target: dict | None = None, detail: str | None = None) -> None:
    _exec("INSERT INTO audit_log(created_at, actor_id, actor_email, action, target_user_id, target_email, detail) "
          "VALUES (?,?,?,?,?,?,?)",
          (now_iso(), actor["id"] if actor else None, actor["email"] if actor else None, action,
           target["id"] if target else None, target["email"] if target else None, detail))


def list_audit(limit: int = 25) -> list[dict]:
    with get_connection() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", (limit,)).fetchall()]


# ---- statistics (aggregates only) ----
def _days_ago(n: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=n)).isoformat(timespec="seconds")


def admin_stats() -> dict:
    with get_connection() as conn:
        by_role = {r["role"]: r["n"] for r in conn.execute("SELECT role, COUNT(*) n FROM users GROUP BY role")}
        active = conn.execute("SELECT COUNT(*) FROM users WHERE is_active=1").fetchone()[0]
        total = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        recent = [public_user(_user(r)) for r in conn.execute("SELECT * FROM users ORDER BY created_at DESC, id DESC LIMIT 5")]
        sims = conn.execute("SELECT COUNT(*) FROM simulation_history WHERE user_id IS NOT NULL").fetchone()[0]
        quizzes = conn.execute("SELECT COUNT(*) FROM quiz_results WHERE user_id IS NOT NULL").fetchone()[0]
        sims7 = conn.execute("SELECT COUNT(*) FROM simulation_history WHERE user_id IS NOT NULL AND created_at >= ?", (_days_ago(7),)).fetchone()[0]
        sessions = conn.execute("SELECT COUNT(DISTINCT user_id) FROM refresh_tokens WHERE revoked_at IS NULL AND expires_at > ?", (now_iso(),)).fetchone()[0]
    return {"total_users": total, "active_users": active, "inactive_users": total - active,
            "users_by_role": {r: by_role.get(r, 0) for r in ROLES}, "recent_registrations": recent,
            "usage": {"simulations_total": sims, "simulations_last_7_days": sims7,
                      "quiz_attempts_total": quizzes, "users_with_active_session": sessions}}


def instructor_stats() -> dict:
    """Cohort-level aggregates only: no per-student identities or records."""
    with get_connection() as conn:
        students = conn.execute("SELECT COUNT(*) FROM users WHERE role='student'").fetchone()[0]
        active_students = conn.execute("SELECT COUNT(*) FROM users WHERE role='student' AND is_active=1").fetchone()[0]
        per_exp = [dict(r) for r in conn.execute(
            """SELECT p.experiment_id,
                      SUM(CASE WHEN p.simulation_runs > 0 THEN 1 ELSE 0 END) AS students_ran,
                      SUM(CASE WHEN p.simulation_runs > 0 AND p.quiz_best IS NOT NULL THEN 1 ELSE 0 END) AS students_completed,
                      SUM(p.simulation_runs) AS total_runs
               FROM experiment_progress p JOIN users u ON u.id = p.user_id AND u.role='student'
               GROUP BY p.experiment_id""")]
        quiz = {r["experiment_id"]: dict(r) for r in conn.execute(
            """SELECT q.experiment_id, COUNT(*) AS attempts, AVG(100.0 * q.score / q.total) AS avg_score_pct
               FROM quiz_results q JOIN users u ON u.id = q.user_id AND u.role='student' GROUP BY q.experiment_id""")}
        sims7 = conn.execute("SELECT COUNT(*) FROM simulation_history h JOIN users u ON u.id=h.user_id "
                             "WHERE u.role='student' AND h.created_at >= ?", (_days_ago(7),)).fetchone()[0]
        quiz7 = conn.execute("SELECT COUNT(*) FROM quiz_results q JOIN users u ON u.id=q.user_id "
                             "WHERE u.role='student' AND q.created_at >= ?", (_days_ago(7),)).fetchone()[0]
    experiments = []
    for e in per_exp:
        q = quiz.get(e["experiment_id"], {})
        experiments.append({**e, "quiz_attempts": q.get("attempts", 0),
                            "avg_score_pct": round(q["avg_score_pct"], 1) if q.get("avg_score_pct") is not None else None})
    experiments.sort(key=lambda e: e["total_runs"] or 0, reverse=True)
    return {"student_count": students, "active_student_count": active_students, "experiments": experiments,
            "recent_activity": {"simulations_last_7_days": sims7, "quiz_attempts_last_7_days": quiz7}}
