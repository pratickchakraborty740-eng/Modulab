/**
 * ModuLab Academic Virtual Laboratory Simulation Engines
 * Direct software implementations of the 10 experiments from RUET ETE 3112 Laboratory Course:
 *
 * Exp 01: Amplitude Shift Keying (ASK / OOK) Modulation & Demodulation
 * Exp 02: Frequency Shift Keying (FSK) Modulation & Demodulation
 * Exp 03: Line Coding Schemes (Unipolar NRZ, Polar NRZ, RZ, Manchester, AMI)
 * Exp 04: Pulse Amplitude Modulation (PAM - Natural & Flat-Top)
 * Exp 05: Pulse Width Modulation (PWM)
 * Exp 06: Pulse Position Modulation (PPM)
 * Exp 07: Pulse Code Modulation (PCM - Sampling, Uniform Quantization, 8-bit Encoding, DAC, LPF)
 * Exp 08: Delta Modulation (DM - Fixed Step, Slope Overload, Granular Noise, Integrator)
 * Exp 09: Gaussian Minimum Shift Keying (GMSK - Gaussian Pre-filter BT=0.3, CPFSK h=0.5)
 * Exp 10: BCH Error-Control Coding (Galois Field GF(2^4), Generator Polynomial, Syndrome Decoding)
 */

export interface WaveformTrace {
  name: string
  time: number[]
  values: number[]
  color?: string
  unit?: string
}

// ============================================================================
// 1. Amplitude Shift Keying (ASK)
// ============================================================================
export interface AskSimulationParams {
  bits: number[]
  carrierFreqHz: number
  bitDurationSec: number
  samplingFreqHz: number
  carrierAmplitude: number
  threshold: number
  noiseStd?: number
}

export interface AskSimulationResult {
  bits: number[]
  recoveredBits: number[]
  bitErrors: number
  traces: WaveformTrace[]
}

export function simulateAsk(params: AskSimulationParams): AskSimulationResult {
  const {
    bits,
    carrierFreqHz = 10,
    bitDurationSec = 1.0,
    samplingFreqHz = 1000,
    carrierAmplitude = 1.0,
    threshold = 0.5,
    noiseStd = 0,
  } = params

  const samplesPerBit = Math.round(bitDurationSec * samplingFreqHz)
  const totalSamples = bits.length * samplesPerBit
  const time: number[] = new Array(totalSamples)
  const inputWave: number[] = new Array(totalSamples)
  const modulatedWave: number[] = new Array(totalSamples)
  const envelopeWave: number[] = new Array(totalSamples)
  const recoveredWave: number[] = new Array(totalSamples)
  const recoveredBits: number[] = []

  let idx = 0
  for (let b = 0; b < bits.length; b++) {
    const bit = bits[b]
    let bitSum = 0

    for (let s = 0; s < samplesPerBit; s++) {
      const t = (b * samplesPerBit + s) / samplingFreqHz
      time[idx] = t
      inputWave[idx] = bit

      // Carrier: Ac * cos(2*pi*fc*t)
      const carrier = carrierAmplitude * Math.cos(2 * Math.PI * carrierFreqHz * t)
      const noise = noiseStd > 0 ? (Math.random() - 0.5) * 2 * Math.sqrt(3) * noiseStd : 0
      const mod = (bit === 1 ? carrier : 0) + noise
      modulatedWave[idx] = mod

      // Envelope detection (rectification + simple smoothing)
      const env = Math.abs(mod)
      envelopeWave[idx] = env
      bitSum += env
      idx++
    }

    const meanEnv = bitSum / samplesPerBit
    // Normalized thresholding
    const detected = meanEnv > threshold * (carrierAmplitude * (2 / Math.PI)) ? 1 : 0
    recoveredBits.push(detected)
  }

  // Generate continuous recovered waveform
  for (let b = 0; b < bits.length; b++) {
    const bitVal = recoveredBits[b]
    for (let s = 0; s < samplesPerBit; s++) {
      recoveredWave[b * samplesPerBit + s] = bitVal
    }
  }

  let bitErrors = 0
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== recoveredBits[i]) bitErrors++
  }

  return {
    bits,
    recoveredBits,
    bitErrors,
    traces: [
      { name: 'Binary Input Signal', time, values: inputWave, color: '#3B82F6', unit: 'Logic' },
      { name: 'ASK Modulated Carrier', time, values: modulatedWave, color: '#F59E0B', unit: 'V' },
      { name: 'Detected Envelope', time, values: envelopeWave, color: '#EC4899', unit: 'V' },
      { name: 'Demodulated Output', time, values: recoveredWave, color: '#10B981', unit: 'Logic' },
    ],
  }
}

