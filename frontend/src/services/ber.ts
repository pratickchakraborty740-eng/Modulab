import type { ChannelModel, ModulationScheme } from '../types'
import { getModulationProfile } from './modulation'

function erfc(x: number): number {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)
  return sign > 0 ? 1 - y : 1 + y
}

function qFunction(x: number): number {
  return 0.5 * erfc(x / Math.SQRT2)
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 10)
}

/**
 * Theoretical / approximate BER for coherent detection over AWGN, as a function of Eb/N0.
 * BPSK/QPSK: BER = Q(sqrt(2*Eb/N0))
 * Square M-QAM: BER ≈ (4/log2(M))*(1 - 1/sqrt(M)) * Q(sqrt(3*log2(M)/(M-1) * Eb/N0))
 */
function berAwgn(scheme: ModulationScheme, ebN0Linear: number): number {
  const { order: M, bitsPerSymbol: k } = getModulationProfile(scheme)
  if (scheme === 'BPSK' || scheme === 'QPSK') return qFunction(Math.sqrt(2 * ebN0Linear))
  const term = (4 / k) * (1 - 1 / Math.sqrt(M))
  const arg = Math.sqrt((3 * k * ebN0Linear) / (M - 1))
  return term * qFunction(arg)
}

/** Rayleigh-fading BER, obtained by averaging the AWGN conditional BER over an exponential SNR distribution. */
function berRayleigh(scheme: ModulationScheme, ebN0Linear: number): number {
  const { order: M, bitsPerSymbol: k } = getModulationProfile(scheme)
  if (scheme === 'BPSK' || scheme === 'QPSK') {
    const g = ebN0Linear
    return 0.5 * (1 - Math.sqrt(g / (1 + g)))
  }
  const term = (4 / k) * (1 - 1 / Math.sqrt(M))
  const gAvg = (3 * k * ebN0Linear) / (M - 1)
  const avgFactor = 0.5 * (1 - Math.sqrt(gAvg / (2 + gAvg)))
  return Math.min(0.5, term * avgFactor * 2)
}

export interface BerInputs { snrDb: number; channelModel: ChannelModel }

export function estimateBer(scheme: ModulationScheme, inputs: BerInputs): number {
  const { bitsPerSymbol } = getModulationProfile(scheme)
  const esN0Linear = dbToLinear(inputs.snrDb)
  const ebN0Linear = esN0Linear / bitsPerSymbol

  let raw: number
  if (inputs.channelModel === 'RAYLEIGH') {
    raw = berRayleigh(scheme, ebN0Linear)
  } else if (inputs.channelModel === 'RICIAN') {
    // Rician K=4: weighted combination of Rayleigh and AWGN components
    const kFactor = 4.0
    const pRayleigh = berRayleigh(scheme, ebN0Linear)
    const pAwgn = berAwgn(scheme, ebN0Linear)
    raw = (1.0 / (1.0 + kFactor)) * pRayleigh + (kFactor / (1.0 + kFactor)) * pAwgn
  } else if (inputs.channelModel === 'MULTIPATH') {
    // 2-tap multipath ISI degradation: effective SINR reduced by multipath dispersion
    const h0Sq = 0.8
    const h1Sq = 0.2
    const sinr = (h0Sq * ebN0Linear) / (1.0 + h1Sq * ebN0Linear * 0.2)
    raw = berAwgn(scheme, sinr)
  } else {
    raw = berAwgn(scheme, ebN0Linear)
  }

  if (!isFinite(raw) || isNaN(raw)) return 0.5
  return Math.min(0.5, Math.max(1e-12, raw))
}

export function generateBerCurve(
  scheme: ModulationScheme, channelModel: ChannelModel, snrMin = 0, snrMax = 30, step = 1
): { snr: number; ber: number }[] {
  const points: { snr: number; ber: number }[] = []
  for (let snr = snrMin; snr <= snrMax; snr += step) points.push({ snr, ber: estimateBer(scheme, { snrDb: snr, channelModel }) })
  return points
}
