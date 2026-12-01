"""
ModuLab API — FastAPI backend for the Digital Communication virtual laboratory.

Every endpoint returns values produced by running real code: simulations count
actual bit errors, ML endpoints use fitted scikit-learn estimators, and history
is stored in SQLite. Unimplemented channel models return 501 rather than a
plausible-looking fake result.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

import logging
import os

import numpy as np
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import schemas
from .config import settings
from .deps import current_user
from .routers import admin as admin_router, auth as auth_router, dashboards as dashboards_router
from .core import dataset as dataset_mod
from .core.adaptive import build_timeline, select_adaptive_modulation
from .core.channel import CHANNELS, apply_channel, noise_variance
from .core.metrics import measure_ber, sweep_ber, theoretical_ber
from .core.modulation import (ACTIVE_SCHEMES, BITS_PER_SYMBOL, constellation,
                              demodulate, modulate, random_bits)
from .db import repository, users as users_repo
from .db.database import init_db
from .ml import service as ml_service
from .security import hash_password, password_problems


def _bootstrap_admin_from_env() -> None:
    """Create or promote an admin account at startup when configured via env vars."""
    email = os.environ.get("MODULAB_ADMIN_EMAIL", "").strip()
    password = os.environ.get("MODULAB_ADMIN_PASSWORD", "")
    name = os.environ.get("MODULAB_ADMIN_NAME", "Administrator").strip() or "Administrator"
    if not email or not password:
        return
    problems = password_problems(password, email, name)
    if problems:
        logging.getLogger("modulab").warning("Skipping MODULAB_ADMIN_* bootstrap: %s", " ".join(problems))
        return
    existing = users_repo.get_by_email(email)
    if existing is None:
        user = users_repo.create_user(email, name, hash_password(password), role="admin")
        users_repo.audit("admin_bootstrapped_from_env", target=user, detail="created from environment")
    elif existing["role"] != "admin":
        users_repo.set_role(existing["id"], "admin")
        users_repo.audit("role_changed_via_env", target=existing, detail=f"{existing['role']} -> admin")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings()  # fail fast on bad production configuration
    init_db()
    _bootstrap_admin_from_env()
    yield


app = FastAPI(title="ModuLab API", version="3.0.0", lifespan=lifespan,
              description="ModuLab backend: JWT authentication, role-based access, simulation, ML and persistence.")

init_db()  # schema exists even when mounted without startup events (test clients)

app.add_middleware(CORSMiddleware, allow_origins=settings().cors_origins, allow_credentials=True,
                   allow_methods=["GET", "POST", "PATCH", "DELETE"],
                   allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith(("/api/auth", "/api/admin")):
        response.headers["Cache-Control"] = "no-store"
    return response


def _clean(msg: str) -> str:
    return msg[len("Value error, "):] if msg.startswith("Value error, ") else msg


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    """Field messages only. FastAPI's default echoes the offending input, which for a rejected
    password would send the password back in the response body."""
    fields: dict[str, str] = {}
    for err in exc.errors():
        loc = [str(p) for p in err.get("loc", []) if p not in ("body", "query", "path")]
        fields.setdefault(".".join(loc) or "_", _clean(err.get("msg", "Invalid value.")))
    first = next(iter(fields.values()), "Invalid request.")
    return JSONResponse(status_code=422, content={"detail": {"code": "validation_error", "message": first, "fields": fields}})


@app.exception_handler(Exception)
async def unhandled(_: Request, exc: Exception):
    logging.getLogger("modulab").exception("Unhandled error")  # details stay in the server log
    return JSONResponse(status_code=500, content={"detail": {"code": "server_error", "message": "Something went wrong on the server."}})


app.include_router(auth_router.router)
app.include_router(admin_router.router)
app.include_router(dashboards_router.router)

# Every route registered on this router requires a signed-in user.
protected = APIRouter(dependencies=[Depends(current_user)])


@app.get("/api/health", tags=["meta"])
def health() -> dict:
    return {
        "status": "ok",
        "service": "ModuLab API",
        "version": "3.0.0",
        "storage": "SQLite",
        "ml_backend": "scikit-learn",
    }


@app.get("/api/capabilities", tags=["meta"])
def capabilities() -> dict:
    """Declares what is actually implemented, so the client never assumes."""
    return {
        "modulation_schemes": [
            {"id": s, "bits_per_symbol": BITS_PER_SYMBOL[s], "order": 1 << BITS_PER_SYMBOL[s],
             "implemented": True, "family": "PASSBAND"}
            for s in ACTIVE_SCHEMES
        ],
        "reserved_schemes": [
            {"id": "8-PSK", "family": "PASSBAND", "implemented": False},
            {"id": "256-QAM", "family": "PASSBAND", "implemented": False},
            {"id": "ASK", "family": "PASSBAND", "implemented": False},
            {"id": "FSK", "family": "PASSBAND", "implemented": False},
            {"id": "PCM", "family": "PULSE_ENCODING", "implemented": False},
            {"id": "DPCM", "family": "PULSE_ENCODING", "implemented": False},
            {"id": "DM", "family": "PULSE_ENCODING", "implemented": False},
            {"id": "ADM", "family": "PULSE_ENCODING", "implemented": False},
        ],
        "channels": [{"id": k, **v} for k, v in CHANNELS.items()],
        "ml_algorithms": ["decision_tree", "random_forest"],
    }


@protected.get("/api/constellation/{scheme}", tags=["simulation"])
def get_constellation(scheme: str) -> dict:
    if scheme not in BITS_PER_SYMBOL:
        raise HTTPException(404, f"Unknown modulation scheme: {scheme}")
    points = constellation(scheme)
    return {
        "scheme": scheme,
        "bits_per_symbol": BITS_PER_SYMBOL[scheme],
        "points": [{"symbol": i, "i": float(p.real), "q": float(p.imag)} for i, p in enumerate(points)],
    }


# ----------------------------------------------------------------------------
# Simulation
# ----------------------------------------------------------------------------

@protected.post("/api/simulate", response_model=schemas.SimulateResponse, tags=["simulation"])
def simulate(req: schemas.SimulateRequest) -> schemas.SimulateResponse:
    k = BITS_PER_SYMBOL[req.scheme]

    if req.bits:
        cleaned = req.bits.strip().replace(" ", "")
        if not cleaned or any(c not in "01" for c in cleaned):
            raise HTTPException(422, "bits must contain only the characters 0 and 1.")
        if len(cleaned) < k:
            raise HTTPException(422, f"{req.scheme} needs at least {k} bits to form one symbol.")
        source_bits = np.array([int(c) for c in cleaned], dtype=np.uint8)
    else:
        source_bits = random_bits(req.bit_count, req.seed)

    usable = (len(source_bits) // k) * k
    tx_bits = source_bits[:usable]

    try:
        tx_symbols = modulate(tx_bits, req.scheme)
        rx_symbols = apply_channel(tx_symbols, req.channel, req.snr_db, req.seed)
    except NotImplementedError as exc:
        raise HTTPException(501, str(exc))

    rx_bits = demodulate(rx_symbols, req.scheme)
    errors = int(np.count_nonzero(tx_bits != rx_bits))

    traces = []
    for s in range(min(req.trace_limit, len(tx_symbols))):
        sym_bits = tx_bits[s * k:(s + 1) * k]
        dec_bits = rx_bits[s * k:(s + 1) * k]
        traces.append(schemas.SymbolTrace(
            index=s,
            bits=[int(b) for b in sym_bits],
            tx_i=float(tx_symbols[s].real), tx_q=float(tx_symbols[s].imag),
            rx_i=float(rx_symbols[s].real), rx_q=float(rx_symbols[s].imag),
            decoded_bits=[int(b) for b in dec_bits],
            has_error=bool(np.any(sym_bits != dec_bits)),
        ))

    return schemas.SimulateResponse(
        scheme=req.scheme, snr_db=req.snr_db, channel=req.channel,
        total_bits=int(len(tx_bits)), symbol_count=int(len(tx_symbols)),
        error_bits=errors, ber=errors / len(tx_bits) if len(tx_bits) else 0.0,
        censored=errors == 0, noise_variance=noise_variance(req.snr_db),
        bits_per_symbol=k, dropped_bits=int(len(source_bits) - usable),
        traces=traces,
        tx_preview=[int(b) for b in tx_bits[:128]],
        rx_preview=[int(b) for b in rx_bits[:128]],
    )


@protected.post("/api/ber/sweep", tags=["simulation"])
def ber_sweep(req: schemas.BerSweepRequest) -> dict:
    if req.snr_max < req.snr_min:
        raise HTTPException(422, "snr_max must not be less than snr_min.")

    curves: dict[str, list[dict]] = {}
    for scheme in req.schemes:
        if req.mode == "SIMULATED":
            points = [p.dict() for p in sweep_ber(scheme, req.snr_min, req.snr_max,
                                                  req.step, req.bits_per_point, req.channel)]
        else:
            points = []
            snr = req.snr_min
            while snr <= req.snr_max + 1e-9:
                points.append({"snr": snr, "ber": theoretical_ber(scheme, snr, req.channel),
                               "bits": 0, "errors": 0, "censored": False})
                snr += req.step
        curves[scheme] = points

    return {"mode": req.mode, "channel": req.channel,
            "bits_per_point": req.bits_per_point if req.mode == "SIMULATED" else None,
            "curves": curves}


@protected.get("/api/ber/point", tags=["simulation"])
def ber_point(scheme: str, snr_db: float, bits: int = 20000, channel: str = "AWGN") -> dict:
    if scheme not in BITS_PER_SYMBOL:
        raise HTTPException(404, f"Unknown modulation scheme: {scheme}")
    return {
        "simulated": measure_ber(scheme, snr_db, bits, channel).dict(),
        "theoretical": theoretical_ber(scheme, snr_db, channel),
    }


# ----------------------------------------------------------------------------
# Adaptive modulation
# ----------------------------------------------------------------------------

@protected.post("/api/adaptive/select", tags=["adaptive"])
def adaptive_select(req: schemas.AdaptiveRequest) -> dict:
    decision = select_adaptive_modulation(
        snr_db=req.snr_db, target_ber=req.target_ber,
        candidate_modulations=req.candidate_modulations,
        ber_source=req.ber_source, bits_per_candidate=req.bits_per_candidate,
        channel=req.channel,
    )
    return decision.dict()


@protected.post("/api/adaptive/timeline", tags=["adaptive"])
def adaptive_timeline(req: schemas.TimelineRequest) -> dict:
    return {"rows": build_timeline(req.snr_sequence, req.target_ber, req.ber_source)}


# ----------------------------------------------------------------------------
# Dataset
# ----------------------------------------------------------------------------

@protected.post("/api/dataset/generate", tags=["dataset"])
def dataset_generate(req: schemas.DatasetRequest) -> dict:
    rows = dataset_mod.generate_dataset(
        req.samples, req.snr_min, req.snr_max, req.target_ber,
        mode=req.mode, bits_per_row=req.bits_per_row, seed=req.seed,
    )
    return {"mode": req.mode, "stats": dataset_mod.dataset_stats(rows), "rows": rows}


@protected.post("/api/dataset/csv", response_class=PlainTextResponse, tags=["dataset"])
def dataset_csv(req: schemas.DatasetRequest) -> str:
    rows = dataset_mod.generate_dataset(
        req.samples, req.snr_min, req.snr_max, req.target_ber,
        mode=req.mode, bits_per_row=req.bits_per_row, seed=req.seed,
    )
    return dataset_mod.dataset_to_csv(rows)


# ----------------------------------------------------------------------------
# Machine learning
# ----------------------------------------------------------------------------

@protected.post("/api/ml/train", tags=["ml"])
def ml_train(req: schemas.TrainRequest, user: dict = Depends(current_user)) -> dict:
    return ml_service.train_model(owner_id=user["id"], 
        algorithm=req.algorithm, samples=req.samples, snr_min=req.snr_min,
        snr_max=req.snr_max, target_ber=req.target_ber, mode=req.mode,
        max_depth=req.max_depth, n_estimators=req.n_estimators, seed=req.seed,
    )


@protected.get("/api/ml/models", tags=["ml"])
def ml_models(user: dict = Depends(current_user)) -> dict:
    return {"models": ml_service.STORE.list(user["id"])}


@protected.post("/api/ml/predict", tags=["ml"])
def ml_predict(req: schemas.PredictRequest, user: dict = Depends(current_user)) -> dict:
    # Fill any BER features the caller did not supply, using the theoretical model.
    row = {
        "snr": req.snr,
        "noise": req.noise,
        "target_ber": req.target_ber,
        "ber_bpsk": req.ber_bpsk if req.ber_bpsk is not None else theoretical_ber("BPSK", req.snr),
        "ber_qpsk": req.ber_qpsk if req.ber_qpsk is not None else theoretical_ber("QPSK", req.snr),
        "ber_16qam": req.ber_16qam if req.ber_16qam is not None else theoretical_ber("16-QAM", req.snr),
        "ber_64qam": req.ber_64qam if req.ber_64qam is not None else theoretical_ber("64-QAM", req.snr),
    }

    try:
        prediction = ml_service.predict(req.model_id, row, user["id"])
    except KeyError:
        raise HTTPException(404, f"No trained model with id '{req.model_id}'. Train one first.")

    # Include the rule-based answer so the two can be compared honestly.
    rule = select_adaptive_modulation(req.snr, req.target_ber, ber_source="THEORETICAL")
    prediction["rule_based_decision"] = rule.recommended
    prediction["agrees_with_rule"] = prediction["prediction"] == rule.recommended
    return prediction


# ----------------------------------------------------------------------------
# Persistence (per user)
# ----------------------------------------------------------------------------

@protected.get("/api/history", tags=["history"])
def history_list(limit: int = 200, user: dict = Depends(current_user)) -> dict:
    return {"storage": "SQLite", "records": repository.list_history(user["id"], min(max(limit, 1), 500))}


@protected.post("/api/history", tags=["history"], status_code=201)
def history_create(req: schemas.HistoryCreate, user: dict = Depends(current_user)) -> dict:
    return repository.add_history(user["id"], req.model_dump())


@protected.delete("/api/history/{record_id}", tags=["history"])
def history_delete(record_id: str, user: dict = Depends(current_user)) -> dict:
    if not repository.delete_history(user["id"], record_id):
        raise HTTPException(404, "Record not found.")  # same answer if it is absent or someone else's
    return {"deleted": record_id}


@protected.delete("/api/history", tags=["history"])
def history_clear(user: dict = Depends(current_user)) -> dict:
    return {"deleted": repository.clear_history(user["id"])}


@protected.get("/api/quiz/results", tags=["quiz"])
def quiz_list(limit: int = 200, user: dict = Depends(current_user)) -> dict:
    return {"results": repository.list_quiz_results(user["id"], min(max(limit, 1), 500))}


@protected.post("/api/quiz/results", tags=["quiz"], status_code=201)
def quiz_create(req: schemas.QuizResultCreate, user: dict = Depends(current_user)) -> dict:
    if req.score > req.total:
        raise HTTPException(422, "score cannot exceed total.")
    if req.experiment_id not in repository.EXPERIMENT_IDS:
        raise HTTPException(422, "Unknown experiment.")
    return repository.add_quiz_result(user["id"], req.model_dump())


app.include_router(protected)


# ----------------------------------------------------------------------------
# Unified production serving (serves built React SPA on the same origin)
# ----------------------------------------------------------------------------
_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (_FRONTEND_DIST / "index.html").is_file():
    _dist_root = _FRONTEND_DIST.resolve()
    if (_dist_root / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=str(_dist_root / "assets")), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(404, "Not found.")
        if full_path:
            candidate = (_dist_root / full_path).resolve()
            if candidate.is_file() and _dist_root in candidate.parents:
                return FileResponse(candidate)
        return FileResponse(_dist_root / "index.html")
