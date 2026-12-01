"""
SQLite access and versioned migrations, recorded in `schema_version`; an existing database from an
earlier ModuLab version is upgraded in place at startup.
PostgreSQL path: the SQL is plain apart from AUTOINCREMENT and COLLATE NOCASE (use SERIAL / CITEXT),
or adopt Alembic with the same schema.
"""
from __future__ import annotations

import os
import sqlite3
import threading
from contextlib import contextmanager

_lock = threading.Lock()


def db_path() -> str:
    return os.environ.get("MODULAB_DB", os.path.join(os.path.dirname(__file__), "modulab.sqlite3"))


MIGRATION_1 = """
CREATE TABLE IF NOT EXISTS simulation_history (
    id TEXT PRIMARY KEY, created_at TEXT NOT NULL, source TEXT NOT NULL,
    modulation TEXT NOT NULL, snr_db REAL NOT NULL, channel TEXT NOT NULL,
    ber REAL NOT NULL, bit_count INTEGER NOT NULL, error_count INTEGER NOT NULL,
    target_ber REAL NOT NULL, recommendation TEXT NOT NULL, target_met INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS quiz_results (
    id TEXT PRIMARY KEY, created_at TEXT NOT NULL, experiment_id TEXT NOT NULL,
    experiment_title TEXT NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL
);
"""

MIGRATION_2 = """
CREATE TABLE users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    full_name     TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','instructor','admin')),
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL,
    last_login_at TEXT
);
CREATE INDEX idx_users_role ON users(role);
CREATE TABLE refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_family ON refresh_tokens(family_id);
CREATE TABLE password_reset_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT
);
CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL,
    actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL, actor_email TEXT,
    action TEXT NOT NULL, target_user_id INTEGER, target_email TEXT, detail TEXT
);
CREATE INDEX idx_audit_created ON audit_log(created_at DESC);
CREATE TABLE experiment_progress (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    experiment_id TEXT NOT NULL, simulation_runs INTEGER NOT NULL DEFAULT 0,
    quiz_best INTEGER, quiz_total INTEGER, updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, experiment_id)
);
ALTER TABLE simulation_history ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE simulation_history ADD COLUMN experiment_id TEXT;
ALTER TABLE quiz_results ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX idx_history_user ON simulation_history(user_id, created_at DESC);
CREATE INDEX idx_quiz_user ON quiz_results(user_id, experiment_id);
"""

MIGRATIONS: list[tuple[int, str]] = [(1, MIGRATION_1), (2, MIGRATION_2)]


@contextmanager
def get_connection():
    conn = sqlite3.connect(db_path(), check_same_thread=False, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> int:
    """Applies pending migrations; returns the resulting schema version."""
    with _lock:
        conn = sqlite3.connect(db_path(), timeout=15)
        try:
            conn.execute("CREATE TABLE IF NOT EXISTS schema_version "
                         "(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)")
            current = conn.execute("SELECT MAX(version) FROM schema_version").fetchone()[0] or 0
            for version, script in MIGRATIONS:
                if version > current:
                    conn.executescript(script)
                    conn.execute("INSERT INTO schema_version(version) VALUES (?)", (version,))
                    conn.commit()
                    current = version
            return current
        finally:
            conn.close()
