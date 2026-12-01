"""
Adaptive modulation decision engine (server-side mirror of the frontend engine).

Reliability is checked FIRST. Spectral efficiency only breaks ties among the
schemes that already satisfy the target BER — it never overrides the constraint.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict, field

from .modulation import ACTIVE_SCHEMES, BITS_PER_SYMBOL
from .metrics import measure_ber, theoretical_ber


@dataclass
class CandidateEvaluation:
    scheme: str
    bits_per_symbol: int
    spectral_efficiency: int
    ber: float
    ber_source: str
    censored: bool
    passes: bool

    def dict(self) -> dict:
        return asdict(self)


@dataclass
class AdaptiveDecision:
    recommended: str
    target_met: bool
    snr_db: float
    target_ber: float
    ber_source: str
    channel_quality: str
    headline: str
    explanation: str
    candidates: list[CandidateEvaluation] = field(default_factory=list)

    def dict(self) -> dict:
        out = asdict(self)
        out["candidates"] = [c.dict() if hasattr(c, "dict") else c for c in self.candidates]
        return out


def _classify_quality(candidates: list[CandidateEvaluation]) -> str:
    passing = sum(1 for c in candidates if c.passes)
    if passing == 0:
        return "POOR"
    if passing == len(candidates):
        return "EXCELLENT"
    if passing >= len(candidates) - 1:
        return "GOOD"
    return "FAIR"


def _fmt(ber: float) -> str:
    return f"{ber:.2e}"


def select_adaptive_modulation(
    snr_db: float,
    target_ber: float,
    candidate_modulations: list[str] | None = None,
    ber_source: str = "THEORETICAL",
    bits_per_candidate: int = 20000,
    channel: str = "AWGN",
) -> AdaptiveDecision:
    schemes = candidate_modulations or ACTIVE_SCHEMES

    candidates: list[CandidateEvaluation] = []
    for scheme in schemes:
        if ber_source == "SIMULATED":
            point = measure_ber(scheme, snr_db, bits_per_candidate, channel, seed=4242 + len(scheme) * 13)
            ber, censored = point.ber, point.censored
        else:
            ber, censored = theoretical_ber(scheme, snr_db, channel), False

        k = BITS_PER_SYMBOL[scheme]
        candidates.append(CandidateEvaluation(
            scheme=scheme, bits_per_symbol=k, spectral_efficiency=k,
            ber=ber, ber_source=ber_source, censored=censored, passes=ber <= target_ber,
        ))

    valid = [c for c in candidates if c.passes]
    quality = _classify_quality(candidates)

    # No scheme is reliable enough: report the most robust, and say so explicitly.
    if not valid:
        fallback = min(candidates, key=lambda c: c.ber)
        return AdaptiveDecision(
            recommended=fallback.scheme,
            target_met=False,
            snr_db=snr_db,
            target_ber=target_ber,
            ber_source=ber_source,
            channel_quality=quality,
            headline=f"No scheme meets the target BER at {snr_db:.1f} dB",
            explanation=(
                f"At {snr_db:.1f} dB SNR, none of the {len(candidates)} available schemes reaches the target BER "
                f"of {_fmt(target_ber)}. The lowest error rate available is {_fmt(fallback.ber)} from "
                f"{fallback.scheme}, which is the most robust candidate, so it is recommended as a best-effort "
                f"choice. The required reliability was not achieved - raising the SNR or adding error-correction "
                f"coding would be needed to meet this target."
            ),
            candidates=candidates,
        )

    best = max(valid, key=lambda c: c.spectral_efficiency)
    rejected = [c for c in candidates if not c.passes and c.spectral_efficiency > best.spectral_efficiency]
    lower_valid = [c for c in valid if c.spectral_efficiency < best.spectral_efficiency]

    explanation = (
        f"At {snr_db:.1f} dB SNR with a target BER of {_fmt(target_ber)}, {len(valid)} of {len(candidates)} "
        f"candidate schemes satisfy the reliability requirement. "
    )
    if rejected:
        names = " and ".join(f"{r.scheme} (BER {_fmt(r.ber)})" for r in rejected)
        verb = "do" if len(rejected) > 1 else "does"
        explanation += (
            f"{names} would give higher data efficiency but {verb} not satisfy the required BER at this channel "
            f"condition. {best.scheme} is therefore selected: it meets the target with a BER of {_fmt(best.ber)}"
        )
    else:
        explanation += f"{best.scheme} is selected with a BER of {_fmt(best.ber)}"

    if lower_valid:
        names = ", ".join(c.scheme for c in lower_valid)
        word = "options" if len(lower_valid) > 1 else "option"
        explanation += (
            f" while providing higher spectral efficiency ({best.spectral_efficiency} bits/symbol) than the other "
            f"valid {word} ({names})."
        )
    else:
        explanation += " and is the only scheme meeting the requirement."

    return AdaptiveDecision(
        recommended=best.scheme,
        target_met=True,
        snr_db=snr_db,
        target_ber=target_ber,
        ber_source=ber_source,
        channel_quality=quality,
        headline=f"{best.scheme} selected - {best.spectral_efficiency} bits/symbol",
        explanation=explanation,
        candidates=candidates,
    )


def build_timeline(snr_sequence: list[float], target_ber: float,
                   ber_source: str = "THEORETICAL") -> list[dict]:
    rows: list[dict] = []
    for snr in snr_sequence:
        d = select_adaptive_modulation(snr, target_ber, ber_source=ber_source)
        chosen = next(c for c in d.candidates if c.scheme == d.recommended)
        blocked = [c for c in d.candidates
                   if not c.passes and c.spectral_efficiency > chosen.spectral_efficiency]

        if not d.target_met:
            reason = "No scheme meets target; most robust chosen"
        elif blocked:
            reason = f"{'/'.join(b.scheme for b in blocked)} fails target BER"
        else:
            reason = "Highest-order scheme meets target"

        rows.append({
            "snr_db": snr, "target_ber": target_ber, "selected": d.recommended,
            "ber": chosen.ber, "target_met": d.target_met, "reason": reason,
        })
    return rows
