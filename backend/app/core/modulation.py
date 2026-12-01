"""
Gray-coded square modulation and demodulation, vectorised with numpy.

This mirrors the TypeScript engine in the frontend exactly (same Gray mapping,
same unit-average-energy normalisation), so a simulation run server-side gives
the same statistics as the same run in the browser.
"""
from __future__ import annotations

import numpy as np

# Schemes the engine can actually run. Everything else is a reserved slot.
BITS_PER_SYMBOL: dict[str, int] = {"BPSK": 1, "QPSK": 2, "16-QAM": 4, "64-QAM": 6}
ACTIVE_SCHEMES: list[str] = ["BPSK", "QPSK", "16-QAM", "64-QAM"]


def gray_code(n: int) -> int:
    """Binary-reflected Gray code of n."""
    return n ^ (n >> 1)


def _pam_levels(bits_per_axis: int) -> np.ndarray:
    """Gray-ordered PAM amplitude levels for one axis of a square constellation."""
    m = 1 << bits_per_axis
    levels = np.empty(m, dtype=float)
    for index in range(m):
        # Position `index` in natural order sits at amplitude 2*index - (m-1).
        levels[gray_code(index)] = 2 * index - (m - 1)
    return levels


def constellation(scheme: str) -> np.ndarray:
    """
    Complex constellation indexed by symbol value, normalised so the average
    symbol energy is 1. Index i holds the point for the integer formed by the
    symbol's bits (MSB first).
    """
    if scheme not in BITS_PER_SYMBOL:
        raise ValueError(f"Unknown modulation scheme: {scheme}")

    k = BITS_PER_SYMBOL[scheme]

    if scheme == "BPSK":
        points = np.array([-1.0 + 0j, 1.0 + 0j])
    else:
        per_axis = k // 2
        levels = _pam_levels(per_axis)
        size = 1 << per_axis
        points = np.empty(1 << k, dtype=complex)
        for i_idx in range(size):
            for q_idx in range(size):
                symbol = (i_idx << per_axis) | q_idx
                points[symbol] = complex(levels[i_idx], levels[q_idx])

    # Normalise to unit average symbol energy.
    points /= np.sqrt(np.mean(np.abs(points) ** 2))
    return points


def bits_to_symbols(bits: np.ndarray, scheme: str) -> np.ndarray:
    """Groups bits into blocks of k and returns the integer symbol values."""
    k = BITS_PER_SYMBOL[scheme]
    usable = (len(bits) // k) * k
    grouped = bits[:usable].reshape(-1, k)
    weights = 1 << np.arange(k - 1, -1, -1)
    return grouped @ weights


def modulate(bits: np.ndarray, scheme: str) -> np.ndarray:
    """Maps a bit array to complex constellation points."""
    return constellation(scheme)[bits_to_symbols(bits, scheme)]


def demodulate(received: np.ndarray, scheme: str) -> np.ndarray:
    """
    Nearest-neighbour detection, then symbol values back to bits.

    Distances are computed as a symbols x constellation matrix, which is fast
    for the constellation sizes used here (at most 64 points).
    """
    points = constellation(scheme)
    distances = np.abs(received[:, None] - points[None, :])
    detected = np.argmin(distances, axis=1)

    k = BITS_PER_SYMBOL[scheme]
    shifts = np.arange(k - 1, -1, -1)
    return ((detected[:, None] >> shifts) & 1).reshape(-1).astype(np.uint8)


def random_bits(count: int, seed: int | None = None) -> np.ndarray:
    rng = np.random.default_rng(seed)
    return rng.integers(0, 2, size=count, dtype=np.uint8)