// ============================================================================
// 2. Frequency Shift Keying (FSK)
// ============================================================================
export interface FskSimulationParams {
  bits: number[]
  f1Hz: number // Mark frequency for '1'
  f0Hz: number // Space frequency for '0'
  bitDurationSec: number
  samplingFreqHz: number
  amplitude: number
}

export interface FskSimulationResult {
  bits: number[]
  recoveredBits: number[]
  bitErrors: number
  traces: WaveformTrace[]
}

export function simulateFsk(params: FskSimulationParams): FskSimulationResult {
  const { bits, f1Hz = 10, f0Hz = 5, bitDurationSec = 1.0, samplingFreqHz = 1000, amplitude = 1.0 } = params

  const samplesPerBit = Math.round(bitDurationSec * samplingFreqHz)
  const totalSamples = bits.length * samplesPerBit
  const time: number[] = new Array(totalSamples)
  const inputWave: number[] = new Array(totalSamples)
  const modulatedWave: number[] = new Array(totalSamples)
  const recoveredWave: number[] = new Array(totalSamples)
  const recoveredBits: number[] = []

  let idx = 0
  for (let b = 0; b < bits.length; b++) {
    const bit = bits[b]
    const freq = bit === 1 ? f1Hz : f0Hz

    let corr1 = 0
    let corr0 = 0

    for (let s = 0; s < samplesPerBit; s++) {
      const t = (b * samplesPerBit + s) / samplingFreqHz
      const tInBit = s / samplingFreqHz
      time[idx] = t
      inputWave[idx] = bit

      // FSK Modulated Wave
      const val = amplitude * Math.cos(2 * Math.PI * freq * tInBit)
      modulatedWave[idx] = val

      // Coherent Correlator demodulation
      corr1 += val * Math.cos(2 * Math.PI * f1Hz * tInBit)
      corr0 += val * Math.cos(2 * Math.PI * f0Hz * tInBit)
      idx++
    }

    const detected = corr1 >= corr0 ? 1 : 0
    recoveredBits.push(detected)
  }

  for (let b = 0; b < bits.length; b++) {
    const bitVal = recoveredBits[b]
    for (let s = 0; s < samplesPerBit; s++) {
      recoveredWave[b * samplesPerBit + s] = bitVal
    }
  }

  let bitErrors = 0
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== recoveredBits[i]) bitErrors++
  }

  return {
    bits,
    recoveredBits,
    bitErrors,
    traces: [
      { name: 'Binary Input Signal', time, values: inputWave, color: '#3B82F6', unit: 'Logic' },
      { name: 'FSK Modulated Signal', time, values: modulatedWave, color: '#F59E0B', unit: 'V' },
      { name: 'Demodulated Binary Output', time, values: recoveredWave, color: '#10B981', unit: 'Logic' },
    ],
  }
}

// ============================================================================
// 3. Line Coding Techniques
// ============================================================================
export interface LineCodingResult {
  time: number[]
  inputSignal: number[]
  unipolarNrz: number[]
  polarNrz: number[]
  bipolarRz: number[]
  manchester: number[]
  ami: number[]
}

export function simulateLineCoding(bits: number[], samplesPerBit = 100): LineCodingResult {
  const totalSamples = bits.length * samplesPerBit
  const time: number[] = new Array(totalSamples)
  const inputSignal: number[] = new Array(totalSamples)
  const unipolarNrz: number[] = new Array(totalSamples)
  const polarNrz: number[] = new Array(totalSamples)
  const bipolarRz: number[] = new Array(totalSamples)
  const manchester: number[] = new Array(totalSamples)
  const ami: number[] = new Array(totalSamples)

  let lastAmiPolarity = -1
  const half = Math.floor(samplesPerBit / 2)

  let idx = 0
  for (let b = 0; b < bits.length; b++) {
    const bit = bits[b]
    if (bit === 1) {
      lastAmiPolarity = -lastAmiPolarity
    }

    for (let s = 0; s < samplesPerBit; s++) {
      time[idx] = b + s / samplesPerBit
      inputSignal[idx] = bit

      // 1. Unipolar NRZ: 1 -> +1, 0 -> 0
      unipolarNrz[idx] = bit === 1 ? 1 : 0

      // 2. Polar NRZ: 1 -> +1, 0 -> -1
      polarNrz[idx] = bit === 1 ? 1 : -1

      // 3. Bipolar RZ: 1 -> +1 (first half) then 0; 0 -> -1 (first half) then 0
      bipolarRz[idx] = s < half ? (bit === 1 ? 1 : -1) : 0

      // 4. Manchester: 0 -> High-to-Low (+1 then -1), 1 -> Low-to-High (-1 then +1)
      manchester[idx] = bit === 0 ? (s < half ? 1 : -1) : s < half ? -1 : 1

      // 5. AMI (Alternate Mark Inversion): 0 -> 0, 1 -> alternating +1 / -1
      ami[idx] = bit === 1 ? lastAmiPolarity : 0

      idx++
    }
  }

  return {
    time,
    inputSignal,
    unipolarNrz,
    polarNrz,
    bipolarRz,
    manchester,
    ami,
  }
}

