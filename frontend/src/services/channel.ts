import type { ChannelState, NoiseLevel } from '../types'

export function noiseLevelOffsetDb(noise: NoiseLevel): number {
  switch (noise) {
    case 'LOW': return 0
    case 'MEDIUM': return -4
    case 'HIGH': return -9
  }
}

export function effectiveSnr(state: Pick<ChannelState, 'snrDb' | 'noiseLevel'>): number {
  return state.snrDb + noiseLevelOffsetDb(state.noiseLevel)
}

export type ChannelQuality = 'POOR' | 'FAIR' | 'GOOD' | 'EXCELLENT'

export function classifyChannelQuality(effectiveSnrDb: number): ChannelQuality {
  if (effectiveSnrDb < 8) return 'POOR'
  if (effectiveSnrDb < 15) return 'FAIR'
  if (effectiveSnrDb < 22) return 'GOOD'
  return 'EXCELLENT'
}

export const TARGET_BER_OPTIONS = [
  { label: '10⁻²', value: 1e-2 },
  { label: '10⁻³', value: 1e-3 },
  { label: '10⁻⁴', value: 1e-4 },
]
