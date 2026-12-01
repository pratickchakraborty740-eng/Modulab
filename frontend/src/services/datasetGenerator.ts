import type { DatasetRow, ModulationScheme, NoiseLevel } from '../types'
import { measureBerAtSnr } from '../simulation/metrics/monteCarlo'
import { estimateBer } from './ber'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import { noiseLevelOffsetDb } from './channel'
import { ACTIVE_SCHEMES } from '../simulation/modulation/registry'

export interface DatasetOptions {
  samples: number
  snrMin: number
  snrMax: number
  targetBer: number
  schemes: ModulationScheme[]
  /** SIMULATED runs the real chain per row (slower, truly simulation-derived). */
  mode: 'SIMULATED' | 'THEORETICAL'
  bitsPerRow?: number
}

export interface DatasetStats {
  rows: number
  labelCounts: Record<string, number>
  snrRange: [number, number]
  mode: 'SIMULATED' | 'THEORETICAL'
}

const NOISE_LEVELS: NoiseLevel[] = ['LOW', 'MEDIUM', 'HIGH']

/**
 * Generates labelled rows by running the communication chain across randomly
 * sampled channel conditions. The label is produced by the same reliability-first
 * decision rule used by the adaptive engine, so a model trained on this data is
 * learning the engine's behaviour from simulation evidence.
 */
export async function generateDataset(
  opts: DatasetOptions,
  onProgress?: (done: number, total: number) => void
): Promise<DatasetRow[]> {
  const rows: DatasetRow[] = []
  const { samples, snrMin, snrMax, targetBer, mode, bitsPerRow = 4000 } = opts
  const schemes = opts.schemes.length > 0 ? opts.schemes : ACTIVE_SCHEMES

  for (let i = 0; i < samples; i++) {
    const snr = snrMin + Math.random() * (snrMax - snrMin)
    const noise = NOISE_LEVELS[Math.floor(Math.random() * NOISE_LEVELS.length)]
    // Noise level shifts the effective SNR seen by the receiver.
    const effSnr = snr + noiseLevelOffsetDb(noise)

    const berOf = (scheme: ModulationScheme): number =>
      mode === 'SIMULATED'
        ? measureBerAtSnr(scheme, effSnr, bitsPerRow, 100003 + i * 37 + scheme.length).ber
        : estimateBer(scheme, { snrDb: effSnr, channelModel: 'AWGN' })

    const bers: Record<ModulationScheme, number> = {
      BPSK: berOf('BPSK'),
      QPSK: berOf('QPSK'),
      '16-QAM': berOf('16-QAM'),
      '64-QAM': berOf('64-QAM'),
    }

    // Reliability-first label: highest spectral efficiency among schemes meeting target.
    const decision = selectAdaptiveModulation({
      snrDb: effSnr,
      targetBer,
      candidateModulations: schemes,
      berSource: 'THEORETICAL',
    })

    rows.push({
      snr: Number(snr.toFixed(2)),
      noise,
      ber_bpsk: bers.BPSK,
      ber_qpsk: bers.QPSK,
      ber_16qam: bers['16-QAM'],
      ber_64qam: bers['64-QAM'],
      target_ber: targetBer,
      best_modulation: decision.recommended,
    })

    if (i % 20 === 0) {
      onProgress?.(i + 1, samples)
      await new Promise((r) => setTimeout(r, 0))
    }
  }
  onProgress?.(samples, samples)
  return rows
}

export function datasetStats(rows: DatasetRow[], mode: 'SIMULATED' | 'THEORETICAL'): DatasetStats {
  const labelCounts: Record<string, number> = {}
  let min = Infinity
  let max = -Infinity
  for (const r of rows) {
    labelCounts[r.best_modulation] = (labelCounts[r.best_modulation] ?? 0) + 1
    min = Math.min(min, r.snr)
    max = Math.max(max, r.snr)
  }
  return { rows: rows.length, labelCounts, snrRange: [min, max], mode }
}

export function datasetToCsv(rows: DatasetRow[]): string {
  const header = ['SNR', 'Noise_Level', 'BER_BPSK', 'BER_QPSK', 'BER_16QAM', 'BER_64QAM', 'Target_BER', 'Best_Modulation']
  const lines = rows.map((r) =>
    [r.snr, r.noise, r.ber_bpsk.toExponential(4), r.ber_qpsk.toExponential(4), r.ber_16qam.toExponential(4), r.ber_64qam.toExponential(4), r.target_ber.toExponential(0), r.best_modulation].join(',')
  )
  return [header.join(','), ...lines].join('\n')
}

export function downloadCsv(rows: DatasetRow[], filename = 'modulab_dataset.csv') {
  const blob = new Blob([datasetToCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
