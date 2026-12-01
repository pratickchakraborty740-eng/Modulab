import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Zap,
  Radio,
  Sliders,
  TrendingUp,
  Cpu,
  Layers,
  GraduationCap,
} from 'lucide-react'
import { Panel, PanelBody, PanelHeader, Screen } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { Slider, Selector, SourceTag } from '../components/UI/Controls'
import { ConstellationScope } from '../components/Charts/ConstellationScope'
import { SignalTrace } from '../components/Charts/SignalTrace'
import { runPipeline } from '../simulation/pipeline'
import { generateRandomBits } from '../simulations/simulationRunner'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import { ACTIVE_SCHEMES } from '../simulation/modulation/registry'
import { useAuth, dashboardPathFor } from '../auth/AuthContext'
import type { ModulationScheme } from '../types'

const CQI_REFERENCE = [
  { cqi: 1, mod: 'QPSK', codeRate: '78/1024', eff: 0.15, minSnr: -6 },
  { cqi: 3, mod: 'QPSK', codeRate: '193/1024', eff: 0.38, minSnr: -2 },
  { cqi: 6, mod: 'QPSK', codeRate: '438/1024', eff: 0.86, minSnr: 4 },
  { cqi: 7, mod: '16-QAM', codeRate: '378/1024', eff: 1.48, minSnr: 7 },
  { cqi: 9, mod: '16-QAM', codeRate: '616/1024', eff: 2.41, minSnr: 11 },
  { cqi: 10, mod: '64-QAM', codeRate: '466/1024', eff: 2.73, minSnr: 13 },
  { cqi: 12, mod: '64-QAM', codeRate: '666/1024', eff: 3.90, minSnr: 17 },
  { cqi: 15, mod: '64-QAM', codeRate: '948/1024', eff: 5.55, minSnr: 22 },
]

