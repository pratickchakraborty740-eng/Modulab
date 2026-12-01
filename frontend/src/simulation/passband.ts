/**
 * Passband (carrier) model.
 *
 * The rest of the engine works on complex baseband symbols s = I + jQ. A real transmitter places each
 * symbol on a carrier of frequency fc:
 *
 *     x(t) = I[n]·cos(2π·fc·t) − Q[n]·sin(2π·fc·t),     n = ⌊t · Rs⌋
 *
 * with rectangular symbol pulses of duration 1/Rs. Several carriers may be summed (frequency-division
 * multiplexing); every carrier carries its own independent symbol stream and is simulated, noised and
 * demodulated on its own. Noise is applied at the symbol level (the equivalent-baseband AWGN model used
 * everywhere else in ModuLab), so the received passband signal is the carrier modulated by the NOISY
 * symbols. Time-domain noise, pulse shaping and inter-carrier interference are not modelled.
 *
 * Units: frequencies in kHz, symbol rate in kBd, time in ms (kHz · ms = cycles).
 */
import type { IQSymbol } from '../simulations/modulator'

export const MAX_CARRIERS = 4
export const MAX_FREQ_KHZ = 5000
export const MAX_FC_TO_SYMBOL_RATIO = 200 // keeps the displayed window within a few thousand samples
const MAX_SAMPLES = 4096
const MAX_WINDOW_SYMBOLS = 16

export interface Carrier { id: string; frequencyKHz: number }
export interface CarrierIssue { carrierId?: string; level: 'error' | 'warning'; message: string }

export function validateCarriers(carriers: Carrier[], symbolRateKBd: number): CarrierIssue[] {
  const issues: CarrierIssue[] = []
  if (!Number.isFinite(symbolRateKBd) || symbolRateKBd <= 0 || symbolRateKBd > 1000) {
    issues.push({ level: 'error', message: 'Symbol rate must be between 0 and 1000 kBd.' })
    return issues
  }
  if (carriers.length === 0) issues.push({ level: 'error', message: 'At least one carrier is required.' })
  if (carriers.length > MAX_CARRIERS) issues.push({ level: 'error', message: `At most ${MAX_CARRIERS} carriers are supported.` })

  for (const c of carriers) {
    const f = c.frequencyKHz
    if (!Number.isFinite(f) || f <= 0) {
      issues.push({ carrierId: c.id, level: 'error', message: 'Enter a carrier frequency greater than 0 kHz.' })
    } else if (f > MAX_FREQ_KHZ) {
      issues.push({ carrierId: c.id, level: 'error', message: `Carrier frequency must not exceed ${MAX_FREQ_KHZ} kHz.` })
    } else if (f < symbolRateKBd) {
      issues.push({ carrierId: c.id, level: 'error', message: `Carrier must be at least the symbol rate (${symbolRateKBd} kHz) so each symbol spans at least one carrier cycle.` })
    } else if (f / symbolRateKBd > MAX_FC_TO_SYMBOL_RATIO) {
      issues.push({ carrierId: c.id, level: 'error', message: `Carrier is more than ${MAX_FC_TO_SYMBOL_RATIO}× the symbol rate and cannot be displayed. Lower it or raise the symbol rate.` })
    }
  }

  const valid = carriers.filter((c) => Number.isFinite(c.frequencyKHz) && c.frequencyKHz > 0).sort((a, b) => a.frequencyKHz - b.frequencyKHz)
  for (let i = 1; i < valid.length; i++) {
    const gap = valid[i].frequencyKHz - valid[i - 1].frequencyKHz
    if (gap < 1e-9) issues.push({ carrierId: valid[i].id, level: 'error', message: 'Two carriers use the same frequency. Each carrier needs its own.' })
    else if (gap < 2 * symbolRateKBd) {
      issues.push({ carrierId: valid[i].id, level: 'warning',
        message: `Only ${gap.toFixed(2)} kHz from the next carrier down: spectra overlap (~2× symbol rate needed). ModuLab does not model the resulting inter-carrier interference.` })
    }
  }
  return issues
}

export const hasErrors = (issues: CarrierIssue[]) => issues.some((i) => i.level === 'error')

