"""
Channel models. Only AWGN is implemented; the rest are reserved slots exposed
to the API so clients can see where future models attach, never faked.
"""
from __future__ import annotations

import numpy as np

CHANNELS: dict[str, dict] = {
    "AWGN": {"implemented": True, "description": "Additive white Gaussian noise, r = s + n."},
    "RAYLEIGH": {"implemented": False, "description": "Future extension - flat Rayleigh fading."},
    "RICIAN": {"implemented": False, "description": "Future extension - fading with a line-of-sight component."},
    "MULTIPATH": {"implemented": False, "description": "Future extension - tapped delay line producing ISI."},
}


def noise_variance(snr_db: float) -> float:
    """Noise variance per real dimension (N0/2) at unit average symbol energy."""
    return 1.0 / (2.0 * (10.0 ** (snr_db / 10.0)))


def apply_awgn(symbols: np.ndarray, snr_db: float, seed: int | None = None) -> np.ndarray:
    """Adds independent Gaussian noise to the I and Q components: r = s + n."""
    rng = np.random.default_rng(seed)
    sigma = np.sqrt(noise_variance(snr_db))
    noise = rng.normal(0.0, sigma, symbols.shape) + 1j * rng.normal(0.0, sigma, symbols.shape)
    return symbols + noise


def apply_channel(symbols: np.ndarray, model: str, snr_db: float, seed: int | None = None) -> np.ndarray:
    spec = CHANNELS.get(model)
    if spec is None:
        raise ValueError(f"Unknown channel model: {model}")
    if not spec["implemented"]:
        raise NotImplementedError(
            f"Channel model '{model}' is a reserved architecture slot and is not implemented."
        )
    return apply_awgn(symbols, snr_db, seed)
