import type { ModulationScheme } from '../../types'
import type { ChannelId } from '../channel/registry'
import { bitsPerSymbol } from '../modulation/registry'
import { modulate, demodulate } from '../../simulations/modulator'
import { applyChannel } from '../../simulations/channel'
import { generateRandomBits } from '../../simulations/simulationRunner'

export interface MonteCarloPoint {
  snr: number
  ber: number
  bits: number
  errors: number
  /** true when zero errors were observed, so the true BER is only bounded above. */
  censored: boolean
}

/**
 * Measures BER by actually running the chain at one SNR:
 * generate bits -> modulate -> channel -> demodulate -> compare.
 *
 * Returns `censored: true` when no errors occurred, because a zero-error run only
 * establishes that BER < 1/bits — it does not prove BER is zero. The UI must not
 * plot such a point as if it were a measured value.
 */
export function measureBerAtSnr(
  scheme: ModulationScheme,
  snrDb: number,
  bitCount: number,
  seed: number,
  channel: ChannelId = 'AWGN'
): MonteCarloPoint {
  const k = bitsPerSymbol(scheme)
  const n = Math.max(k, Math.floor(bitCount / k) * k)
  const bits = generateRandomBits(n, seed)
  const rx = demodulate(scheme, applyChannel(modulate(scheme, bits), channel, snrDb, seed + 9973))

  let errors = 0
  for (let i = 0; i < bits.length; i++) if (bits[i] !== rx[i]) errors++

  return { snr: snrDb, ber: errors / bits.length, bits: bits.length, errors, censored: errors === 0 }
}

/**
 * Sweeps SNR and measures BER at each step by simulation.
 *
 * `onProgress` lets the caller yield to the browser between SNR points so a long
 * sweep never freezes the UI.
 */
export async function sweepBerVsSnr(
  scheme: ModulationScheme,
  snrMin: number,
  snrMax: number,
  step: number,
  bitsPerPoint: number,
  onProgress?: (done: number, total: number) => void,
  channel: ChannelId = 'AWGN'
): Promise<MonteCarloPoint[]> {
  const points: MonteCarloPoint[] = []
  const total = Math.floor((snrMax - snrMin) / step) + 1

  for (let i = 0; i < total; i++) {
    const snr = snrMin + i * step
    points.push(measureBerAtSnr(scheme, snr, bitsPerPoint, 1000 + i * 31 + scheme.length * 7, channel))
    onProgress?.(i + 1, total)
    // Yield so React can paint the progress indicator between SNR points.
    await new Promise((r) => setTimeout(r, 0))
  }
  return points
}