export interface PassbandResult {
  sampleRateKHz: number
  samplesPerSymbol: number
  windowSymbols: number
  /** time axis in ms */
  time: number[]
  carriers: { id: string; frequencyKHz: number; signal: number[] }[]
  composite: number[]
}

/** Samples per symbol and window length for a configuration: at least 10 samples per cycle of the highest carrier. */
export function samplingPlan(maxFcKHz: number, symbolRateKBd: number) {
  const fs = Math.max(10 * maxFcKHz, 20 * symbolRateKBd)
  const samplesPerSymbol = Math.ceil(fs / symbolRateKBd)
  const windowSymbols = Math.max(1, Math.min(MAX_WINDOW_SYMBOLS, Math.floor(MAX_SAMPLES / samplesPerSymbol)))
  return { samplesPerSymbol, sampleRateKHz: samplesPerSymbol * symbolRateKBd, windowSymbols }
}

/** symbols[k] is the symbol stream carried by carriers[k]. */
export function buildPassband(symbols: IQSymbol[][], carriers: Carrier[], symbolRateKBd: number): PassbandResult {
  if (symbols.length !== carriers.length) throw new Error('One symbol stream is required per carrier.')
  const maxFc = Math.max(...carriers.map((c) => c.frequencyKHz))
  const plan = samplingPlan(maxFc, symbolRateKBd)
  const available = Math.min(...symbols.map((s) => s.length))
  const windowSymbols = Math.max(1, Math.min(plan.windowSymbols, available))
  const total = windowSymbols * plan.samplesPerSymbol

  const time = Array.from({ length: total }, (_, k) => k / plan.sampleRateKHz)
  const perCarrier = carriers.map((c, idx) => {
    const signal = new Array<number>(total)
    for (let k = 0; k < total; k++) {
      const sym = symbols[idx][Math.floor(k / plan.samplesPerSymbol)]
      const phase = 2 * Math.PI * c.frequencyKHz * time[k]
      signal[k] = sym.i * Math.cos(phase) - sym.q * Math.sin(phase)
    }
    return { id: c.id, frequencyKHz: c.frequencyKHz, signal }
  })
  const composite = time.map((_, k) => perCarrier.reduce((sum, c) => sum + c.signal[k], 0))
  return { sampleRateKHz: plan.sampleRateKHz, samplesPerSymbol: plan.samplesPerSymbol, windowSymbols, time, carriers: perCarrier, composite }
}

export interface Spectrum { freqKHz: number[]; db: number[] }

/** Hann-windowed DFT magnitude (dB, peak = 0) on a uniform grid from 0 to maxFreqKHz. */
export function magnitudeSpectrum(signal: number[], sampleRateKHz: number, maxFreqKHz: number, bins = 320, floorDb = -60): Spectrum {
  const n = signal.length
  const fmax = Math.min(maxFreqKHz, sampleRateKHz / 2)
  const freqKHz = Array.from({ length: bins }, (_, b) => (b / (bins - 1)) * fmax)
  const windowed = signal.map((v, k) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / Math.max(1, n - 1))))
  const mag = freqKHz.map((f) => {
    let re = 0, im = 0
    const w = (2 * Math.PI * f) / sampleRateKHz
    for (let k = 0; k < n; k++) { re += windowed[k] * Math.cos(w * k); im -= windowed[k] * Math.sin(w * k) }
    return Math.hypot(re, im)
  })
  const peak = Math.max(...mag, 1e-12)
  return { freqKHz, db: mag.map((m) => Math.max(floorDb, 20 * Math.log10(Math.max(m, 1e-12) / peak))) }
}

/** Default frequency for a newly added carrier: clear of existing ones (spacing ≥ 4× symbol rate). */
export function nextCarrierFrequency(carriers: Carrier[], symbolRateKBd: number): number {
  const top = carriers.length ? Math.max(...carriers.map((c) => c.frequencyKHz)) : symbolRateKBd * 6
  const next = carriers.length ? top + 4 * symbolRateKBd : top
  return Math.min(next, MAX_FREQ_KHZ)
}