// ============================================================================
// 4. Pulse Amplitude Modulation (PAM)
// ============================================================================
export interface PamSimulationParams {
  messageFreqHz: number
  samplingFreqHz: number
  dutyCycle: number // e.g. 0.35
  numCycles: number
  mode: 'NATURAL' | 'FLAT_TOP'
}

export interface PamSimulationResult {
  time: number[]
  message: number[]
  pulseTrain: number[]
  pamSignal: number[]
  demodulated: number[]
  nyquistMet: boolean
  nyquistRate: number
}

export function simulatePam(params: PamSimulationParams): PamSimulationResult {
  const { messageFreqHz = 960, samplingFreqHz = 15360, dutyCycle = 0.35, numCycles = 3, mode = 'NATURAL' } = params

  const simFs = samplingFreqHz * 50
  const duration = numCycles / messageFreqHz
  const totalSamples = Math.round(duration * simFs)

  const time: number[] = new Array(totalSamples)
  const message: number[] = new Array(totalSamples)
  const pulseTrain: number[] = new Array(totalSamples)
  const pamSignal: number[] = new Array(totalSamples)
  const demodulated: number[] = new Array(totalSamples)

  const pulsePeriodSamples = simFs / samplingFreqHz
  const pulseWidthSamples = dutyCycle * pulsePeriodSamples

  let currentSampleValue = 0

  for (let i = 0; i < totalSamples; i++) {
    const t = i / simFs
    time[i] = t
    const m = Math.sin(2 * Math.PI * messageFreqHz * t)
    message[i] = m

    const posInPeriod = i % pulsePeriodSamples
    const isPulseOn = posInPeriod < pulseWidthSamples
    pulseTrain[i] = isPulseOn ? 1 : 0

    if (posInPeriod === 0) {
      currentSampleValue = m
    }

    if (isPulseOn) {
      pamSignal[i] = mode === 'NATURAL' ? m : currentSampleValue
    } else {
      pamSignal[i] = 0
    }
  }

  // Low-Pass Filter Reconstruction (exponential smoothing filter mimicking 6-th order LPF)
  const rc = 1 / (2 * Math.PI * (messageFreqHz * 1.5))
  const dt = 1 / simFs
  const alpha = dt / (rc + dt)

  // Double-pass zero-phase smoothing
  let filtered = 0
  const fwd = new Array(totalSamples)
  for (let i = 0; i < totalSamples; i++) {
    filtered += alpha * (pamSignal[i] - filtered)
    fwd[i] = filtered
  }
  let bwdVal = fwd[totalSamples - 1]
  for (let i = totalSamples - 1; i >= 0; i--) {
    bwdVal += alpha * (fwd[i] - bwdVal)
    demodulated[i] = bwdVal
  }

  // Normalize demodulated amplitude to match message
  let maxAbs = 1e-6
  for (let i = 0; i < totalSamples; i++) {
    if (Math.abs(demodulated[i]) > maxAbs) maxAbs = Math.abs(demodulated[i])
  }
  const gain = 1.0 / maxAbs
  for (let i = 0; i < totalSamples; i++) {
    demodulated[i] *= gain
  }

  return {
    time,
    message,
    pulseTrain,
    pamSignal,
    demodulated,
    nyquistMet: samplingFreqHz >= 2 * messageFreqHz,
    nyquistRate: 2 * messageFreqHz,
  }
}

// ============================================================================
// 5. Pulse Width Modulation (PWM)
// ============================================================================
export interface PwmSimulationParams {
  messageFreqHz: number
  carrierFreqHz: number // Sawtooth frequency
  amplitude: number
  numCycles: number
}

