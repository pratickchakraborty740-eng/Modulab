"""Request and response models. Validation happens here, not in the route bodies."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Scheme = Literal["BPSK", "QPSK", "16-QAM", "64-QAM"]
Channel = Literal["AWGN", "RAYLEIGH", "RICIAN", "MULTIPATH"]
BerSource = Literal["SIMULATED", "THEORETICAL"]


class SimulateRequest(BaseModel):
    scheme: Scheme = "QPSK"
    snr_db: float = Field(12.0, ge=-10.0, le=60.0)
    bit_count: int = Field(2000, ge=8, le=1_000_000)
    channel: Channel = "AWGN"
    bits: str | None = Field(None, description="Optional explicit binary string, e.g. '10110010'.")
    seed: int | None = None
    trace_limit: int = Field(32, ge=0, le=256)


class SymbolTrace(BaseModel):
    index: int
    bits: list[int]
    tx_i: float
    tx_q: float
    rx_i: float
    rx_q: float
    decoded_bits: list[int]
    has_error: bool


class SimulateResponse(BaseModel):
    scheme: str
    snr_db: float
    channel: str
    total_bits: int
    symbol_count: int
    error_bits: int
    ber: float
    censored: bool
    noise_variance: float
    bits_per_symbol: int
    dropped_bits: int
    source: Literal["SIMULATED"] = "SIMULATED"
    traces: list[SymbolTrace]
    tx_preview: list[int]
    rx_preview: list[int]


class BerSweepRequest(BaseModel):
    schemes: list[Scheme] = ["BPSK", "QPSK", "16-QAM", "64-QAM"]
    snr_min: float = Field(0.0, ge=-10.0, le=60.0)
    snr_max: float = Field(30.0, ge=-10.0, le=60.0)
    step: float = Field(1.0, gt=0.0, le=10.0)
    bits_per_point: int = Field(20000, ge=100, le=2_000_000)
    channel: Channel = "AWGN"
    mode: BerSource = "SIMULATED"


class AdaptiveRequest(BaseModel):
    snr_db: float = Field(..., ge=-10.0, le=60.0)
    target_ber: float = Field(1e-3, gt=0.0, lt=1.0)
    candidate_modulations: list[Scheme] | None = None
    ber_source: BerSource = "THEORETICAL"
    bits_per_candidate: int = Field(20000, ge=100, le=1_000_000)
    channel: Channel = "AWGN"


class TimelineRequest(BaseModel):
    snr_sequence: list[float] = [25, 20, 15, 10, 5]
    target_ber: float = Field(1e-3, gt=0.0, lt=1.0)
    ber_source: BerSource = "THEORETICAL"


class DatasetRequest(BaseModel):
    samples: int = Field(400, ge=10, le=20000)
    snr_min: float = 0.0
    snr_max: float = 30.0
    target_ber: float = Field(1e-3, gt=0.0, lt=1.0)
    mode: BerSource = "THEORETICAL"
    bits_per_row: int = Field(4000, ge=100, le=200000)
    seed: int | None = None


class TrainRequest(BaseModel):
    algorithm: Literal["decision_tree", "random_forest"] = "decision_tree"
    samples: int = Field(400, ge=50, le=20000)
    snr_min: float = 0.0
    snr_max: float = 30.0
    target_ber: float = Field(1e-3, gt=0.0, lt=1.0)
    mode: BerSource = "THEORETICAL"
    max_depth: int = Field(6, ge=1, le=30)
    n_estimators: int = Field(50, ge=1, le=500)
    seed: int = 42


class PredictRequest(BaseModel):
    model_id: str
    snr: float
    noise: Literal["LOW", "MEDIUM", "HIGH"] = "LOW"
    target_ber: float = Field(1e-3, gt=0.0, lt=1.0)
    ber_bpsk: float | None = None
    ber_qpsk: float | None = None
    ber_16qam: float | None = None
    ber_64qam: float | None = None


class HistoryCreate(BaseModel):
    experiment_id: str | None = Field(None, pattern=r"^exp[1-8]$")
    source: str = Field("Modulation Lab", max_length=60)
    modulation: Scheme
    snr_db: float
    channel: Channel = "AWGN"
    ber: float
    bit_count: int
    error_count: int
    target_ber: float
    recommendation: Scheme
    target_met: bool


class QuizResultCreate(BaseModel):
    experiment_id: str
    experiment_title: str
    score: int = Field(..., ge=0)
    total: int = Field(..., gt=0)
