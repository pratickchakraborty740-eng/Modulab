import type { ModulationScheme } from '../types'
import type { ChannelId } from '../simulation/channel/registry'
import { ACTIVE_SCHEMES, getSpec, spectralEfficiency } from '../simulation/modulation/registry'
import { estimateBer } from '../services/ber'
import { measureBerAtSnr } from '../simulation/metrics/monteCarlo'

export type BerSource = 'SIMULATED' | 'THEORETICAL'

export interface CandidateEvaluation {
  scheme: ModulationScheme
  bitsPerSymbol: number
  spectralEfficiency: number
  ber: number
  berSource: BerSource
  /** Present only for simulated evaluations: a zero-error run bounds BER rather than measuring it. */
  censored?: boolean
  pass: boolean
}

export interface AdaptiveDecision {
  recommended: ModulationScheme
  /** true when the recommendation actually satisfies the target BER. */
  targetMet: boolean
  candidates: CandidateEvaluation[]
  snrDb: number
  targetBer: number
  channel: ChannelId
  berSource: BerSource
  channelQuality: ChannelQuality
  /** Generated from this run's numbers — never a hard-coded sentence. */
  explanation: string
  headline: string
}

export type ChannelQuality = 'POOR' | 'FAIR' | 'GOOD' | 'EXCELLENT'

export interface AdaptiveInputs {
  snrDb: number
  targetBer: number
  channel?: ChannelId
  candidateModulations?: ModulationScheme[]
  /** 'SIMULATED' runs the real chain per candidate; 'THEORETICAL' uses closed-form BER. */
  berSource?: BerSource
  /** Bits per candidate when berSource is 'SIMULATED'. */
  bitsPerCandidate?: number
}

/**
 * Classifies channel quality relative to what the *available candidates* can
 * actually deliver at the requested target BER, rather than against fixed
 * universal SNR thresholds (which would be scheme- and target-dependent).
 */
function classifyQuality(candidates: CandidateEvaluation[]): ChannelQuality {
  const passing = candidates.filter((c) => c.pass).length
  if (passing === 0) return 'POOR'
  if (passing === candidates.length) return 'EXCELLENT'
  if (passing >= candidates.length - 1) return 'GOOD'
  return 'FAIR'
}

function fmt(ber: number): string {
  return ber.toExponential(2)
}

/**
 * Adaptive modulation decision engine.
 *
 * Reliability is checked FIRST: a scheme is only eligible if its BER satisfies
 * the target. Spectral efficiency is used only to break ties among the schemes
 * that already passed — the engine never simply picks the highest-order scheme.
 *
 * If no candidate meets the target, the most robust scheme (lowest BER) is
 * returned with `targetMet: false` and an explanation saying so explicitly.
 */