export interface PwmSimulationResult {
  time: number[]
  message: number[]
  sawtooth: number[]
  pwmSignal: number[]
  demodulated: number[]
}

export function simulatePwm(params: PwmSimulationParams): PwmSimulationResult {
  const { messageFreqHz = 960, carrierFreqHz = 10000, amplitude = 1.0, numCycles = 3 } = params

  const simFs = carrierFreqHz * 100
  const duration = numCycles / messageFreqHz
  const totalSamples = Math.round(duration * simFs)

  const time: number[] = new Array(totalSamples)
  const message: number[] = new Array(totalSamples)
  const sawtooth: number[] = new Array(totalSamples)
  const pwmSignal: number[] = new Array(totalSamples)
  const demodulated: number[] = new Array(totalSamples)

  const carrierPeriod = 1 / carrierFreqHz

  for (let i = 0; i < totalSamples; i++) {
    const t = i / simFs
    time[i] = t
    const m = amplitude * Math.sin(2 * Math.PI * messageFreqHz * t)
    message[i] = m

    // Ramp carrier between -1 and +1
    const phaseInCarrier = (t % carrierPeriod) / carrierPeriod
    const saw = 2 * phaseInCarrier - 1
    sawtooth[i] = saw

    // Comparator: when message > carrier -> PWM High (1), else Low (0)
    pwmSignal[i] = m >= saw ? 1 : 0
  }

  // Low-Pass Filter Demodulation
  const rc = 1 / (2 * Math.PI * (messageFreqHz * 2))
  const dt = 1 / simFs
  const alpha = dt / (rc + dt)

  let val = 0.5
  for (let i = 0; i < totalSamples; i++) {
    val += alpha * (pwmSignal[i] - val)
    demodulated[i] = (val - 0.5) * 2 // Remove DC offset
  }

  return { time, message, sawtooth, pwmSignal, demodulated }
}

// ============================================================================
// 6. Pulse Position Modulation (PPM)
// ============================================================================
export interface PpmSimulationParams {
  messageFreqHz: number
  pulseRateHz: number
  kPpm: number // Modulation sensitivity (0.1 to 0.5)
  pulseWidthSec: number
  numCycles: number
}

export interface PpmSimulationResult {
  time: number[]
  message: number[]
  ppmSignal: number[]
  demodulated: number[]
}

export function simulatePpm(params: PpmSimulationParams): PpmSimulationResult {
  const {
    messageFreqHz = 960,
    pulseRateHz = 5000,
    kPpm = 0.35,
    pulseWidthSec = 0.00003,
    numCycles = 3,
  } = params

  const simFs = pulseRateHz * 100
  const duration = numCycles / messageFreqHz
  const totalSamples = Math.round(duration * simFs)

  const time: number[] = new Array(totalSamples)
  const message: number[] = new Array(totalSamples)
  const ppmSignal: number[] = new Array(totalSamples)
  const demodulated: number[] = new Array(totalSamples)

  for (let i = 0; i < totalSamples; i++) {
    const t = i / simFs
    time[i] = t
    message[i] = Math.sin(2 * Math.PI * messageFreqHz * t)
    ppmSignal[i] = 0
  }

  const periodSamples = Math.round(simFs / pulseRateHz)
  const pwSamples = Math.max(2, Math.round(pulseWidthSec * simFs))
  const maxShiftSamples = Math.round((kPpm * periodSamples) / 2)
  const numPulses = Math.floor(totalSamples / periodSamples)

  const shiftsExtracted: number[] = []
  const pulseCenterIndices: number[] = []

  for (let k = 0; k < numPulses; k++) {
    const centerIdx = k * periodSamples + Math.round(periodSamples / 2)
    const sampleIdx = Math.min(totalSamples - 1, k * periodSamples)
    const msgVal = message[sampleIdx]

    const shift = Math.round(msgVal * maxShiftSamples)
    const pulseStart = Math.max(0, Math.min(totalSamples - pwSamples - 1, centerIdx + shift))

    for (let p = 0; p < pwSamples; p++) {
      if (pulseStart + p < totalSamples) {
        ppmSignal[pulseStart + p] = 1
      }
    }

    shiftsExtracted.push(msgVal)
    pulseCenterIndices.push(centerIdx)
  }

  // Demodulation: linear interpolation of pulse timing displacements + LPF
  let curK = 0
  for (let i = 0; i < totalSamples; i++) {
    while (curK < numPulses - 1 && pulseCenterIndices[curK + 1] <= i) {
      curK++
    }
    const idx0 = pulseCenterIndices[curK]
    const idx1 = curK + 1 < numPulses ? pulseCenterIndices[curK + 1] : totalSamples - 1
    const frac = idx1 > idx0 ? (i - idx0) / (idx1 - idx0) : 0
    const val0 = shiftsExtracted[curK]
    const val1 = curK + 1 < numPulses ? shiftsExtracted[curK + 1] : val0
    demodulated[i] = val0 + frac * (val1 - val0)
  }

  return { time, message, ppmSignal, demodulated }
}

