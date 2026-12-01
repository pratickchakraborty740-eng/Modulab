import { describe, it, expect } from 'vitest'
import {
  simulateAsk,
  simulateFsk,
  simulateLineCoding,
  simulatePam,
  simulatePwm,
  simulatePpm,
  simulatePcm,
  simulateDm,
  simulateGmsk,
  simulateBch,
} from './academicSimulations'

describe('Academic Simulation Engines (Experiments 1 to 10)', () => {
  it('Exp 1: ASK simulation modulates and demodulates correctly without noise', () => {
    const bits = [1, 1, 0, 1, 0, 0, 1, 0, 0, 1]
    const res = simulateAsk({
      bits,
      carrierFreqHz: 10,
      bitDurationSec: 0.1,
      samplingFreqHz: 1000,
      carrierAmplitude: 1.0,
      threshold: 0.5,
    })
    expect(res.recoveredBits).toEqual(bits)
    expect(res.bitErrors).toBe(0)
    expect(res.traces.length).toBe(4)
  })

  it('Exp 2: FSK simulation differentiates Mark and Space frequencies', () => {
    const bits = [1, 1, 0, 1, 0, 0, 1, 0, 0, 1]
    const res = simulateFsk({
      bits,
      f1Hz: 20,
      f0Hz: 10,
      bitDurationSec: 0.1,
      samplingFreqHz: 1000,
      amplitude: 1.0,
    })
    expect(res.recoveredBits).toEqual(bits)
    expect(res.bitErrors).toBe(0)
    expect(res.traces.length).toBe(3)
  })

  it('Exp 3: Line Coding generates Unipolar, Polar, RZ, Manchester, and AMI', () => {
    const bits = [0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0]
    const res = simulateLineCoding(bits, 50)
    expect(res.time.length).toBe(bits.length * 50)
    expect(res.unipolarNrz.length).toBe(res.time.length)
    expect(res.polarNrz.length).toBe(res.time.length)
    expect(res.bipolarRz.length).toBe(res.time.length)
    expect(res.manchester.length).toBe(res.time.length)
    expect(res.ami.length).toBe(res.time.length)
  })

  it('Exp 4: PAM verifies Nyquist criterion and message sampling', () => {
    const res = simulatePam({
      messageFreqHz: 500,
      samplingFreqHz: 8000,
      dutyCycle: 0.35,
      numCycles: 2,
      mode: 'NATURAL',
    })
    expect(res.nyquistMet).toBe(true)
    expect(res.message.length).toBeGreaterThan(0)
    expect(res.pamSignal.length).toBe(res.message.length)
    expect(res.demodulated.length).toBe(res.message.length)
  })

  it('Exp 5: PWM generates duty-cycle modulated pulses from sawtooth carrier', () => {
    const res = simulatePwm({
      messageFreqHz: 500,
      carrierFreqHz: 5000,
      amplitude: 0.8,
      numCycles: 2,
    })
    expect(res.pwmSignal.length).toBeGreaterThan(0)
    expect(res.demodulated.length).toBe(res.message.length)
  })

  it('Exp 6: PPM modulates pulse positions based on message amplitude', () => {
    const res = simulatePpm({
      messageFreqHz: 500,
      pulseRateHz: 4000,
      kPpm: 0.3,
      pulseWidthSec: 0.00002,
      numCycles: 2,
    })
    expect(res.ppmSignal.length).toBeGreaterThan(0)
    expect(res.demodulated.length).toBe(res.message.length)
  })

  it('Exp 7: PCM computes quantization levels and SQNR correctly', () => {
    const res = simulatePcm({
      messageFreqHz: 1000,
      samplingFreqHz: 8000,
      bitsPerSample: 8,
      amplitude: 1.0,
      numCycles: 2,
    })
    expect(res.quantizationLevels).toBe(256)
    expect(res.sqnrDb).toBeCloseTo(49.92, 1)
    expect(res.bitstream.length).toBe(res.sampleValues.length * 8)
  })

  it('Exp 8: DM tracks slope and detects slope overload when step is too small', () => {
    const res = simulateDm({
      messageFreqHz: 1000,
      samplingFreqHz: 10000,
      stepSize: 0.01,
      amplitude: 1.0,
      numCycles: 2,
    })
    // 2 * pi * 1000 * 1 = 6283 V/s. step * fs = 0.01 * 10000 = 100 V/s -> overload
    expect(res.slopeOverloadOccurred).toBe(true)
    expect(res.staircase.length).toBe(res.message.length)
  })

  it('Exp 9: GMSK applies Gaussian smoothing with constant envelope', () => {
    const bits = [1, 0, 1, 1, 0, 0, 1, 0]
    const res = simulateGmsk({
      bits,
      bt: 0.3,
      samplesPerSymbol: 16,
    })
    expect(res.phaseTrajectory.length).toBe(bits.length * 16)
    expect(res.inPhase.length).toBe(res.phaseTrajectory.length)
    expect(res.quadrature.length).toBe(res.phaseTrajectory.length)
    expect(res.recoveredBits.length).toBe(bits.length)
  })

  it('Exp 10: BCH corrects up to 2-bit random errors', () => {
    const message = [1, 0, 1, 1, 0, 0, 1] // 7 bits
    // Test with 2 errors at positions 3 and 10
    const res = simulateBch({
      messageBits: message,
      errorPositions: [3, 10],
    })
    expect(res.errorsDetected).toBe(2)
    expect(res.errorsCorrected).toBe(2)
    expect(res.decodedBits).toEqual(message)
    expect(res.success).toBe(true)
  })
})
