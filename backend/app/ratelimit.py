"""Small in-memory sliding-window limiter for login/reset abuse (per process; see README limitations)."""
from __future__ import annotations

import threading
import time

from .config import settings

_lock = threading.Lock()
_failures: dict[str, list[float]] = {}


def _prune(key: str, now: float, window: int) -> list[float]:
    recent = [t for t in _failures.get(key, []) if now - t < window]
    _failures[key] = recent
    return recent


def retry_after(key: str) -> int:
    cfg = settings()
    now = time.time()
    with _lock:
        recent = _prune(key, now, cfg.login_window_seconds)
        if len(recent) < cfg.login_max_attempts:
            return 0
        return max(1, int(cfg.login_window_seconds - (now - recent[0])))


def record_failure(key: str) -> None:
    with _lock:
        _failures.setdefault(key, []).append(time.time())


def clear(key: str) -> None:
    with _lock:
        _failures.pop(key, None)


def reset_all() -> None:
    with _lock:
        _failures.clear()