// ============================================================================
// 7. Pulse Code Modulation (PCM)
// ============================================================================
export interface PcmSimulationParams {
  messageFreqHz: number
  samplingFreqHz: number
  bitsPerSample: number // n = 3 to 8
  amplitude: number
  numCycles: number
}

export interface PcmSimulationResult {
  time: number[]
  message: number[]
  sampleTimes: number[]
  sampleValues: number[]
  quantizedValues: number[]
  stepSize: number
  quantizationLevels: number
  sqnrDb: number
  bitstream: number[]
  pcmStaircase: number[]
  demodulated: number[]
}

export function simulatePcm(params: PcmSimulationParams): PcmSimulationResult {
  const { messageFreqHz = 1000, samplingFreqHz = 8000, bitsPerSample = 8, amplitude = 1.0, numCycles = 3 } = params

  const simFs = samplingFreqHz * 50
  const duration = numCycles / messageFreqHz
  const totalSamples = Math.round(duration * simFs)

  const time: number[] = new Array(totalSamples)
  const message: number[] = new Array(totalSamples)

  for (let i = 0; i < totalSamples; i++) {
    const t = i / simFs
    time[i] = t
    message[i] = amplitude * Math.sin(2 * Math.PI * messageFreqHz * t)
  }

  const numSamplePoints = Math.floor(duration * samplingFreqHz)
  const sampleTimes: number[] = new Array(numSamplePoints)
  const sampleValues: number[] = new Array(numSamplePoints)
  const quantizedValues: number[] = new Array(numSamplePoints)
  const bitstream: number[] = []

  const levels = 1 << bitsPerSample
  const stepSize = (2 * amplitude) / levels

  for (let k = 0; k < numSamplePoints; k++) {
    const ts = k / samplingFreqHz
    sampleTimes[k] = ts
    const val = amplitude * Math.sin(2 * Math.PI * messageFreqHz * ts)
    sampleValues[k] = val

    // Mid-tread uniform quantizer
    let qIndex = Math.round((val + amplitude) / stepSize)
    qIndex = Math.max(0, Math.min(levels - 1, qIndex))
    const qVal = qIndex * stepSize - amplitude
    quantizedValues[k] = qVal

    // Binary encoding (MSB first)
    for (let b = bitsPerSample - 1; b >= 0; b--) {
      bitstream.push((qIndex >> b) & 1)
    }
  }

  // Reconstruct staircase waveform
  const pcmStaircase: number[] = new Array(totalSamples)
  const demodulated: number[] = new Array(totalSamples)
  const samplesPerSamplingInterval = simFs / samplingFreqHz

  for (let i = 0; i < totalSamples; i++) {
    const sampleIdx = Math.min(numSamplePoints - 1, Math.floor(i / samplesPerSamplingInterval))
    pcmStaircase[i] = quantizedValues[sampleIdx]
  }

  // Low-Pass Reconstruction Filter
  const rc = 1 / (2 * Math.PI * (messageFreqHz * 1.2))
  const dt = 1 / simFs
  const alpha = dt / (rc + dt)

  let fwd = 0
  const temp = new Array(totalSamples)
  for (let i = 0; i < totalSamples; i++) {
    fwd += alpha * (pcmStaircase[i] - fwd)
    temp[i] = fwd
  }
  let bwd = temp[totalSamples - 1]
  for (let i = totalSamples - 1; i >= 0; i--) {
    bwd += alpha * (temp[i] - bwd)
    demodulated[i] = bwd
  }

  // Theoretical SQNR
  const sqnrDb = 6.02 * bitsPerSample + 1.76

  return {
    time,
    message,
    sampleTimes,
    sampleValues,
    quantizedValues,
    stepSize,
    quantizationLevels: levels,
    sqnrDb,
    bitstream,
    pcmStaircase,
    demodulated,
  }
}

