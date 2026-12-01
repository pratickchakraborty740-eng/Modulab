import type { ModulationScheme } from '../types'
import { getModulationProfile } from '../services/modulation'

export interface IQSymbol { i: number; q: number }

function toGray(n: number): number { return n ^ (n >> 1) }

function fromGray(g: number): number {
  let n = g
  let mask = n >> 1
  while (mask !== 0) { n ^= mask; mask >>= 1 }
  return n
}

function grayLevels(bitsPerAxis: number): number[] {
  const count = 1 << bitsPerAxis
  const raw: number[] = []
  for (let g = 0; g < count; g++) raw.push(2 * fromGray(g) - (count - 1))
  return raw
}

function bitsToInt(bits: number[]): number { return bits.reduce((acc, b) => (acc << 1) | b, 0) }

function intToBits(value: number, width: number): number[] {
  const bits: number[] = []
  for (let i = width - 1; i >= 0; i--) bits.push((value >> i) & 1)
  return bits
}

function normalizationFactor(order: number): number {
  return Math.sqrt((2 * (order - 1)) / 3)
}

export function modulate(scheme: ModulationScheme, bits: number[]): IQSymbol[] {
  const { bitsPerSymbol, order } = getModulationProfile(scheme)
  const symbols: IQSymbol[] = []

  if (scheme === 'BPSK') {
    for (const b of bits) symbols.push({ i: b === 1 ? 1 : -1, q: 0 })
    return symbols
  }

  const bitsPerAxis = bitsPerSymbol / 2
  const levels = grayLevels(bitsPerAxis)
  const norm = normalizationFactor(order)

  for (let s = 0; s < bits.length; s += bitsPerSymbol) {
    const chunk = bits.slice(s, s + bitsPerSymbol)
    const iBits = chunk.slice(0, bitsPerAxis)
    const qBits = chunk.slice(bitsPerAxis, bitsPerSymbol)
    const iLevel = levels[toGray(bitsToInt(iBits))]
    const qLevel = levels[toGray(bitsToInt(qBits))]
    symbols.push({ i: iLevel / norm, q: qLevel / norm })
  }
  return symbols
}

export function demodulate(scheme: ModulationScheme, received: IQSymbol[]): number[] {
  const { bitsPerSymbol, order } = getModulationProfile(scheme)
  const bits: number[] = []

  if (scheme === 'BPSK') {
    for (const sym of received) bits.push(sym.i >= 0 ? 1 : 0)
    return bits
  }

  const bitsPerAxis = bitsPerSymbol / 2
  const levels = grayLevels(bitsPerAxis)
  const norm = normalizationFactor(order)

  const nearestGrayIndex = (value: number): number => {
    let best = 0
    let bestDist = Infinity
    for (let idx = 0; idx < levels.length; idx++) {
      const d = Math.abs(value * norm - levels[idx])
      if (d < bestDist) { bestDist = d; best = idx }
    }
    return fromGray(best)
  }

  for (const sym of received) {
    const iVal = nearestGrayIndex(sym.i)
    const qVal = nearestGrayIndex(sym.q)
    bits.push(...intToBits(iVal, bitsPerAxis), ...intToBits(qVal, bitsPerAxis))
  }
  return bits
}

export function idealConstellation(scheme: ModulationScheme): IQSymbol[] {
  const { bitsPerSymbol, order } = getModulationProfile(scheme)
  if (scheme === 'BPSK') return [{ i: -1, q: 0 }, { i: 1, q: 0 }]
  const bitsPerAxis = bitsPerSymbol / 2
  const levels = grayLevels(bitsPerAxis)
  const norm = normalizationFactor(order)
  const points: IQSymbol[] = []
  for (const il of levels) for (const ql of levels) points.push({ i: il / norm, q: ql / norm })
  return points
}
