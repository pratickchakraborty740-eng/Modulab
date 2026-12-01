import { describe, expect, it } from 'vitest'
import { buildPassband, hasErrors, magnitudeSpectrum, nextCarrierFrequency, samplingPlan, validateCarriers, MAX_CARRIERS } from './passband'

const one = (f: number, id = 'a') => ({ id, frequencyKHz: f })
const hold = (i: number, q: number, n = 8) => Array.from({ length: n }, () => ({ i, q }))

describe('passband validation', () => {
  it('accepts a sensible single carrier', () => expect(validateCarriers([one(10)], 1)).toEqual([]))
  it('rejects non-positive, non-finite and out-of-range frequencies', () => {
    for (const f of [0, -5, NaN, Infinity, 6000]) expect(hasErrors(validateCarriers([one(f)], 1)), String(f)).toBe(true)
  })
  it('requires at least one cycle per symbol and bounds the displayable ratio', () => {
    expect(hasErrors(validateCarriers([one(0.5)], 1))).toBe(true)
    expect(hasErrors(validateCarriers([one(1)], 1))).toBe(false)
    expect(hasErrors(validateCarriers([one(500)], 1))).toBe(true)
  })
  it('rejects duplicate frequencies but only warns about overlapping spectra', () => {
    expect(hasErrors(validateCarriers([one(10, 'a'), one(10, 'b')], 1))).toBe(true)
    const close = validateCarriers([one(10, 'a'), one(11, 'b')], 1)
    expect(hasErrors(close)).toBe(false)
    expect(close.some((i) => i.level === 'warning')).toBe(true)
    expect(validateCarriers([one(10, 'a'), one(14, 'b')], 1)).toEqual([])
  })
  it('enforces the carrier count limit and a valid symbol rate', () => {
    const many = Array.from({ length: MAX_CARRIERS + 1 }, (_, i) => one(10 + 5 * i, String(i)))
    expect(hasErrors(validateCarriers(many, 1))).toBe(true)
    expect(hasErrors(validateCarriers([], 1))).toBe(true)
    for (const rs of [0, -1, NaN]) expect(hasErrors(validateCarriers([one(10)], rs))).toBe(true)
  })
  it('proposes a clear default for an added carrier', () => {
    expect(nextCarrierFrequency([one(10)], 1)).toBe(14)
    const f = nextCarrierFrequency([one(10)], 1)
    expect(validateCarriers([one(10), one(f, 'b')], 1)).toEqual([])
  })
})

describe('passband signal', () => {
  it('a constant +1 BPSK symbol is exactly cos(2πft)', () => {
    const r = buildPassband([hold(1, 0)], [one(10)], 1)
    r.time.forEach((t, k) => expect(r.composite[k]).toBeCloseTo(Math.cos(2 * Math.PI * 10 * t), 10))
  })
  it('a constant Q symbol is −sin(2πft): quadrature carriers are 90° apart', () => {
    const r = buildPassband([hold(0, 1)], [one(5)], 1)
    r.time.forEach((t, k) => expect(r.composite[k]).toBeCloseTo(-Math.sin(2 * Math.PI * 5 * t), 10))
  })
  it('a sign flip in the bit (−1 vs +1) inverts the carrier (180° phase)', () => {
    const r = buildPassband([[{ i: 1, q: 0 }, { i: -1, q: 0 }]], [one(8)], 1)
    const s = r.samplesPerSymbol
    for (let k = 0; k < s; k++) expect(r.composite[s + k]).toBeCloseTo(-r.composite[k], 10)
  })
  it('the composite is exactly the sum of the individual carriers', () => {
    const r = buildPassband([hold(1, 1), hold(-1, 1), hold(0.5, -0.5)], [one(10, 'a'), one(14, 'b'), one(18, 'c')], 1)
    r.composite.forEach((v, k) => expect(v).toBeCloseTo(r.carriers.reduce((s, c) => s + c.signal[k], 0), 10))
  })
  it('samples fast enough: ≥10 samples per cycle of the highest carrier', () => {
    const { sampleRateKHz } = samplingPlan(40, 2)
    expect(sampleRateKHz).toBeGreaterThanOrEqual(10 * 40)
  })
  it('refuses mismatched symbol streams', () => {
    expect(() => buildPassband([hold(1, 0)], [one(10, 'a'), one(14, 'b')], 1)).toThrow()
  })
})

describe('spectrum', () => {
  it('places spectral peaks at the configured carrier frequencies', () => {
    const carriers = [one(10, 'a'), one(18, 'b')]
    const r = buildPassband([hold(1, 0, 16), hold(1, 0, 16)], carriers, 1)
    const sp = magnitudeSpectrum(r.composite, r.sampleRateKHz, 30, 600)
    const peaks = sp.freqKHz.filter((_, k) => sp.db[k] > -3 && sp.db[k] >= (sp.db[k - 1] ?? -99) && sp.db[k] >= (sp.db[k + 1] ?? -99))
    expect(peaks.some((f) => Math.abs(f - 10) < 0.3)).toBe(true)
    expect(peaks.some((f) => Math.abs(f - 18) < 0.3)).toBe(true)
    // and nothing substantial at a frequency with no carrier
    const idx = sp.freqKHz.findIndex((f) => f >= 14)
    expect(sp.db[idx]).toBeLessThan(-20)
  })
  it('moving a carrier moves its peak (the frequency setting really is applied)', () => {
    const peakAt = (fc: number) => {
      const r = buildPassband([hold(1, 0, 16)], [one(fc)], 1)
      const sp = magnitudeSpectrum(r.composite, r.sampleRateKHz, 40, 800)
      return sp.freqKHz[sp.db.indexOf(Math.max(...sp.db))]
    }
    expect(peakAt(7)).toBeCloseTo(7, 0)
    expect(peakAt(23)).toBeCloseTo(23, 0)
  })
})