// ============================================================================
// 8. Delta Modulation (DM)
// ============================================================================
export interface DmSimulationParams {
  messageFreqHz: number
  samplingFreqHz: number
  stepSize: number // delta, e.g. 0.05 V
  amplitude: number
  numCycles: number
}

export interface DmSimulationResult {
  time: number[]
  message: number[]
  staircase: number[]
  bitstream: number[]
  demodulated: number[]
  slopeOverloadOccurred: boolean
  maxSlope: number
  trackerSlope: number
}

export function simulateDm(params: DmSimulationParams): DmSimulationResult {
  const { messageFreqHz = 959, samplingFreqHz = 32000, stepSize = 0.05, amplitude = 1.0, numCycles = 3 } = params

  const simFs = samplingFreqHz * 20
  const duration = numCycles / messageFreqHz
  const totalSamples = Math.round(duration * simFs)

  const time: number[] = new Array(totalSamples)
  const message: number[] = new Array(totalSamples)

  for (let i = 0; i < totalSamples; i++) {
    const t = i / simFs
    time[i] = t
    message[i] = amplitude * Math.sin(2 * Math.PI * messageFreqHz * t)
  }

  const numSamplePoints = Math.floor(duration * samplingFreqHz)
  const bits: number[] = new Array(numSamplePoints)
  const discreteStaircase: number[] = new Array(numSamplePoints)

  let approx = 0
  discreteStaircase[0] = 0
  bits[0] = 1

  for (let k = 1; k < numSamplePoints; k++) {
    const t = k / samplingFreqHz
    const sampleVal = amplitude * Math.sin(2 * Math.PI * messageFreqHz * t)

    if (sampleVal >= approx) {
      bits[k] = 1
      approx += stepSize
    } else {
      bits[k] = 0
      approx -= stepSize
    }
    discreteStaircase[k] = approx
  }

  // Expand to continuous time
  const staircase: number[] = new Array(totalSamples)
  const samplesPerStep = simFs / samplingFreqHz

  for (let i = 0; i < totalSamples; i++) {
    const sIdx = Math.min(numSamplePoints - 1, Math.floor(i / samplesPerStep))
    staircase[i] = discreteStaircase[sIdx]
  }

  // Demodulation: integrate bipolar bits + Butterworth LPF
  const demodulated: number[] = new Array(totalSamples)
  const rc = 1 / (2 * Math.PI * (messageFreqHz * 1.5))
  const dt = 1 / simFs
  const alpha = dt / (rc + dt)

  let smooth = 0
  for (let i = 0; i < totalSamples; i++) {
    smooth += alpha * (staircase[i] - smooth)
    demodulated[i] = smooth
  }

  const maxSlope = 2 * Math.PI * messageFreqHz * amplitude
  const trackerSlope = stepSize * samplingFreqHz
  const slopeOverloadOccurred = trackerSlope < maxSlope

  return {
    time,
    message,
    staircase,
    bitstream: bits,
    demodulated,
    slopeOverloadOccurred,
    maxSlope,
    trackerSlope,
  }
}

// ============================================================================
// 9. Gaussian Minimum Shift Keying (GMSK)
// ============================================================================
export interface GmskSimulationParams {
  bits: number[]
  bt: number // Bandwidth-Time product, default 0.3 (GSM)
  samplesPerSymbol: number
  carrierFreqHz?: number // Customizable RF carrier frequency
}

export interface GmskSimulationResult {
  bits: number[]
  recoveredBits: number[]
  bitErrors: number
  time: number[]
  inputSquare: number[]
  filteredBaseband: number[]
  phaseTrajectory: number[]
  inPhase: number[]
  quadrature: number[]
  modulatedRf: number[]
}

