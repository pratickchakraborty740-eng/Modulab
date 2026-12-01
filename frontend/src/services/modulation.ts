import type { ModulationProfile, ModulationScheme } from '../types'

export const MODULATION_SCHEMES: ModulationProfile[] = [
  { scheme: 'BPSK', bitsPerSymbol: 1, order: 2, order_rank: 0 },
  { scheme: 'QPSK', bitsPerSymbol: 2, order: 4, order_rank: 1 },
  { scheme: '16-QAM', bitsPerSymbol: 4, order: 16, order_rank: 2 },
  { scheme: '64-QAM', bitsPerSymbol: 6, order: 64, order_rank: 3 },
]

export function getModulationProfile(scheme: ModulationScheme): ModulationProfile {
  const profile = MODULATION_SCHEMES.find((m) => m.scheme === scheme)
  if (!profile) throw new Error(`Unsupported modulation scheme: ${scheme}`)
  return profile
}

export function getConstellationPoints(scheme: ModulationScheme): { x: number; y: number }[] {
  switch (scheme) {
    case 'BPSK':
      return [{ x: -1, y: 0 }, { x: 1, y: 0 }]
    case 'QPSK': {
      const a = 1 / Math.SQRT2
      return [{ x: a, y: a }, { x: -a, y: a }, { x: -a, y: -a }, { x: a, y: -a }]
    }
    case '16-QAM': {
      const levels = [-3, -1, 1, 3]
      const norm = Math.sqrt(10)
      const points: { x: number; y: number }[] = []
      for (const i of levels) for (const q of levels) points.push({ x: i / norm, y: q / norm })
      return points
    }
    case '64-QAM': {
      const levels = [-7, -5, -3, -1, 1, 3, 5, 7]
      const norm = Math.sqrt(42)
      const points: { x: number; y: number }[] = []
      for (const i of levels) for (const q of levels) points.push({ x: i / norm, y: q / norm })
      return points
    }
    default:
      throw new Error(`Unsupported modulation scheme: ${scheme}`)
  }
}
