import type { ModulationScheme } from '../../types'

export type ModulationFamily = 'PASSBAND' | 'PULSE_ENCODING'

export interface ModulationSpec {
  id: string
  label: string
  family: ModulationFamily
  bitsPerSymbol: number
  order: number
  /** false = architecture slot reserved, not implemented. Never presented as working. */
  implemented: boolean
  description: string
}

/**
 * Central registry of modulation techniques.
 *
 * Adding a new square-QAM or PSK scheme means adding an entry here and (if its
 * mapping differs) a mapper in the modulator — no UI file needs to change, since
 * every page reads from this registry.
 *
 * Note the family split: passband modulation (BPSK/QPSK/QAM) maps bits onto a
 * carrier's I/Q plane, whereas pulse-encoding techniques (PCM, Delta Modulation)
 * convert an analog waveform into bits. They are NOT interchangeable, so Delta
 * Modulation is deliberately not listed as a peer of BPSK/QAM.
 */
export const MODULATION_REGISTRY: ModulationSpec[] = [
  { id: 'BPSK',   label: 'BPSK',   family: 'PASSBAND', bitsPerSymbol: 1, order: 2,  implemented: true,  description: 'Binary phase shift keying — 1 bit per symbol, two antipodal points.' },
  { id: 'QPSK',   label: 'QPSK',   family: 'PASSBAND', bitsPerSymbol: 2, order: 4,  implemented: true,  description: 'Quadrature phase shift keying — 2 bits per symbol, Gray-coded.' },
  { id: '16-QAM', label: '16-QAM', family: 'PASSBAND', bitsPerSymbol: 4, order: 16, implemented: true,  description: '4 bits per symbol on a Gray-coded 4x4 square constellation.' },
  { id: '64-QAM', label: '64-QAM', family: 'PASSBAND', bitsPerSymbol: 6, order: 64, implemented: true,  description: '6 bits per symbol on a Gray-coded 8x8 square constellation.' },

  { id: '8-PSK',   label: '8-PSK',   family: 'PASSBAND', bitsPerSymbol: 3, order: 8,   implemented: false, description: 'Future extension - 3 bits per symbol on a circular constellation.' },
  { id: '256-QAM', label: '256-QAM', family: 'PASSBAND', bitsPerSymbol: 8, order: 256, implemented: false, description: 'Future extension - 8 bits per symbol, 16x16 square constellation.' },
  { id: 'ASK',     label: 'ASK',     family: 'PASSBAND', bitsPerSymbol: 1, order: 2,   implemented: false, description: 'Future extension - amplitude shift keying.' },
  { id: 'FSK',     label: 'FSK',     family: 'PASSBAND', bitsPerSymbol: 1, order: 2,   implemented: false, description: 'Future extension - frequency shift keying.' },

  { id: 'PCM',   label: 'PCM',              family: 'PULSE_ENCODING', bitsPerSymbol: 0, order: 0, implemented: false, description: 'Future extension - pulse code modulation of an analog source.' },
  { id: 'DPCM',  label: 'DPCM',             family: 'PULSE_ENCODING', bitsPerSymbol: 0, order: 0, implemented: false, description: 'Future extension - differential PCM.' },
  { id: 'DM',    label: 'Delta Modulation', family: 'PULSE_ENCODING', bitsPerSymbol: 0, order: 0, implemented: false, description: 'Future extension - 1-bit differential encoding of an analog waveform with step-size tracking.' },
  { id: 'ADM',   label: 'Adaptive Delta',   family: 'PULSE_ENCODING', bitsPerSymbol: 0, order: 0, implemented: false, description: 'Future extension - delta modulation with an adaptive step size.' },
]

/** The schemes the simulation engine can actually run today. */
export const ACTIVE_SCHEMES: ModulationScheme[] = ['BPSK', 'QPSK', '16-QAM', '64-QAM']

export function getSpec(scheme: ModulationScheme): ModulationSpec {
  const spec = MODULATION_REGISTRY.find((m) => m.id === scheme)
  if (!spec) throw new Error(`Unknown modulation scheme: ${scheme}`)
  return spec
}

export function bitsPerSymbol(scheme: ModulationScheme): number {
  return getSpec(scheme).bitsPerSymbol
}

/** Spectral efficiency in bits/s/Hz, equal to bits per symbol for ideal Nyquist signalling. */
export function spectralEfficiency(scheme: ModulationScheme): number {
  return getSpec(scheme).bitsPerSymbol
}