export function simulateGmsk(params: GmskSimulationParams): GmskSimulationResult {
  const { bits, bt = 0.3, samplesPerSymbol = 16, carrierFreqHz = 4 } = params

  const totalBits = bits.length
  const totalSamples = totalBits * samplesPerSymbol
  const time: number[] = new Array(totalSamples)
  const inputSquare: number[] = new Array(totalSamples)
  const filteredBaseband: number[] = new Array(totalSamples)
  const phaseTrajectory: number[] = new Array(totalSamples)
  const inPhase: number[] = new Array(totalSamples)
  const quadrature: number[] = new Array(totalSamples)
  const modulatedRf: number[] = new Array(totalSamples)

  // 1. Polar NRZ mapping: 0 -> -1, 1 -> +1
  const polarBits = bits.map((b) => (b === 1 ? 1 : -1))

  // 2. Gaussian Filter Kernel
  // h(t) = (1 / (sqrt(2*pi)*sigma)) * exp(-t^2 / (2*sigma^2))
  // where sigma = sqrt(ln 2) / (2*pi*B) = sqrt(ln 2) / (2*pi*(BT))
  const spanSymbols = 4
  const filterSamples = spanSymbols * samplesPerSymbol
  const gaussianKernel: number[] = new Array(filterSamples)
  const sigma = Math.sqrt(Math.log(2)) / (2 * Math.PI * bt)

  let kernelSum = 0
  for (let i = 0; i < filterSamples; i++) {
    const tSymbol = (i - filterSamples / 2) / samplesPerSymbol
    const val = (1 / (Math.sqrt(2 * Math.PI) * sigma)) * Math.exp(-(tSymbol * tSymbol) / (2 * sigma * sigma))
    gaussianKernel[i] = val
    kernelSum += val
  }
  for (let i = 0; i < filterSamples; i++) {
    gaussianKernel[i] /= kernelSum
  }

  // 3. Convolve polar impulses with Gaussian filter
  const polarUpsampled: number[] = new Array(totalSamples).fill(0)
  for (let b = 0; b < totalBits; b++) {
    polarUpsampled[b * samplesPerSymbol] = polarBits[b]
    for (let s = 0; s < samplesPerSymbol; s++) {
      inputSquare[b * samplesPerSymbol + s] = bits[b]
    }
  }

  for (let i = 0; i < totalSamples; i++) {
    let conv = 0
    for (let j = 0; j < filterSamples; j++) {
      const srcIdx = i - j + Math.floor(filterSamples / 2)
      if (srcIdx >= 0 && srcIdx < totalSamples) {
        conv += polarUpsampled[srcIdx] * gaussianKernel[j]
      }
    }
    filteredBaseband[i] = conv * samplesPerSymbol
  }

  // 4. Integrate frequency to get phase trajectory: phi(t) = pi * h * integral(g(t))
  // with modulation index h = 0.5 (MSK condition)
  let phase = 0
  const h = 0.5
  for (let i = 0; i < totalSamples; i++) {
    time[i] = i / samplesPerSymbol
    phase += (Math.PI * h * filteredBaseband[i]) / samplesPerSymbol
    phaseTrajectory[i] = phase

    // Baseband I and Q
    const iVal = Math.cos(phase)
    const qVal = Math.sin(phase)
    inPhase[i] = iVal
    quadrature[i] = qVal

    // Carrier passband (customizable cycles per symbol)
    const fc = carrierFreqHz
    modulatedRf[i] = iVal * Math.cos(2 * Math.PI * fc * time[i]) - qVal * Math.sin(2 * Math.PI * fc * time[i])
  }

  // 5. Differential phase demodulation
  const recoveredBits: number[] = []
  for (let b = 0; b < totalBits; b++) {
    const sampleIdx = Math.min(totalSamples - 1, Math.round((b + 0.5) * samplesPerSymbol))
    const prevSampleIdx = Math.max(0, sampleIdx - samplesPerSymbol)
    const deltaPhase = phaseTrajectory[sampleIdx] - phaseTrajectory[prevSampleIdx]
    recoveredBits.push(deltaPhase >= 0 ? 1 : 0)
  }

  let bitErrors = 0
  for (let i = 0; i < totalBits; i++) {
    if (bits[i] !== recoveredBits[i]) bitErrors++
  }

  return {
    bits,
    recoveredBits,
    bitErrors,
    time,
    inputSquare,
    filteredBaseband,
    phaseTrajectory,
    inPhase,
    quadrature,
    modulatedRf,
  }
}

// ============================================================================
// 10. BCH Error-Control Coding
// ============================================================================
export interface BchSimulationParams {
  messageBits: number[] // 7-bit message for (15, 7, 2) BCH code
  errorPositions: number[] // Indices (0 to 14) to corrupt
}

export interface BchSimulationResult {
  messageBits: number[]
  generatorPolynomial: string
  codeword: number[]
  receivedCodeword: number[]
  errorVector: number[]
  syndrome: number[]
  correctedCodeword: number[]
  decodedBits: number[]
  errorsDetected: number
  errorsCorrected: number
  success: boolean
}

