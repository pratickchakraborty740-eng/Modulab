"""Per-user simulation history, quiz results and experiment progress. Every query is scoped by user_id."""
from __future__ import annotations

import uuid

from ..security import now_iso
from .database import get_connection

MAX_HISTORY_PER_USER = 500
EXPERIMENT_IDS = tuple(f"exp{i}" for i in range(1, 9))


def _touch_progress(conn, user_id: int, experiment_id: str) -> None:
    conn.execute("INSERT INTO experiment_progress(user_id, experiment_id, simulation_runs, updated_at) VALUES (?,?,0,?) "
                 "ON CONFLICT(user_id, experiment_id) DO NOTHING", (user_id, experiment_id, now_iso()))


def add_history(user_id: int, record: dict) -> dict:
    row_id, created = uuid.uuid4().hex[:12], now_iso()
    exp = record.get("experiment_id")
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO simulation_history (id, user_id, created_at, source, modulation, snr_db, channel, ber,
               bit_count, error_count, target_ber, recommendation, target_met, experiment_id)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (row_id, user_id, created, record["source"], record["modulation"], record["snr_db"], record["channel"],
             record["ber"], record["bit_count"], record["error_count"], record["target_ber"],
             record["recommendation"], int(record["target_met"]), exp))
        conn.execute("DELETE FROM simulation_history WHERE user_id=? AND id NOT IN "
                     "(SELECT id FROM simulation_history WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT ?)",
                     (user_id, user_id, MAX_HISTORY_PER_USER))
        if exp:
            _touch_progress(conn, user_id, exp)
            conn.execute("UPDATE experiment_progress SET simulation_runs = simulation_runs + 1, updated_at=? "
                         "WHERE user_id=? AND experiment_id=?", (created, user_id, exp))
    return {**record, "id": row_id, "created_at": created}


def list_history(user_id: int, limit: int = 200) -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM simulation_history WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT ?",
                            (user_id, limit)).fetchall()
    return [{**{k: r[k] for k in r.keys() if k != "user_id"}, "target_met": bool(r["target_met"])} for r in rows]


def delete_history(user_id: int, row_id: str) -> bool:
    with get_connection() as conn:
        return conn.execute("DELETE FROM simulation_history WHERE id=? AND user_id=?", (row_id, user_id)).rowcount > 0


def clear_history(user_id: int) -> int:
    with get_connection() as conn:
        return conn.execute("DELETE FROM simulation_history WHERE user_id=?", (user_id,)).rowcount


def add_quiz_result(user_id: int, record: dict) -> dict:
    row_id, created = uuid.uuid4().hex[:12], now_iso()
    exp = record["experiment_id"]
    with get_connection() as conn:
        conn.execute("INSERT INTO quiz_results(id, user_id, created_at, experiment_id, experiment_title, score, total) "
                     "VALUES (?,?,?,?,?,?,?)",
                     (row_id, user_id, created, exp, record["experiment_title"], record["score"], record["total"]))
        _touch_progress(conn, user_id, exp)
        cur = conn.execute("SELECT quiz_best, quiz_total FROM experiment_progress WHERE user_id=? AND experiment_id=?",
                           (user_id, exp)).fetchone()
        best_pct = (cur["quiz_best"] / cur["quiz_total"]) if cur["quiz_best"] is not None and cur["quiz_total"] else -1
        if record["score"] / record["total"] > best_pct:
            conn.execute("UPDATE experiment_progress SET quiz_best=?, quiz_total=?, updated_at=? "
                         "WHERE user_id=? AND experiment_id=?", (record["score"], record["total"], created, user_id, exp))
    return {**record, "id": row_id, "created_at": created}


def list_quiz_results(user_id: int, limit: int = 200) -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT id, created_at, experiment_id, experiment_title, score, total FROM quiz_results "
                            "WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT ?", (user_id, limit)).fetchall()
    return [dict(r) for r in rows]


def list_progress(user_id: int) -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT experiment_id, simulation_runs, quiz_best, quiz_total, updated_at "
                            "FROM experiment_progress WHERE user_id=?", (user_id,)).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        ran, quizzed = d["simulation_runs"] > 0, d["quiz_best"] is not None
        d["status"] = "completed" if ran and quizzed else "in_progress" if ran or quizzed else "not_started"
        out.append(d)
    return out