export function Home() {
  const { user } = useAuth()
  const [scheme, setScheme] = useState<ModulationScheme>('QPSK')
  const [snr, setSnr] = useState(12)
  const [adaptSnr, setAdaptSnr] = useState(16)

  // Real engine output: 2,000 random bits through modulate -> AWGN -> demodulate
  const run = useMemo(() => runPipeline(generateRandomBits(2000, 7), scheme, snr, 11), [scheme, snr])
  const decision = useMemo(() => selectAdaptiveModulation({ snrDb: adaptSnr, targetBer: 0.001 }), [adaptSnr])

  const currentCqi = useMemo(() => {
    let best = CQI_REFERENCE[0]
    for (const item of CQI_REFERENCE) {
      if (adaptSnr >= item.minSnr) {
        best = item
      }
    }
    return best
  }, [adaptSnr])

  return (
    <div className="space-y-12">
      {/* =====================================================================
          1. HERO SECTION: CLEAN, PROFESSIONAL OVERVIEW
         ===================================================================== */}
      <section className="border-b border-chassis-300 px-5 py-10 lg:px-7 lg:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-mark/40 bg-mark/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-mark mb-3 shadow-xs">
              <Radio size={14} className="text-mark" /> Adaptive Modulation &amp; Communication Simulator
            </div>

            <h1 className="font-cond text-[38px] font-bold leading-[1.05] tracking-tight text-ink-900 sm:text-[46px]">
              See modulation, noise<br />and dynamic adaptation.
            </h1>

            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-600">
              ModuLab models dynamic rate adaptation, channel fading, and digital modulation. Analyze physical I/Q constellations, explore closed-loop Link Adaptation (AMC), and run interactive laboratory experiments in real time.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                to="/adaptive-modulation"
                className="inline-flex items-center gap-2 border border-mark bg-mark px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-chassis-50 shadow-raised hover:bg-mark-soft transition-colors"
              >
                <Zap size={14} /> Adaptive Modulation <ArrowRight size={13} aria-hidden="true" />
              </Link>
              <Link
                to="/virtual-lab"
                className="border border-chassis-400 bg-chassis-50 px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-800 shadow-raised hover:bg-chassis-200 transition-colors"
              >
                Virtual Lab
              </Link>
              <Link
                to="/modulation-lab"
                className="border border-chassis-400 bg-chassis-50 px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-800 shadow-raised hover:bg-chassis-200 transition-colors"
              >
                Modulation Lab
              </Link>
              {user && (
                <Link
                  to={dashboardPathFor(user.role)}
                  className="px-3 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-mark hover:underline"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>

          {/* Real-time interactive scope preview */}
          <Panel className="border border-chassis-300 shadow-md">
            <PanelHeader label="Interactive Scope" title="Constellation &amp; Signal Traces" action={<SourceTag kind="SIMULATED" />} />
            <PanelBody className="space-y-4">
              <Selector<ModulationScheme>
                label="Modulation Scheme"
                value={scheme}
                onChange={setScheme}
                columns={4}
                options={ACTIVE_SCHEMES.map((s) => ({ label: s.replace('-QAM', 'Q'), value: s }))}
              />
              <Slider label="Channel SNR" value={snr} min={0} max={30} step={1} unit=" dB" onChange={setSnr} ticks={[0, 10, 20, 30]} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Screen label="I/Q Constellation">
                  <ConstellationScope scheme={scheme} received={run.rxSymbols} height={170} maxPoints={1200} showErrors={false} />
                </Screen>
                <Screen label="Transmitted / Received Waveform">
                  <SignalTrace tx={run.txSymbols} rx={run.rxSymbols} height={170} windowSize={36} />
                </Screen>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Readout label="Bits" value={run.totalBits.toLocaleString()} size="sm" />
                <Readout label="Errors" value={String(run.errorBits)} tone={run.errorBits ? 'amber' : 'green'} size="sm" />
                <Readout label="BER" value={run.ber === 0 ? `< ${(1 / run.totalBits).toExponential(0)}` : run.ber.toExponential(1)} size="sm" />
              </div>
            </PanelBody>
          </Panel>
        </div>
      </section>

      {/* =====================================================================
          2. CORE CAPABILITIES OVERVIEW (3 PILLARS)
         ===================================================================== */}
      <section className="px-5 lg:px-7" aria-labelledby="pillars-heading">
        <div className="mb-6">
          <div className="silk mb-1 text-ink-500">Platform Structure</div>
          <h2 id="pillars-heading" className="font-cond text-[26px] font-bold text-ink-900">
            Core Modules
          </h2>
          <p className="text-[13px] text-ink-500">
            High-precision digital communication simulation and laboratory tools.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Pillar 1: Adaptive Modulation */}
          <Panel className="border border-chassis-300 hover:border-mark/60 transition-all flex flex-col justify-between">
            <PanelBody className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-mark/10 text-mark">
                <Cpu size={20} />
              </div>
              <div>
                <h3 className="font-cond text-[18px] font-bold text-ink-900">Adaptive Modulation System</h3>
                <span className="font-mono text-[10px] font-semibold text-mark uppercase tracking-wider">Primary Flagship</span>
              </div>
              <p className="text-[12px] text-ink-600 leading-relaxed">
                Autonomous closed-loop Link Adaptation (AMC). Continuously estimates Channel State Information (CSI) and dynamically switches modulation order between BPSK, QPSK, 16-QAM, and 64-QAM to maximize throughput under target BER limits.
              </p>
            </PanelBody>
            <div className="border-t border-chassis-200 p-3 bg-chassis-50">
              <Link
                to="/adaptive-modulation"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-mark hover:underline"
              >
                Launch Adaptive System <ArrowRight size={12} />
              </Link>
            </div>
          </Panel>

          {/* Pillar 2: Virtual Lab */}
          <Panel className="border border-chassis-300 hover:border-mark/60 transition-all flex flex-col justify-between">
            <PanelBody className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-blue-500/10 text-blue-600">
                <GraduationCap size={20} />
              </div>
              <div>
                <h3 className="font-cond text-[18px] font-bold text-ink-900">Virtual Laboratory</h3>
                <span className="font-mono text-[10px] font-semibold text-blue-600 uppercase tracking-wider">Sessional Education</span>
              </div>
              <p className="text-[12px] text-ink-600 leading-relaxed">
                Ten structured laboratory workstations virtualizing ASK, FSK, Line Coding, PAM, PWM, PPM, PCM, Delta Modulation, GMSK, and BCH Coding with customizable carrier frequencies and real-time waveform verification.
              </p>
            </PanelBody>
            <div className="border-t border-chassis-200 p-3 bg-chassis-50">
              <Link
                to="/virtual-lab"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-blue-600 hover:underline"
              >
                Open Virtual Lab <ArrowRight size={12} />
              </Link>
            </div>
          </Panel>

          {/* Pillar 3: Modulation Lab */}
          <Panel className="border border-chassis-300 hover:border-mark/60 transition-all flex flex-col justify-between">
            <PanelBody className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-emerald-500/10 text-emerald-600">
                <Layers size={20} />
              </div>
              <div>
                <h3 className="font-cond text-[18px] font-bold text-ink-900">Modulation Lab &amp; Analysis</h3>
                <span className="font-mono text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">Signal Simulation</span>
              </div>
              <p className="text-[12px] text-ink-600 leading-relaxed">
                End-to-end transmitter, channel, and receiver pipeline. Experiment with custom bit patterns, measure empirical Bit Error Rates across AWGN and fading channels, and inspect intermediate symbol vectors.
              </p>
            </PanelBody>
            <div className="border-t border-chassis-200 p-3 bg-chassis-50">
              <Link
                to="/modulation-lab"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-600 hover:underline"
              >
                Explore Modulation Lab <ArrowRight size={12} />
              </Link>
            </div>
          </Panel>
        </div>
      </section>

      {/* =====================================================================
          3. INTERACTIVE ADAPTIVE MODULATION PREVIEW
         ===================================================================== */}
      <section className="px-5 pb-8 lg:px-7" aria-labelledby="amc-overview-heading">
        <div className="rounded-lg border border-chassis-300 bg-chassis-50 p-6 lg:p-7 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-chassis-200 pb-4">
            <div>
              <div className="silk text-mark">Dynamic Link Adaptation</div>
              <h2 id="amc-overview-heading" className="font-cond text-[22px] font-bold text-ink-900">
                Live AMC Demonstration
              </h2>
              <p className="text-[12px] text-ink-500">
                Move the channel SNR slider to see the adaptation policy select the optimal constellation.
              </p>
            </div>
            <Link
              to="/adaptive-modulation"
              className="inline-flex items-center gap-1.5 bg-ink-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-chassis-50 hover:bg-ink-800 transition-colors"
            >
              Full Adaptive Lab <ArrowRight size={12} />
            </Link>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_1fr]">
            <div className="space-y-3">
              <Slider
                label="Channel State Information (CSI) · SNR"
                value={adaptSnr}
                min={0}
                max={30}
                step={1}
                unit=" dB"
                onChange={setAdaptSnr}
                ticks={[0, 6, 12, 18, 24, 30]}
              />

              <div className="rounded border border-chassis-200 bg-white p-3 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-ink-600">
                  <span>Policy Criterion:</span>
                  <span className="font-bold text-ink-900">Target BER ≤ 10⁻³ (3GPP Cellular)</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>Recommendation:</span>
                  <span className="font-bold text-mark">{decision.recommended}</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>Estimated Error Rate:</span>
                  <span className="font-bold text-ink-900">{decision.candidates.find((c) => c.scheme === decision.recommended)?.ber.toExponential(1) ?? '—'}</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span>3GPP CQI Index:</span>
                  <span className="font-bold text-ink-900">CQI {currentCqi.cqi} ({currentCqi.codeRate} code rate)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded border border-chassis-200 bg-white p-4">
              <div>
                <span className="silk text-ink-400">Selected Constellation</span>
                <div className="mt-1 font-cond text-[28px] font-bold text-mark leading-none">
                  {decision.recommended}
                </div>
                <p className="mt-2 text-[12px] text-ink-600 leading-relaxed">
                  {decision.explanation}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-chassis-200 flex items-center justify-between text-[11px] font-mono text-ink-500">
                <span>Spectral Efficiency:</span>
                <span className="font-bold text-ink-900">{decision.recommended === '64-QAM' ? '6' : decision.recommended === '16-QAM' ? '4' : decision.recommended === 'QPSK' ? '2' : '1'} bps/Hz</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