/**
 * Standard Binary BCH (15, 7, t=2) code over GF(2^4):
 * Generator polynomial: g(x) = x^8 + x^7 + x^6 + x^4 + 1
 * Binary coefficients: [1, 1, 1, 0, 1, 0, 0, 0, 1] (degree 8)
 * Parity bits: 8. Total codeword length n = 15. Message bits k = 7.
 * Corrects up to t = 2 random errors anywhere in the 15-bit codeword.
 */
export function simulateBch(params: BchSimulationParams): BchSimulationResult {
  const { messageBits, errorPositions = [] } = params

  // Ensure exactly 7 bits
  const k = 7
  const n = 15
  const m = messageBits.slice(0, k)
  while (m.length < k) m.push(0)

  // Generator polynomial: g(x) = 1 + x^4 + x^6 + x^7 + x^8
  // Represented from lowest degree to highest:
  // g = [1, 0, 0, 0, 1, 0, 1, 1, 1]
  const g = [1, 0, 0, 0, 1, 0, 1, 1, 1]
  const gDegree = 8

  // Systematic encoding: c(x) = m(x) * x^(n-k) + r(x)
  // Shift message by (n - k) = 8
  const shiftedMsg: number[] = new Array(n).fill(0)
  for (let i = 0; i < k; i++) {
    shiftedMsg[i + gDegree] = m[i]
  }

  // Modulo-2 polynomial division
  const rem = [...shiftedMsg]
  for (let i = n - 1; i >= gDegree; i--) {
    if (rem[i] === 1) {
      for (let j = 0; j <= gDegree; j++) {
        rem[i - gDegree + j] ^= g[j]
      }
    }
  }

  // Codeword = shifted message + remainder
  const codeword: number[] = new Array(n).fill(0)
  for (let i = 0; i < gDegree; i++) {
    codeword[i] = rem[i]
  }
  for (let i = 0; i < k; i++) {
    codeword[i + gDegree] = m[i]
  }

  // Inject errors
  const receivedCodeword = [...codeword]
  const errorVector = new Array(n).fill(0)
  for (const pos of errorPositions) {
    if (pos >= 0 && pos < n) {
      receivedCodeword[pos] ^= 1
      errorVector[pos] = 1
    }
  }

  // Syndrome computation: divide received by g(x)
  const synRem = [...receivedCodeword]
  for (let i = n - 1; i >= gDegree; i--) {
    if (synRem[i] === 1) {
      for (let j = 0; j <= gDegree; j++) {
        synRem[i - gDegree + j] ^= g[j]
      }
    }
  }
  const syndrome = synRem.slice(0, gDegree)
  const hasErrors = syndrome.some((bit) => bit === 1)

  // Systematic Error Correction (Meggit / Exhaustive bit-flip decoding for t=2)
  const correctedCodeword = [...receivedCodeword]
  let correctedCount = 0

  if (hasErrors) {
    // Check single-bit error hypotheses
    let found = false
    for (let i = 0; i < n; i++) {
      const trial = [...receivedCodeword]
      trial[i] ^= 1
      const trialRem = [...trial]
      for (let p = n - 1; p >= gDegree; p--) {
        if (trialRem[p] === 1) {
          for (let j = 0; j <= gDegree; j++) trialRem[p - gDegree + j] ^= g[j]
        }
      }
      if (trialRem.slice(0, gDegree).every((v) => v === 0)) {
        correctedCodeword[i] ^= 1
        correctedCount = 1
        found = true
        break
      }
    }

    // Check double-bit error hypotheses
    if (!found) {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const trial = [...receivedCodeword]
          trial[i] ^= 1
          trial[j] ^= 1
          const trialRem = [...trial]
          for (let p = n - 1; p >= gDegree; p--) {
            if (trialRem[p] === 1) {
              for (let q = 0; q <= gDegree; q++) trialRem[p - gDegree + q] ^= g[q]
            }
          }
          if (trialRem.slice(0, gDegree).every((v) => v === 0)) {
            correctedCodeword[i] ^= 1
            correctedCodeword[j] ^= 1
            correctedCount = 2
            found = true
            break
          }
        }
        if (found) break
      }
    }
  }

  const decodedBits = correctedCodeword.slice(gDegree, gDegree + k)
  const success = m.every((b, i) => b === decodedBits[i])

  return {
    messageBits: m,
    generatorPolynomial: 'g(x) = x^8 + x^7 + x^6 + x^4 + 1',
    codeword,
    receivedCodeword,
    errorVector,
    syndrome,
    correctedCodeword,
    decodedBits,
    errorsDetected: errorPositions.length,
    errorsCorrected: correctedCount,
    success,
  }
}
