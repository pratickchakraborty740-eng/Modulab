"""Role dashboards and per-user progress."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from ..db import repository, users as users_repo
from ..deps import current_user, require_instructor, require_student

router = APIRouter(tags=["dashboards"])


@router.get("/api/student/dashboard")
def student_dashboard(user: dict = Depends(require_student)) -> dict:
    history = repository.list_history(user["id"], 200)
    progress = repository.list_progress(user["id"])
    quizzes = repository.list_quiz_results(user["id"], 200)
    return {"counts": {"simulations": len(history), "quiz_attempts": len(quizzes),
                       "experiments_completed": sum(1 for p in progress if p["status"] == "completed")},
            "last_simulation": history[0] if history else None, "recent_simulations": history[:5],
            "progress": progress, "recent_quizzes": quizzes[:5]}


@router.get("/api/instructor/dashboard")
def instructor_dashboard(user: dict = Depends(require_instructor)) -> dict:
    return users_repo.instructor_stats()


@router.get("/api/progress")
def my_progress(user: dict = Depends(current_user)) -> dict:
    return {"progress": repository.list_progress(user["id"])}
