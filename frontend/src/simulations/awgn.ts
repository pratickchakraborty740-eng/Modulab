import type { IQSymbol } from './modulator'

function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussianPair(rand: () => number): [number, number] {
  const u1 = Math.max(1e-9, rand())
  const u2 = rand()
  const mag = Math.sqrt(-2 * Math.log(u1))
  return [mag * Math.cos(2 * Math.PI * u2), mag * Math.sin(2 * Math.PI * u2)]
}

/** Passes symbols through an AWGN channel: r = s + n. Noise variance derives from per-symbol SNR (dB). */
export function applyAwgn(symbols: IQSymbol[], snrDb: number, seed = 1): IQSymbol[] {
  const rand = mulberry32(seed)
  const snrLinear = Math.pow(10, snrDb / 10)
  const noiseVariancePerDim = 1 / (2 * snrLinear)
  const sigma = Math.sqrt(noiseVariancePerDim)
  return symbols.map((s) => {
    const [n1, n2] = gaussianPair(rand)
    return { i: s.i + n1 * sigma, q: s.q + n2 * sigma }
  })
}

/** Noise variance per real dimension (N0/2) for a given per-symbol SNR in dB, with Es = 1. */
export function noiseVariance(snrDb: number): number {
  return 1 / (2 * Math.pow(10, snrDb / 10))
}
