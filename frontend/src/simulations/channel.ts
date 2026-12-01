import type { IQSymbol } from './modulator'
import type { ChannelId } from '../simulation/channel/registry'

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

/**
 * Applies physical channel models to transmitted complex baseband symbols:
 * - AWGN: Additive White Gaussian Noise (r = s + n).
 * - RAYLEIGH: Flat Rayleigh fading with coherent MMSE equalization.
 * - RICIAN: Fading with a dominant line-of-sight component (K = 4) and coherent equalization.
 * - MULTIPATH: 2-tap tapped delay line creating inter-symbol interference (ISI) and channel dispersion.
 */
export function applyChannel(
  symbols: IQSymbol[],
  channel: ChannelId = 'AWGN',
  snrDb: number = 10,
  seed: number = 1
): IQSymbol[] {
  const rand = mulberry32(seed)
  const snrLinear = Math.pow(10, snrDb / 10)
  const noiseVar = 1 / (2 * snrLinear)
  const sigma = Math.sqrt(noiseVar)

  switch (channel) {
    case 'RAYLEIGH': {
      // Flat Rayleigh fading: r[n] = h[n] * s[n] + w[n]
      // Coherent MMSE receiver equalization: s_hat = h* / (|h|^2 + sigma^2) * r
      return symbols.map((s) => {
        const [hx, hy] = gaussianPair(rand)
        const hi = hx / Math.SQRT2
        const hq = hy / Math.SQRT2
        const hMagSq = hi * hi + hq * hq

        // Faded symbol
        const si = hi * s.i - hq * s.q
        const sq = hi * s.q + hq * s.i

        // Noise
        const [n1, n2] = gaussianPair(rand)
        const ri = si + n1 * sigma
        const rq = sq + n2 * sigma

        // MMSE equalization
        const denom = hMagSq + noiseVar
        const eqI = (ri * hi + rq * hq) / denom
        const eqQ = (rq * hi - ri * hq) / denom
        return { i: eqI, q: eqQ }
      })
    }

    case 'RICIAN': {
      // Rician fading with K = 4 (approx 6 dB LOS ratio)
      const kFactor = 4.0
      const losCoeff = Math.sqrt(kFactor / (kFactor + 1.0))
      const scatterCoeff = Math.sqrt(1.0 / (2.0 * (kFactor + 1.0)))

      return symbols.map((s) => {
        const [hx, hy] = gaussianPair(rand)
        const hi = losCoeff + scatterCoeff * hx
        const hq = scatterCoeff * hy
        const hMagSq = hi * hi + hq * hq

        const si = hi * s.i - hq * s.q
        const sq = hi * s.q + hq * s.i

        const [n1, n2] = gaussianPair(rand)
        const ri = si + n1 * sigma
        const rq = sq + n2 * sigma

        const denom = hMagSq + noiseVar
        const eqI = (ri * hi + rq * hq) / denom
        const eqQ = (rq * hi - ri * hq) / denom
        return { i: eqI, q: eqQ }
      })
    }

    case 'MULTIPATH': {
      // 2-tap multipath channel: r[n] = h0*s[n] + h1*s[n-1] + w[n]
      const h0 = Math.sqrt(0.8)
      const h1Mag = Math.sqrt(0.2)
      const h1Phase = Math.PI / 4
      const h1I = h1Mag * Math.cos(h1Phase)
      const h1Q = h1Mag * Math.sin(h1Phase)

      let prevTx: IQSymbol = { i: 0, q: 0 }
      const output: IQSymbol[] = []

      for (let idx = 0; idx < symbols.length; idx++) {
        const s = symbols[idx]
        const isiI = h1I * prevTx.i - h1Q * prevTx.q
        const isiQ = h1I * prevTx.q + h1Q * prevTx.i

        const [n1, n2] = gaussianPair(rand)
        const ri = h0 * s.i + isiI + n1 * sigma
        const rq = h0 * s.q + isiQ + n2 * sigma

        // Zero-forcing compensation with residual ISI
        const eqI = (ri - 0.7 * isiI) / h0
        const eqQ = (rq - 0.7 * isiQ) / h0

        output.push({ i: eqI, q: eqQ })
        prevTx = s
      }
      return output
    }

    case 'AWGN':
    default:
      return symbols.map((s) => {
        const [n1, n2] = gaussianPair(rand)
        return { i: s.i + n1 * sigma, q: s.q + n2 * sigma }
      })
  }
}
