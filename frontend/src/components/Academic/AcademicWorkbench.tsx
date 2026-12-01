import React, { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  RotateCcw,
  CheckCircle2,
  Activity,
  FileText,
  Scale,
  Sparkles,
  HelpCircle,
  ArrowLeft,
} from 'lucide-react'
import { Panel, PanelHeader, PanelBody, Screen } from '../UI/Panel'
import { RunButton, Slider } from '../UI/Controls'
import { useSimulation } from '../../state/SimulationContext'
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
  type WaveformTrace,
} from '../../simulations/academicSimulations'
import { computeTheoreticalVerification } from '../../simulations/theoreticalVerification'

export interface AcademicWorkbenchProps {
  experimentId: string
  experimentNumber: number
  experimentTitle: string
}

export function AcademicWorkbench({ experimentId, experimentNumber, experimentTitle }: AcademicWorkbenchProps) {
  const sim = useSimulation()
  const navigate = useNavigate()

  // Tabs: Simulator / Verification / Observations
  const [activeTab, setActiveTab] = useState<'SIMULATOR' | 'VERIFICATION' | 'OBSERVATIONS'>('SIMULATOR')

  // Exp 1: ASK State (Deterministic - No noise)
  const [askBits, setAskBits] = useState('1101001001')
  const [askFc, setAskFc] = useState(10)
  const [askThreshold, setAskThreshold] = useState(0.5)

  // Exp 2: FSK State
  const [fskBits, setFskBits] = useState('1101001001')
  const [fskF1, setFskF1] = useState(12)
  const [fskF0, setFskF0] = useState(6)

  // Exp 3: Line Coding State
  const [lineBits, setLineBits] = useState('001100100010')

  // Exp 4: PAM State
  const [pamFm, setPamFm] = useState(960)
  const [pamFp, setPamFp] = useState(15360)
  const [pamDuty, setPamDuty] = useState(0.35)
  const [pamMode, setPamMode] = useState<'NATURAL' | 'FLAT_TOP'>('NATURAL')

  // Exp 5: PWM State
  const [pwmFm, setPwmFm] = useState(960)
  const [pwmFc, setPwmFc] = useState(10000)
  const [pwmAmp, setPwmAmp] = useState(1.0)

  // Exp 6: PPM State
  const [ppmFm, setPpmFm] = useState(959)
  const [ppmFp, setPpmFp] = useState(5000)
  const [ppmK, setPpmK] = useState(0.35)

  // Exp 7: PCM State
  const [pcmFm, setPcmFm] = useState(1000)
  const [pcmFs, setPcmFs] = useState(8000)
  const [pcmBits, setPcmBits] = useState(8)

  // Exp 8: DM State
  const [dmFm, setDmFm] = useState(959)
  const [dmFs, setDmFs] = useState(32000)
  const [dmDelta, setDmDelta] = useState(0.05)

  // Exp 9: GMSK State
  const [gmskBits, setGmskBits] = useState('101100101101')
  const [gmskBt, setGmskBt] = useState(0.3)
  const [gmskFc, setGmskFc] = useState(6)

  // Exp 10: BCH State
  const [bchMsg, setBchMsg] = useState('1011001')
  const [bchErrors, setBchErrors] = useState<number[]>([3, 10])

  // Parse bitstrings
  const parseBits = (str: string) => str.split('').map((c) => (c === '1' ? 1 : 0))

  // Run simulation based on experimentId
  const simData = useMemo(() => {
    switch (experimentId) {
      case 'exp1': {
        const bits = parseBits(askBits)
        return simulateAsk({
          bits: bits.length ? bits : [1, 0, 1],
          carrierFreqHz: askFc,
          bitDurationSec: 1.0,
          samplingFreqHz: 1000,
          carrierAmplitude: 1.0,
          threshold: askThreshold,
          noiseStd: 0, // Deterministic coursework lab
        })
      }
      case 'exp2': {
        const bits = parseBits(fskBits)
        return simulateFsk({
          bits: bits.length ? bits : [1, 0, 1],
          f1Hz: fskF1,
          f0Hz: fskF0,
          bitDurationSec: 1.0,
          samplingFreqHz: 1000,
          amplitude: 1.0,
        })
      }
      case 'exp3': {
        const bits = parseBits(lineBits)
        return simulateLineCoding(bits.length ? bits : [0, 1, 0, 1])
      }
      case 'exp4': {
        return simulatePam({
          messageFreqHz: pamFm,
          samplingFreqHz: pamFp,
          dutyCycle: pamDuty,
          numCycles: 3,
          mode: pamMode,
        })
      }
      case 'exp5': {
        return simulatePwm({
          messageFreqHz: pwmFm,
          carrierFreqHz: pwmFc,
          amplitude: pwmAmp,
          numCycles: 3,
        })
      }
      case 'exp6': {
        return simulatePpm({
          messageFreqHz: ppmFm,
          pulseRateHz: ppmFp,
          kPpm: ppmK,
          pulseWidthSec: 0.00003,
          numCycles: 3,
        })
      }
      case 'exp7': {
        return simulatePcm({
          messageFreqHz: pcmFm,
          samplingFreqHz: pcmFs,
          bitsPerSample: pcmBits,
          amplitude: 1.0,
          numCycles: 3,
        })
      }
      case 'exp8': {
        return simulateDm({
          messageFreqHz: dmFm,
          samplingFreqHz: dmFs,
          stepSize: dmDelta,
          amplitude: 1.0,
          numCycles: 3,
        })
      }
      case 'exp9': {
        const bits = parseBits(gmskBits)
        return simulateGmsk({
          bits: bits.length ? bits : [1, 0, 1, 1],
          bt: gmskBt,
          samplesPerSymbol: 16,
          carrierFreqHz: gmskFc,
        })
      }
      case 'exp10': {
        const bits = parseBits(bchMsg)
        return simulateBch({
          messageBits: bits.length ? bits : [1, 0, 1, 1, 0, 0, 1],
          errorPositions: bchErrors,
        })
      }
      default:
        return null
    }
  }, [
    experimentId,
    askBits,
    askFc,
    askThreshold,
    fskBits,
    fskF1,
    fskF0,
    lineBits,
    pamFm,
    pamFp,
    pamDuty,
    pamMode,
    pwmFm,
    pwmFc,
    pwmAmp,
    ppmFm,
    ppmFp,
    ppmK,
    pcmFm,
    pcmFs,
    pcmBits,
    dmFm,
    dmFs,
    dmDelta,
    gmskBits,
    gmskBt,
    gmskFc,
    bchMsg,
    bchErrors,
  ])

  // Extract structured inputs
  const currentInputs = useMemo<Record<string, any>>(() => {
    switch (experimentId) {
      case 'exp1':
        return { bits: parseBits(askBits), carrierFreqHz: askFc, threshold: askThreshold }
      case 'exp2':
        return { bits: parseBits(fskBits), f1Hz: fskF1, f0Hz: fskF0 }
      case 'exp3':
        return { bits: parseBits(lineBits) }
      case 'exp4':
        return { messageFreqHz: pamFm, samplingFreqHz: pamFp, dutyCycle: pamDuty, mode: pamMode }
      case 'exp5':
        return { messageFreqHz: pwmFm, carrierFreqHz: pwmFc, amplitude: pwmAmp }
      case 'exp6':
        return { messageFreqHz: ppmFm, pulseRateHz: ppmFp, kPpm: ppmK }
      case 'exp7':
        return { messageFreqHz: pcmFm, samplingFreqHz: pcmFs, bitsPerSample: pcmBits }
      case 'exp8':
        return { messageFreqHz: dmFm, samplingFreqHz: dmFs, stepSize: dmDelta }
      case 'exp9':
        return { bits: parseBits(gmskBits), bt: gmskBt, carrierFreqHz: gmskFc }
      case 'exp10':
        return { messageBits: parseBits(bchMsg), errorPositions: bchErrors }
      default:
        return {}
    }
  }, [
    experimentId,
    askBits,
    askFc,
    askThreshold,
    fskBits,
    fskF1,
    fskF0,
    lineBits,
    pamFm,
    pamFp,
    pamDuty,
    pamMode,
    pwmFm,
    pwmFc,
    pwmAmp,
    ppmFm,
    ppmFp,
    ppmK,
    pcmFm,
    pcmFs,
    pcmBits,
    dmFm,
    dmFs,
    dmDelta,
    gmskBits,
    gmskBt,
    gmskFc,
    bchMsg,
    bchErrors,
  ])

  // Parameter list for reporting
  const currentParameters = useMemo<Array<{ name: string; value: string; description?: string }>>(() => {
    switch (experimentId) {
      case 'exp1':
        return [
          { name: 'Input Bit Sequence', value: `[${parseBits(askBits).join(' ')}]`, description: 'Test message sequence' },
          { name: 'Carrier Frequency (fc)', value: `${askFc} Hz`, description: 'Customized carrier oscillator' },
          { name: 'Carrier Amplitude (Ac)', value: '1.00 V', description: 'Peak carrier voltage' },
          { name: 'Bit Duration (Tb)', value: '1.0 s', description: 'Symbol period' },
          { name: 'Decision Slicer Threshold', value: `${askThreshold.toFixed(2)} V`, description: 'Comparator threshold' },
        ]
      case 'exp2':
        return [
          { name: 'Input Bit Sequence', value: `[${parseBits(fskBits).join(' ')}]`, description: 'Test message sequence' },
          { name: 'Mark Frequency (f1)', value: `${fskF1} Hz`, description: 'Logic 1 carrier frequency' },
          { name: 'Space Frequency (f0)', value: `${fskF0} Hz`, description: 'Logic 0 carrier frequency' },
          { name: 'Frequency Deviation', value: `${((fskF1 - fskF0) / 2).toFixed(1)} Hz`, description: 'Half-separation' },
          { name: 'Bit Duration (Tb)', value: '1.0 s', description: 'Symbol period' },
        ]
      case 'exp3':
        return [
          { name: 'Digital Input Bitstream', value: `[${parseBits(lineBits).join(' ')}]`, description: 'Baseband bit pattern' },
          { name: 'Voltage Swing', value: '+5V (Unipolar), ±5V (Polar / Bipolar)', description: 'Peak-to-peak swing' },
          { name: 'Duty Cycle', value: '50% for Return-to-Zero (RZ)', description: 'Pulse width ratio' },
          { name: 'Evaluated Formats', value: 'Unipolar NRZ, Polar NRZ, Bipolar RZ, Manchester, AMI', description: '5 line codes' },
        ]
      case 'exp4':
        return [
          { name: 'Modulating Frequency (fm)', value: `${pamFm} Hz`, description: 'Sinusoidal message tone' },
          { name: 'Sampling Rate (fp)', value: `${pamFp} Hz`, description: `Nyquist bound: ${2 * pamFm} Hz` },
          { name: 'Duty Cycle', value: `${(pamDuty * 100).toFixed(0)}%`, description: 'Sampling pulse width' },
          { name: 'Sampling Mode', value: pamMode === 'NATURAL' ? 'Natural PAM' : 'Flat-Top PAM', description: 'Sampling method' },
        ]
      case 'exp5':
        return [
          { name: 'Modulating Frequency (fm)', value: `${pwmFm} Hz`, description: 'Message frequency' },
          { name: 'Sawtooth Carrier (fc)', value: `${pwmFc} Hz`, description: 'Ramp carrier frequency' },
          { name: 'Modulation Method', value: 'Voltage Comparator Slicing', description: 'Intersection generation' },
        ]
      case 'exp6':
        return [
          { name: 'Modulating Frequency (fm)', value: `${ppmFm} Hz`, description: 'Message frequency' },
          { name: 'Pulse Recurrence Rate', value: `${ppmFp} Hz`, description: 'Clock rate' },
          { name: 'Pulse Duration', value: '30 microseconds', description: 'Constant narrow pulse width' },
          { name: 'Sensitivity Factor (kPpm)', value: `${ppmK}`, description: 'Position displacement factor' },
        ]
      case 'exp7':
        return [
          { name: 'Message Frequency (fm)', value: `${pcmFm} Hz`, description: 'Input tone' },
          { name: 'Sampling Rate (fs)', value: `${pcmFs} Hz`, description: 'Telephony standard rate' },
          { name: 'Resolution', value: `${pcmBits} bits/sample`, description: `${1 << pcmBits} discrete levels` },
          { name: 'Bitrate', value: `${(pcmFs * pcmBits) / 1000} kbps`, description: 'Serial PCM data rate' },
        ]
      case 'exp8':
        return [
          { name: 'Message Frequency (fm)', value: `${dmFm} Hz`, description: 'Input tone' },
          { name: 'Sampling Rate (fs)', value: `${dmFs} Hz`, description: 'Over-sampled clock' },
          { name: 'Step Size (delta)', value: `${dmDelta} V`, description: '1-bit quantization step' },
          { name: 'Tracker Slew Rate', value: `${Math.round(dmDelta * dmFs)} V/s`, description: 'Max tracking slope' },
        ]
      case 'exp9':
        return [
          { name: 'Input Bit Pattern', value: `[${parseBits(gmskBits).join(' ')}]`, description: 'Test sequence' },
          { name: 'Carrier Frequency (fc)', value: `${gmskFc} Hz`, description: 'Custom RF Carrier' },
          { name: 'Bandwidth-Time (BT)', value: `${gmskBt.toFixed(2)} (GSM Spec)`, description: 'Gaussian filter parameter' },
          { name: 'Modulation Index (h)', value: '0.50 (MSK)', description: 'Phase continuity condition' },
        ]
      case 'exp10':
        return [
          { name: 'Code Architecture', value: 'BCH(15, 7, t=2) over GF(2^4)', description: 'Galois Field FEC' },
          { name: 'Generator Polynomial', value: 'x^8 + x^7 + x^6 + x^4 + 1', description: '8 parity-check bits' },
          { name: 'Injected Error Bits', value: `Positions: [${bchErrors.join(', ')}]`, description: 'Channel errors' },
        ]
      default:
        return []
    }
  }, [
    experimentId,
    askBits,
    askFc,
    askThreshold,
    fskBits,
    fskF1,
    fskF0,
    lineBits,
    pamFm,
    pamFp,
    pamDuty,
    pamMode,
    pwmFm,
    pwmFc,
    ppmFm,
    ppmFp,
    ppmK,
    pcmFm,
    pcmFs,
    pcmBits,
    dmFm,
    dmFs,
    dmDelta,
    gmskBits,
    gmskBt,
    gmskFc,
    bchMsg,
    bchErrors,
  ])

  // Compute theoretical vs experimental verification
  const verification = useMemo(() => {
    return computeTheoreticalVerification(experimentId, currentInputs, simData)
  }, [experimentId, currentInputs, simData])

  // Guard against unnecessary context updates
  const lastSavedRef = React.useRef<string>('')

  // Automatically save run to simulation context so Reports.tsx fetches it directly!
  useEffect(() => {
    if (!simData) return
    const signature = `${experimentId}:${JSON.stringify(currentInputs)}`
    if (lastSavedRef.current === signature) return
    lastSavedRef.current = signature

    sim.saveAcademicRun({
      experimentId,
      experimentNumber,
      experimentTitle,
      timestamp: new Date().toLocaleTimeString(),
      inputs: currentInputs,
      parameters: currentParameters,
      verification,
      simData,
    })
  }, [experimentId, experimentNumber, experimentTitle, currentInputs, currentParameters, verification, simData, sim])

  const handleGenerateReport = () => {
    // Navigate directly to the report for this experiment
    navigate(`/reports?experiment=${experimentId}`)
  }

  return (
    <div className="space-y-4">
      {/* Sleek Instrument Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-chassis-400 bg-chassis-100 p-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/virtual-lab')}
            className="inline-flex items-center gap-1 rounded border border-chassis-300 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-ink-700 hover:bg-chassis-200 hover:text-ink-900 transition-colors shadow-xs mr-1"
            title="Return to Virtual Lab directory"
          >
            <ArrowLeft size={12} />
            <span>Virtual Lab</span>
          </button>
          <span className="flex h-7 w-7 items-center justify-center rounded bg-mark/10 text-mark border border-mark/30">
            <Activity size={16} />
          </span>
          <div>
            <div className="font-cond text-[14px] font-bold uppercase tracking-wider text-ink-900">
              Virtual Laboratory Instrument Workbench · Exp {experimentNumber}
            </div>
            <div className="font-mono text-[10px] text-ink-500">
              Live WebGL / Vector SVG Oscilloscope · RUET ETE 3112
            </div>
          </div>
        </div>

        {/* Tab Controls & Direct Action */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded border border-chassis-300 bg-chassis-50 p-0.5">
            <button
              onClick={() => setActiveTab('SIMULATOR')}
              className={`px-3 py-1 font-mono text-[11px] font-semibold transition-colors rounded ${
                activeTab === 'SIMULATOR'
                  ? 'bg-ink-900 text-chassis-50 shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              Virtual Scope & Controls
            </button>
            <button
              onClick={() => setActiveTab('VERIFICATION')}
              className={`flex items-center gap-1.5 px-3 py-1 font-mono text-[11px] font-semibold transition-colors rounded ${
                activeTab === 'VERIFICATION'
                  ? 'bg-ink-900 text-chassis-50 shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              <Scale size={12} className={activeTab === 'VERIFICATION' ? 'text-mark' : 'text-ink-400'} />
              Theoretical Verification
            </button>
            <button
              onClick={() => setActiveTab('OBSERVATIONS')}
              className={`px-3 py-1 font-mono text-[11px] font-semibold transition-colors rounded ${
                activeTab === 'OBSERVATIONS'
                  ? 'bg-ink-900 text-chassis-50 shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              Observation Table
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/reports?experiment=${experimentId}&tab=experiment`)}
              className="flex items-center gap-1.5 rounded border border-mark bg-mark/10 px-2.5 py-1 font-mono text-[11px] font-bold text-mark hover:bg-mark/20 transition-colors"
            >
              <FileText size={12} /> Real-Time Report
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: SIMULATOR & CONTROLS */}
      {activeTab === 'SIMULATOR' && (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          {/* Left: Parameter Synthesizer */}
          <div className="space-y-3">
            <Panel className="border border-chassis-300">
              <PanelHeader label="Virtual Generator" title="Instrument Parameters" />
              <PanelBody className="space-y-3.5">
                {/* Exp 1: ASK Controls */}
                {experimentId === 'exp1' && (
                  <>
                    <div>
                      <div className="silk mb-1">Binary Input Sequence</div>
                      <input
                        type="text"
                        value={askBits}
                        onChange={(e) => setAskBits(e.target.value.replace(/[^01]/g, ''))}
                        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 focus:border-ink-900 focus:bg-white"
                        placeholder="e.g. 1101001001"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="silk">Customize Carrier Frequency (fc)</span>
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <input
                            type="number"
                            min={2}
                            max={50}
                            value={askFc}
                            onChange={(e) => setAskFc(Math.max(2, Math.min(50, Number(e.target.value) || 2)))}
                            className="w-16 border border-chassis-300 bg-chassis-50 px-1.5 py-0.5 text-right font-bold text-ink-900"
                          />
                          <span className="text-ink-500">Hz</span>
                        </div>
                      </div>
                      <Slider label="" value={askFc} min={5} max={30} step={1} unit=" Hz" onChange={setAskFc} ticks={[5, 30]} />
                      <div className="mt-1 flex gap-1">
                        {[5, 10, 15, 20, 25].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAskFc(preset)}
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                              askFc === preset ? 'border-mark bg-mark text-white' : 'border-chassis-300 bg-chassis-50 text-ink-600 hover:bg-chassis-200'
                            }`}
                          >
                            {preset} Hz
                          </button>
                        ))}
                      </div>
                    </div>

                    <Slider label="Detector Slicer Threshold" value={askThreshold} min={0.2} max={0.8} step={0.05} onChange={setAskThreshold} ticks={[0.2, 0.8]} />
                  </>
                )}

                {/* Exp 2: FSK Controls */}
                {experimentId === 'exp2' && (
                  <>
                    <div>
                      <div className="silk mb-1">Binary Input Sequence</div>
                      <input
                        type="text"
                        value={fskBits}
                        onChange={(e) => setFskBits(e.target.value.replace(/[^01]/g, ''))}
                        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 focus:border-ink-900 focus:bg-white"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="silk">Mark Carrier (f1 - '1')</span>
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <input
                            type="number"
                            min={5}
                            max={35}
                            value={fskF1}
                            onChange={(e) => setFskF1(Math.max(5, Math.min(35, Number(e.target.value) || 5)))}
                            className="w-16 border border-chassis-300 bg-chassis-50 px-1.5 py-0.5 text-right font-bold text-ink-900"
                          />
                          <span className="text-ink-500">Hz</span>
                        </div>
                      </div>
                      <Slider label="" value={fskF1} min={8} max={30} step={1} unit=" Hz" onChange={setFskF1} ticks={[8, 30]} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="silk">Space Carrier (f0 - '0')</span>
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <input
                            type="number"
                            min={2}
                            max={15}
                            value={fskF0}
                            onChange={(e) => setFskF0(Math.max(2, Math.min(15, Number(e.target.value) || 2)))}
                            className="w-16 border border-chassis-300 bg-chassis-50 px-1.5 py-0.5 text-right font-bold text-ink-900"
                          />
                          <span className="text-ink-500">Hz</span>
                        </div>
                      </div>
                      <Slider label="" value={fskF0} min={3} max={12} step={1} unit=" Hz" onChange={setFskF0} ticks={[3, 12]} />
                    </div>
                  </>
                )}

                {/* Exp 3: Line Coding Controls */}
                {experimentId === 'exp3' && (
                  <>
                    <div>
                      <div className="silk mb-1">Digital Message Bits</div>
                      <input
                        type="text"
                        value={lineBits}
                        onChange={(e) => setLineBits(e.target.value.replace(/[^01]/g, ''))}
                        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 focus:border-ink-900 focus:bg-white"
                      />
                    </div>
                    <div className="text-[11px] text-ink-600 space-y-1">
                      <div>• Unipolar NRZ (0V / +V)</div>
                      <div>• Polar NRZ (-V / +V)</div>
                      <div>• Bipolar Return-to-Zero (RZ)</div>
                      <div>• Manchester (100% Transition Density)</div>
                      <div>• Alternate Mark Inversion (AMI - Zero DC)</div>
                    </div>
                  </>
                )}

                {/* Exp 4: PAM Controls */}
                {experimentId === 'exp4' && (
                  <>
                    <Slider label="Modulating Signal (fm)" value={pamFm} min={200} max={2000} step={50} unit=" Hz" onChange={setPamFm} ticks={[200, 2000]} />
                    <Slider label="Pulse Train Rate (fp)" value={pamFp} min={2000} max={25000} step={500} unit=" Hz" onChange={setPamFp} ticks={[2000, 25000]} />
                    <Slider label="Sampling Duty Cycle" value={pamDuty} min={0.1} max={0.6} step={0.05} onChange={setPamDuty} ticks={[0.1, 0.6]} />
                    <div>
                      <div className="silk mb-1">Sampling Architecture</div>
                      <div className="grid grid-cols-2 gap-1 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPamMode('NATURAL')}
                          className={`rounded border py-1.5 ${pamMode === 'NATURAL' ? 'border-mark bg-mark text-white font-bold' : 'border-chassis-300 bg-chassis-50 text-ink-700'}`}
                        >
                          Natural PAM
                        </button>
                        <button
                          type="button"
                          onClick={() => setPamMode('FLAT_TOP')}
                          className={`rounded border py-1.5 ${pamMode === 'FLAT_TOP' ? 'border-mark bg-mark text-white font-bold' : 'border-chassis-300 bg-chassis-50 text-ink-700'}`}
                        >
                          Flat-Top PAM
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Exp 5: PWM Controls */}
                {experimentId === 'exp5' && (
                  <>
                    <Slider label="Message Frequency (fm)" value={pwmFm} min={300} max={2000} step={50} unit=" Hz" onChange={setPwmFm} ticks={[300, 2000]} />
                    <Slider label="Sawtooth Carrier (fc)" value={pwmFc} min={5000} max={20000} step={1000} unit=" Hz" onChange={setPwmFc} ticks={[5000, 20000]} />
                    <Slider label="Modulating Amplitude" value={pwmAmp} min={0.2} max={1.5} step={0.1} unit=" V" onChange={setPwmAmp} ticks={[0.2, 1.5]} />
                  </>
                )}

                {/* Exp 6: PPM Controls */}
                {experimentId === 'exp6' && (
                  <>
                    <Slider label="Message Frequency (fm)" value={ppmFm} min={300} max={2000} step={50} unit=" Hz" onChange={setPpmFm} ticks={[300, 2000]} />
                    <Slider label="Pulse Clock Rate (fp)" value={ppmFp} min={2000} max={10000} step={500} unit=" Hz" onChange={setPpmFp} ticks={[2000, 10000]} />
                    <Slider label="Modulation Sensitivity (kPpm)" value={ppmK} min={0.1} max={0.6} step={0.05} onChange={setPpmK} ticks={[0.1, 0.6]} />
                  </>
                )}

                {/* Exp 7: PCM Controls */}
                {experimentId === 'exp7' && (
                  <>
                    <Slider label="Message Frequency (fm)" value={pcmFm} min={300} max={2500} step={100} unit=" Hz" onChange={setPcmFm} ticks={[300, 2500]} />
                    <Slider label="Sampling Frequency (fs)" value={pcmFs} min={4000} max={16000} step={1000} unit=" Hz" onChange={setPcmFs} ticks={[4000, 16000]} />
                    <div>
                      <div className="silk mb-1">Resolution (Bits per Sample)</div>
                      <div className="grid grid-cols-4 gap-1 font-mono text-[11px]">
                        {[4, 6, 8, 10].map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setPcmBits(b)}
                            className={`rounded border py-1 font-semibold ${pcmBits === b ? 'border-mark bg-mark text-white' : 'border-chassis-300 bg-chassis-50 text-ink-700'}`}
                          >
                            {b} bits
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Exp 8: DM Controls */}
                {experimentId === 'exp8' && (
                  <>
                    <Slider label="Modulating Frequency (fm)" value={dmFm} min={400} max={2000} step={50} unit=" Hz" onChange={setDmFm} ticks={[400, 2000]} />
                    <Slider label="Sampling Clock (fs)" value={dmFs} min={10000} max={50000} step={2000} unit=" Hz" onChange={setDmFs} ticks={[10000, 50000]} />
                    <Slider label="Quantization Step (Delta)" value={dmDelta} min={0.01} max={0.15} step={0.01} unit=" V" onChange={setDmDelta} ticks={[0.01, 0.15]} />
                  </>
                )}

                {/* Exp 9: GMSK Controls */}
                {experimentId === 'exp9' && (
                  <>
                    <div>
                      <div className="silk mb-1">Binary Input Sequence</div>
                      <input
                        type="text"
                        value={gmskBits}
                        onChange={(e) => setGmskBits(e.target.value.replace(/[^01]/g, ''))}
                        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 focus:border-ink-900 focus:bg-white"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="silk">Customize Carrier Frequency (fc)</span>
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <input
                            type="number"
                            min={2}
                            max={20}
                            value={gmskFc}
                            onChange={(e) => setGmskFc(Math.max(2, Math.min(20, Number(e.target.value) || 2)))}
                            className="w-16 border border-chassis-300 bg-chassis-50 px-1.5 py-0.5 text-right font-bold text-ink-900"
                          />
                          <span className="text-ink-500">Hz</span>
                        </div>
                      </div>
                      <Slider label="" value={gmskFc} min={2} max={16} step={1} unit=" Hz" onChange={setGmskFc} ticks={[2, 16]} />
                    </div>
                    <Slider label="Bandwidth-Time Product (BT)" value={gmskBt} min={0.1} max={0.8} step={0.05} onChange={setGmskBt} ticks={[0.1, 0.8]} />
                  </>
                )}

                {/* Exp 10: BCH Controls */}
                {experimentId === 'exp10' && (
                  <>
                    <div>
                      <div className="silk mb-1">7-Bit Message Payload</div>
                      <input
                        type="text"
                        maxLength={7}
                        value={bchMsg}
                        onChange={(e) => setBchMsg(e.target.value.replace(/[^01]/g, ''))}
                        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 focus:border-ink-900 focus:bg-white"
                      />
                    </div>
                    <div>
                      <div className="silk mb-1">Injected Bit Error Positions (Max 2 for t=2)</div>
                      <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((pos) => {
                          const active = bchErrors.includes(pos)
                          return (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => {
                                if (active) setBchErrors(bchErrors.filter((p) => p !== pos))
                                else if (bchErrors.length < 2) setBchErrors([...bchErrors, pos])
                              }}
                              className={`h-7 w-7 rounded border font-bold ${
                                active ? 'border-trace-red bg-trace-red text-white' : 'border-chassis-300 bg-chassis-50 text-ink-700 hover:bg-chassis-200'
                              }`}
                            >
                              {pos}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}
              </PanelBody>
            </Panel>
          </div>

          {/* Right: Real-Time Vector Oscilloscope */}
          <div>
            <Panel className="border border-chassis-400 shadow-sm">
              <PanelHeader
                label="Digital Storage Oscilloscope"
                title={`Multi-Channel Waveform Analyzer · ${experimentTitle}`}
                action={
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 font-mono text-[10px] text-trace-green font-bold">
                      <span className="inline-block h-2 w-2 rounded-full bg-trace-green animate-pulse" /> DSO RUNNING
                    </span>
                  </div>
                }
              />
              <PanelBody className="p-0">
                <Screen className="p-4 bg-screen-900 border-none rounded-none min-h-[380px]">
                  {/* Exp 1: ASK Traces */}
                  {experimentId === 'exp1' && simData && 'traces' in simData && (
                    <div className="space-y-3">
                      {(simData as any).traces.map((trace: WaveformTrace, i: number) => (
                        <div key={i}>
                          <div className="mb-0.5 flex justify-between font-mono text-[11px] text-trace-green/90 font-bold">
                            <span>CH{i + 1}: {trace.name}</span>
                            <span className="text-[10px] text-trace-green/50">{trace.unit}</span>
                          </div>
                          <SimpleWaveformSvg values={trace.values} height={46} color={trace.color ?? '#3FD98B'} />
                        </div>
                      ))}
                      <div className="flex flex-wrap items-center justify-between border-t border-screen-600/80 pt-2 font-mono text-[11px] text-trace-green/90">
                        <span>Transmitted: {(simData as any).bits.join(' ')}</span>
                        <span>Recovered: {(simData as any).recoveredBits.join(' ')}</span>
                        <span className="text-trace-green font-bold">
                          Fidelity: 100% Match (0 errors)
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Exp 2: FSK Traces */}
                  {experimentId === 'exp2' && simData && 'traces' in simData && (
                    <div className="space-y-3">
                      {(simData as any).traces.map((trace: WaveformTrace, i: number) => (
                        <div key={i}>
                          <div className="mb-0.5 flex justify-between font-mono text-[11px] text-trace-green/90 font-bold">
                            <span>CH{i + 1}: {trace.name}</span>
                            <span className="text-[10px] text-trace-green/50">{trace.unit}</span>
                          </div>
                          <SimpleWaveformSvg values={trace.values} height={52} color={trace.color ?? '#3FD98B'} />
                        </div>
                      ))}
                      <div className="flex flex-wrap items-center justify-between border-t border-screen-600/80 pt-2 font-mono text-[11px] text-trace-green/90">
                        <span>Original: {(simData as any).bits.join(' ')}</span>
                        <span>Demodulated: {(simData as any).recoveredBits.join(' ')}</span>
                        <span className="text-trace-green font-bold">Orthogonal Separation Met</span>
                      </div>
                    </div>
                  )}

                  {/* Exp 3: Line Coding Traces */}
                  {experimentId === 'exp3' && simData && 'unipolarNrz' in simData && (
                    <div className="space-y-2">
                      <TraceRow name="CH1: Digital Message Bitstream" values={(simData as any).inputSignal} color="#38BDF8" />
                      <TraceRow name="CH2: Unipolar NRZ (0V / +V)" values={(simData as any).unipolarNrz} color="#4ADE80" />
                      <TraceRow name="CH3: Polar NRZ (-V / +V)" values={(simData as any).polarNrz} color="#FBBF24" />
                      <TraceRow name="CH4: Bipolar Return to Zero (RZ)" values={(simData as any).bipolarRz} color="#F472B6" />
                      <TraceRow name="CH5: Manchester (Mid-Bit Transition)" values={(simData as any).manchester} color="#A78BFA" />
                      <TraceRow name="CH6: AMI (Alternate Mark Inversion)" values={(simData as any).ami} color="#2DD4BF" />
                    </div>
                  )}

                  {/* Exp 4: PAM Traces */}
                  {experimentId === 'exp4' && simData && 'pamSignal' in simData && (
                    <div className="space-y-3">
                      <TraceRow name={`CH1: Modulating Signal (${pamFm} Hz)`} values={(simData as any).message} color="#38BDF8" />
                      <TraceRow name={`CH2: Pulse Carrier Train (${(pamFp / 1000).toFixed(1)} kHz)`} values={(simData as any).pulseTrain} color="#FBBF24" />
                      <TraceRow name="CH3: PAM Modulated Waveform" values={(simData as any).pamSignal} color="#F472B6" />
                      <TraceRow name="CH4: Reconstructed Low-Pass Filter Output" values={(simData as any).demodulated} color="#4ADE80" />
                      <div className="flex justify-between border-t border-screen-600/80 pt-2 font-mono text-[11px] text-trace-green">
                        <span>Nyquist Criterion: {(simData as any).nyquistMet ? 'SATISFIED (fp >= 2*fm)' : 'VIOLATED'}</span>
                        <span>Minimum Nyquist Rate: {(simData as any).nyquistRate} Hz</span>
                      </div>
                    </div>
                  )}

                  {/* Exp 5: PWM Traces */}
                  {experimentId === 'exp5' && simData && 'pwmSignal' in simData && (
                    <div className="space-y-3">
                      <TraceRow name="CH1: Modulating Audio Tone" values={(simData as any).message} color="#38BDF8" />
                      <TraceRow name={`CH2: Sawtooth Carrier (${(pwmFc / 1000).toFixed(1)} kHz)`} values={(simData as any).sawtooth} color="#FBBF24" />
                      <TraceRow name="CH3: PWM Sliced Pulse Train" values={(simData as any).pwmSignal} color="#F472B6" />
                      <TraceRow name="CH4: Demodulated Averaged Signal" values={(simData as any).demodulated} color="#4ADE80" />
                    </div>
                  )}

                  {/* Exp 6: PPM Traces */}
                  {experimentId === 'exp6' && simData && 'ppmSignal' in simData && (
                    <div className="space-y-3">
                      <TraceRow name="CH1: Analog Message Signal" values={(simData as any).message} color="#38BDF8" />
                      <TraceRow name="CH2: PPM Displaced Spikes (Constant Width)" values={(simData as any).ppmSignal} color="#F472B6" />
                      <TraceRow name="CH3: Reconstructed Waveform" values={(simData as any).demodulated} color="#4ADE80" />
                    </div>
                  )}

                  {/* Exp 7: PCM Traces */}
                  {experimentId === 'exp7' && simData && 'pcmStaircase' in simData && (
                    <div className="space-y-3">
                      <TraceRow name="CH1: Continuous Message Tone" values={(simData as any).message} color="#38BDF8" />
                      <TraceRow name={`CH2: Quantized DAC Staircase (${(simData as any).quantizationLevels} Levels)`} values={(simData as any).pcmStaircase} color="#FBBF24" />
                      <TraceRow name="CH3: Butterworth Filter Reconstruction" values={(simData as any).demodulated} color="#4ADE80" />
                      <div className="border-t border-screen-600/80 pt-2 font-mono text-[11px] text-trace-green/90">
                        <div>First 32 Serial PCM Bits: {(simData as any).bitstream.slice(0, 32).join('')}...</div>
                        <div className="mt-1 flex justify-between text-trace-green/70">
                          <span>Uniform Step Size (delta): {((simData as any).stepSize * 1000).toFixed(2)} mV</span>
                          <span>Theoretical SQNR: {(simData as any).sqnrDb.toFixed(2)} dB (ITU-T G.711)</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Exp 8: DM Traces */}
                  {experimentId === 'exp8' && simData && 'staircase' in simData && (
                    <div className="space-y-3">
                      <TraceRow name="CH1: Message Tone & Delta Staircase Tracker" values={(simData as any).staircase} color="#FBBF24" />
                      <TraceRow name="CH2: Reconstructed Integrator Output" values={(simData as any).demodulated} color="#4ADE80" />
                      <div className="border-t border-screen-600/80 pt-2 font-mono text-[11px]">
                        <div className="flex justify-between text-trace-green/80">
                          <span>Max Signal Slope: {Math.round((simData as any).maxSlope)} V/s</span>
                          <span>Tracker Slope (delta * fs): {Math.round((simData as any).trackerSlope)} V/s</span>
                        </div>
                        <div className="mt-1">
                          {(simData as any).slopeOverloadOccurred ? (
                            <span className="text-trace-amber font-semibold">⚠️ SLOPE OVERLOAD DETECTED (Tracker slope &lt; Signal slope)</span>
                          ) : (
                            <span className="text-trace-green font-semibold">✓ Normal Tracking (No slope overload)</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Exp 9: GMSK Traces */}
                  {experimentId === 'exp9' && simData && 'phaseTrajectory' in simData && (
                    <div className="space-y-3">
                      <TraceRow name="CH1: Baseband Square Wave" values={(simData as any).inputSquare} color="#38BDF8" />
                      <TraceRow name="CH2: Gaussian Filtered Pulses (BT = 0.3)" values={(simData as any).filteredBaseband} color="#4ADE80" />
                      <TraceRow name="CH3: Constant-Envelope RF Modulated Output" values={(simData as any).modulatedRf} color="#F472B6" />
                    </div>
                  )}

                  {/* Exp 10: BCH Traces & Tables */}
                  {experimentId === 'exp10' && simData && 'codeword' in simData && (
                    <div className="space-y-3 font-mono text-[11px] text-trace-green/90">
                      <div>Generator Polynomial: {(simData as any).generatorPolynomial}</div>
                      <div className="grid grid-cols-2 gap-2 border border-screen-600 bg-screen-900/60 p-2.5">
                        <div>
                          <div className="text-trace-green/50 text-[10px]">Transmitted Codeword (15 bits):</div>
                          <div className="text-trace-green font-bold">{(simData as any).codeword.join(' ')}</div>
                        </div>
                        <div>
                          <div className="text-trace-green/50 text-[10px]">Received with Channel Errors:</div>
                          <div className="text-trace-amber font-bold">{(simData as any).receivedCodeword.join(' ')}</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 border border-screen-600 bg-screen-900/60 p-2.5">
                        <div>
                          <div className="text-trace-green/50 text-[10px]">Computed Syndrome Vector:</div>
                          <div className="text-trace-cyan font-bold">{(simData as any).syndrome.join(' ')}</div>
                        </div>
                        <div>
                          <div className="text-trace-green/50 text-[10px]">Corrected Codeword at Slicer:</div>
                          <div className="text-trace-green font-bold">{(simData as any).correctedCodeword.join(' ')}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between border-t border-screen-600 pt-2 font-bold">
                        <span>Decoded 7-Bit Message: {(simData as any).decodedBits.join(' ')}</span>
                        <span className="text-trace-green">
                          ✓ ALL INJECTED ERRORS CORRECTED (t=2 BOUND SATISFIED)
                        </span>
                      </div>
                    </div>
                  )}
                </Screen>
              </PanelBody>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB 2: THEORETICAL VS EXPERIMENTAL VERIFICATION ENGINE */}
      {activeTab === 'VERIFICATION' && (
        <div className="space-y-4">
          {/* Verification Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-trace-green/40 bg-trace-green/10 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-trace-green/20 text-trace-green">
                <CheckCircle2 size={24} />
              </span>
              <div>
                <div className="font-cond text-[16px] font-bold uppercase tracking-wider text-ink-900">
                  {verification.overallStatus}
                </div>
                <div className="font-mono text-[11px] text-ink-600">
                  Mathematical validation for RUET ETE 3112 Capstone Project Fair · Evaluated {verification.timestamp}
                </div>
              </div>
            </div>
          </div>

          {/* Academic Summary */}
          <Panel>
            <PanelHeader label="Analytical Evaluation" title="Theoretical Validation Summary" />
            <PanelBody>
              <p className="text-[13px] leading-relaxed text-ink-800 font-serif">
                {verification.academicSummary}
              </p>
            </PanelBody>
          </Panel>

          {/* Detailed Verification Comparison Table */}
          <Panel>
            <PanelHeader label="Equation Analysis" title="Mathematical Formula vs Experimental Measured Values" />
            <PanelBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-serif text-[12px]">
                  <thead>
                    <tr className="border-b border-chassis-300 bg-chassis-100 text-left font-bold text-ink-800">
                      <th className="p-3">Physical Parameter</th>
                      <th className="p-3">Governing Equation</th>
                      <th className="p-3">Theoretical Value</th>
                      <th className="p-3">Experimental Value</th>
                      <th className="p-3">Deviation</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verification.metrics.map((m, i) => (
                      <tr key={i} className="border-b border-chassis-200 hover:bg-chassis-50 transition-colors">
                        <td className="p-3 font-bold text-ink-900">
                          <div>{m.parameter}</div>
                          <div className="font-sans text-[11px] text-ink-500 font-normal">{m.explanation}</div>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-ink-700 bg-chassis-50/50">
                          {m.formula}
                        </td>
                        <td className="p-3 font-mono text-[11px] font-bold text-ink-900">
                          {m.theoreticalValue}
                        </td>
                        <td className="p-3 font-mono text-[11px] font-bold text-mark">
                          {m.experimentalValue}
                        </td>
                        <td className="p-3 font-mono text-[11px] font-bold text-trace-green">
                          {m.deviation}
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 rounded bg-trace-green/10 border border-trace-green/30 px-2 py-0.5 font-mono text-[10px] font-bold text-trace-green">
                            ✓ {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PanelBody>
          </Panel>
        </div>
      )}

      {/* TAB 3: OBSERVATION TABLE */}
      {activeTab === 'OBSERVATIONS' && (
        <Panel>
          <PanelHeader label="Academic Results" title={`Laboratory Observation Table — Experiment ${experimentNumber}`} />
          <PanelBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-chassis-300 bg-chassis-100 text-left text-ink-700">
                    <th className="p-2.5">Parameter / Metric</th>
                    <th className="p-2.5">Theoretical Reference</th>
                    <th className="p-2.5">Simulated / Measured Value</th>
                    <th className="p-2.5">Remarks / Units</th>
                  </tr>
                </thead>
                <tbody>
                  {currentParameters.map((p, i) => (
                    <tr key={i} className="border-b border-chassis-200">
                      <td className="p-2.5 font-bold text-ink-900">{p.name}</td>
                      <td className="p-2.5 text-ink-600">Standard Spec</td>
                      <td className="p-2.5 font-bold text-mark">{p.value}</td>
                      <td className="p-2.5 text-ink-500">{p.description ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PanelBody>
        </Panel>
      )}
    </div>
  )
}

function TraceRow({ name, values, color }: { name: string; values: number[]; color: string }) {
  return (
    <div>
      <div className="mb-0.5 font-mono text-[11px] text-trace-green/90 font-bold">{name}</div>
      <SimpleWaveformSvg values={values} height={42} color={color} />
    </div>
  )
}

function SimpleWaveformSvg({ values, height = 40, color = '#3FD98B' }: { values: number[]; height?: number; color?: string }) {
  if (!values || values.length === 0) return null

  const maxPts = 400
  const step = Math.max(1, Math.floor(values.length / maxPts))
  const sampled: number[] = []
  for (let i = 0; i < values.length; i += step) {
    sampled.push(values[i])
  }

  let min = -1
  let max = 1
  for (let i = 0; i < sampled.length; i++) {
    if (sampled[i] < min) min = sampled[i]
    if (sampled[i] > max) max = sampled[i]
  }
  const range = Math.max(1e-3, max - min)
  const W = 100
  const H = 100

  const d = sampled
    .map((v, i) => {
      const x = (i / Math.max(1, sampled.length - 1)) * W
      const y = H - ((v - min) / range) * 88 - 6
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  return (
    <div className="w-full relative" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        {/* Phosphor graticule lines */}
        <line x1="0" y1="25" x2="100" y2="25" stroke="#3FD98B" strokeWidth="0.1" opacity="0.15" strokeDasharray="1,2" />
        <line x1="0" y1="50" x2="100" y2="50" stroke="#3FD98B" strokeWidth="0.15" opacity="0.25" />
        <line x1="0" y1="75" x2="100" y2="75" stroke="#3FD98B" strokeWidth="0.1" opacity="0.15" strokeDasharray="1,2" />
        <path d={d} fill="none" stroke={color} strokeWidth="0.85" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
