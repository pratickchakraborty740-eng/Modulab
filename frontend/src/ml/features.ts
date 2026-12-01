import type { DatasetRow } from '../types'
import type { Sample } from './decisionTree'

/** Feature layout shared by training and inference, so indices never drift apart. */
export const FEATURE_NAMES = ['SNR (dB)', 'Noise Level', 'BER_BPSK', 'BER_QPSK', 'BER_16QAM', 'BER_64QAM', 'Target BER'] as const

const NOISE_CODE: Record<string, number> = { LOW: 0, MEDIUM: 1, HIGH: 2 }

/**
 * BER values span many orders of magnitude, so they are fed to the tree as
 * log10 values. This keeps thresholds meaningful (a split at "BER < 1e-4" is a
 * split on the exponent) instead of being dominated by the largest values.
 */
export function rowToFeatures(row: DatasetRow): number[] {
  const lg = (v: number) => Math.log10(Math.max(v, 1e-12))
  return [row.snr, NOISE_CODE[row.noise] ?? 0, lg(row.ber_bpsk), lg(row.ber_qpsk), lg(row.ber_16qam), lg(row.ber_64qam), lg(row.target_ber)]
}

export function rowsToSamples(rows: DatasetRow[]): Sample[] {
  return rows.map((r) => ({ features: rowToFeatures(r), label: r.best_modulation }))
}

/** Human-readable rendering of a feature value, inverting the log transform for BERs. */
export function formatFeature(index: number, value: number): string {
  if (index === 0) return `${value.toFixed(1)} dB`
  if (index === 1) return ['LOW', 'MEDIUM', 'HIGH'][Math.round(value)] ?? String(value)
  return Math.pow(10, value).toExponential(2)
}

export function splitTrainTest(samples: Sample[], trainFraction = 0.75): { train: Sample[]; test: Sample[] } {
  const shuffled = [...samples]
  let s = 20260920
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const cut = Math.floor(shuffled.length * trainFraction)
  return { train: shuffled.slice(0, cut), test: shuffled.slice(cut) }
}