export function selectAdaptiveModulation(inputs: AdaptiveInputs): AdaptiveDecision {
  const {
    snrDb,
    targetBer,
    channel = 'AWGN',
    candidateModulations = ACTIVE_SCHEMES,
    berSource = 'THEORETICAL',
    bitsPerCandidate = 20000,
  } = inputs

  // 1-4. Evaluate every candidate: obtain BER, compare with target, record efficiency.
  const candidates: CandidateEvaluation[] = candidateModulations.map((scheme) => {
    const spec = getSpec(scheme)

    let ber: number
    let censored: boolean | undefined
    if (berSource === 'SIMULATED') {
      const point = measureBerAtSnr(scheme, snrDb, bitsPerCandidate, 4242 + scheme.length * 13, channel)
      ber = point.ber
      censored = point.censored
    } else {
      ber = estimateBer(scheme, { snrDb, channelModel: channel })
    }

    return {
      scheme,
      bitsPerSymbol: spec.bitsPerSymbol,
      spectralEfficiency: spectralEfficiency(scheme),
      ber,
      berSource,
      censored,
      pass: ber <= targetBer,
    }
  })

  // 5. Filter to schemes meeting the reliability constraint.
  const valid = candidates.filter((c) => c.pass)
  const channelQuality = classifyQuality(candidates)

  if (valid.length === 0) {
    // No scheme is reliable enough — report the most robust one, and say so.
    const fallback = candidates.reduce((a, b) => (b.ber < a.ber ? b : a))
    return {
      recommended: fallback.scheme,
      targetMet: false,
      candidates,
      snrDb,
      targetBer,
      channel,
      berSource,
      channelQuality,
      headline: `No scheme meets the target BER at ${snrDb.toFixed(1)} dB (${channel})`,
      explanation:
        `At ${snrDb.toFixed(1)} dB SNR under ${channel} channel conditions, none of the ${candidates.length} available schemes reaches the target BER of ` +
        `${fmt(targetBer)}. The lowest error rate available is ${fmt(fallback.ber)} from ${fallback.scheme}, which is ` +
        `the most robust candidate, so it is recommended as a best-effort choice. The required reliability was not ` +
        `achieved — raising the SNR or adding error-correction coding would be needed to meet this target.`,
    }
  }

  // 6. Among valid schemes only, select the highest spectral efficiency.
  const best = valid.reduce((a, b) => (b.spectralEfficiency > a.spectralEfficiency ? b : a))
  const rejected = candidates.filter((c) => !c.pass && c.spectralEfficiency > best.spectralEfficiency)
  const lowerValid = valid.filter((c) => c.spectralEfficiency < best.spectralEfficiency)

  // Build the explanation from this run's actual numbers.
  let explanation =
    `At ${snrDb.toFixed(1)} dB SNR with a target BER of ${fmt(targetBer)}, ` +
    `${valid.length} of ${candidates.length} candidate schemes satisfy the reliability requirement. `

  if (rejected.length > 0) {
    const names = rejected.map((r) => `${r.scheme} (BER ${fmt(r.ber)})`).join(' and ')
    explanation +=
      `${names} would give higher data efficiency but ${rejected.length > 1 ? 'do' : 'does'} not satisfy the required ` +
      `BER at this channel condition. ${best.scheme} is therefore selected: it meets the target with a BER of ${fmt(best.ber)}`
  } else {
    explanation += `${best.scheme} is selected with a BER of ${fmt(best.ber)}`
  }

  if (lowerValid.length > 0) {
    const names = lowerValid.map((c) => c.scheme).join(', ')
    explanation +=
      ` while providing higher spectral efficiency (${best.spectralEfficiency} bits/symbol) than the other valid ` +
      `${lowerValid.length > 1 ? 'options' : 'option'} (${names}).`
  } else {
    explanation += ` and is the only scheme meeting the requirement.`
  }

  return {
    recommended: best.scheme,
    targetMet: true,
    candidates,
    snrDb,
    targetBer,
    channel,
    berSource,
    channelQuality,
    headline: `${best.scheme} selected — ${best.spectralEfficiency} bits/symbol`,
    explanation,
  }
}

/**
 * Re-evaluates the decision across a sequence of SNR values, producing the
 * timeline used to demonstrate adaptation as channel conditions change.
 */
export interface TimelineRow {
  snrDb: number
  targetBer: number
  selected: ModulationScheme
  ber: number
  targetMet: boolean
  reason: string
}

export function buildAdaptationTimeline(
  snrSequence: number[],
  targetBer: number,
  berSource: BerSource = 'THEORETICAL',
  channel: ChannelId = 'AWGN'
): TimelineRow[] {
  return snrSequence.map((snrDb) => {
    const d = selectAdaptiveModulation({ snrDb, targetBer, berSource, channel })
    const chosen = d.candidates.find((c) => c.scheme === d.recommended)!
    const blocked = d.candidates.filter((c) => !c.pass && c.spectralEfficiency > chosen.spectralEfficiency)
    return {
      snrDb,
      targetBer,
      selected: d.recommended,
      ber: chosen.ber,
      targetMet: d.targetMet,
      reason: !d.targetMet
        ? 'No scheme meets target; most robust chosen'
        : blocked.length > 0
          ? `${blocked.map((b) => b.scheme).join('/')} fails target BER`
          : 'Highest-order scheme meets target',
    }
  })
}
