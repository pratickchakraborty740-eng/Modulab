"""Labelled dataset generation from simulated or theoretical channel conditions."""
from __future__ import annotations

import io
import csv

import numpy as np

from .metrics import measure_ber, theoretical_ber
from .adaptive import select_adaptive_modulation
from .modulation import ACTIVE_SCHEMES

NOISE_LEVELS = ["LOW", "MEDIUM", "HIGH"]
# Noise level shifts the effective SNR seen by the receiver.
NOISE_OFFSET_DB = {"LOW": 2.0, "MEDIUM": 0.0, "HIGH": -3.0}

FEATURE_COLUMNS = ["SNR", "Noise_Level", "BER_BPSK", "BER_QPSK", "BER_16QAM", "BER_64QAM", "Target_BER"]
LABEL_COLUMN = "Best_Modulation"


def generate_dataset(samples: int, snr_min: float, snr_max: float, target_ber: float,
                     mode: str = "THEORETICAL", bits_per_row: int = 4000,
                     seed: int | None = None) -> list[dict]:
    rng = np.random.default_rng(seed)
    rows: list[dict] = []

    for i in range(samples):
        snr = float(rng.uniform(snr_min, snr_max))
        noise = NOISE_LEVELS[int(rng.integers(0, len(NOISE_LEVELS)))]
        eff_snr = snr + NOISE_OFFSET_DB[noise]

        if mode == "SIMULATED":
            bers = {s: measure_ber(s, eff_snr, bits_per_row, seed=100003 + i).ber for s in ACTIVE_SCHEMES}
        else:
            bers = {s: theoretical_ber(s, eff_snr) for s in ACTIVE_SCHEMES}

        # Label comes from the same reliability-first rule the adaptive engine uses.
        decision = select_adaptive_modulation(eff_snr, target_ber, ber_source="THEORETICAL")

        rows.append({
            "snr": round(snr, 2),
            "noise": noise,
            "ber_bpsk": bers["BPSK"],
            "ber_qpsk": bers["QPSK"],
            "ber_16qam": bers["16-QAM"],
            "ber_64qam": bers["64-QAM"],
            "target_ber": target_ber,
            "best_modulation": decision.recommended,
        })
    return rows


def dataset_stats(rows: list[dict]) -> dict:
    labels: dict[str, int] = {}
    for r in rows:
        labels[r["best_modulation"]] = labels.get(r["best_modulation"], 0) + 1
    snrs = [r["snr"] for r in rows] or [0.0]
    return {"rows": len(rows), "label_counts": labels, "snr_range": [min(snrs), max(snrs)]}


def dataset_to_csv(rows: list[dict]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(FEATURE_COLUMNS + [LABEL_COLUMN])
    for r in rows:
        writer.writerow([
            r["snr"], r["noise"],
            f"{r['ber_bpsk']:.4e}", f"{r['ber_qpsk']:.4e}",
            f"{r['ber_16qam']:.4e}", f"{r['ber_64qam']:.4e}",
            f"{r['target_ber']:.0e}", r["best_modulation"],
        ])
    return buf.getvalue()
