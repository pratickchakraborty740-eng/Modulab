"""
BER measurement by running the real chain, plus theoretical reference curves.

The theoretical formulas mirror the frontend's `services/ber.ts` exactly, so a
curve produced here matches one produced in the browser.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, asdict

import numpy as np

from .modulation import BITS_PER_SYMBOL, modulate, demodulate, random_bits
from .channel import apply_channel


@dataclass
class BerPoint:
    snr: float
    ber: float
    bits: int
    errors: int
    # True when zero errors were observed: the BER is bounded above by 1/bits,
    # not measured. Clients must not plot this as a zero on a log axis.
    censored: bool

    def dict(self) -> dict:
        return asdict(self)


def q_function(x: float) -> float:
    return 0.5 * math.erfc(x / math.sqrt(2.0))


def _ber_awgn(scheme: str, eb_n0: float) -> float:
    """
    BPSK/QPSK: BER = Q(sqrt(2*Eb/N0))
    Square M-QAM: BER ~= (4/k)*(1 - 1/sqrt(M)) * Q(sqrt(3*k*Eb/N0 / (M-1)))
    """
    k = BITS_PER_SYMBOL[scheme]
    m = 1 << k

    if scheme in ("BPSK", "QPSK"):
        return q_function(math.sqrt(2.0 * eb_n0))

    term = (4.0 / k) * (1.0 - 1.0 / math.sqrt(m))
    return term * q_function(math.sqrt(3.0 * k * eb_n0 / (m - 1)))


def _ber_rayleigh(scheme: str, eb_n0: float) -> float:
    """AWGN conditional BER averaged over an exponentially distributed SNR."""
    k = BITS_PER_SYMBOL[scheme]
    m = 1 << k

    if scheme in ("BPSK", "QPSK"):
        return 0.5 * (1.0 - math.sqrt(eb_n0 / (1.0 + eb_n0)))

    term = (4.0 / k) * (1.0 - 1.0 / math.sqrt(m))
    g_avg = 3.0 * k * eb_n0 / (m - 1)
    return min(0.5, term * 0.5 * (1.0 - math.sqrt(g_avg / (2.0 + g_avg))) * 2.0)


def theoretical_ber(scheme: str, snr_db: float, channel: str = "AWGN") -> float:
    """Closed-form BER. Always labelled THEORETICAL by the API, never as measured."""
    if scheme not in BITS_PER_SYMBOL:
        raise ValueError(f"Unknown modulation scheme: {scheme}")

    es_n0 = 10.0 ** (snr_db / 10.0)
    eb_n0 = es_n0 / BITS_PER_SYMBOL[scheme]

    raw = _ber_rayleigh(scheme, eb_n0) if channel == "RAYLEIGH" else _ber_awgn(scheme, eb_n0)
    if not math.isfinite(raw):
        return 0.5
    return min(0.5, max(1e-12, raw))


def measure_ber(scheme: str, snr_db: float, bit_count: int, channel: str = "AWGN",
                seed: int | None = None) -> BerPoint:
    """Runs the chain end to end and counts actual bit errors."""
    k = BITS_PER_SYMBOL[scheme]
    n = max(k, (bit_count // k) * k)

    tx_bits = random_bits(n, seed)
    rx_bits = demodulate(apply_channel(modulate(tx_bits, scheme), channel, snr_db, seed), scheme)

    errors = int(np.count_nonzero(tx_bits != rx_bits))
    return BerPoint(
        snr=float(snr_db),
        ber=errors / len(tx_bits),
        bits=int(len(tx_bits)),
        errors=errors,
        censored=errors == 0,
    )


def sweep_ber(scheme: str, snr_min: float, snr_max: float, step: float,
              bits_per_point: int, channel: str = "AWGN") -> list[BerPoint]:
    points: list[BerPoint] = []
    i = 0
    snr = snr_min
    while snr <= snr_max + 1e-9:
        points.append(measure_ber(scheme, snr, bits_per_point, channel, seed=1000 + i * 31))
        snr += step
        i += 1
    return points
