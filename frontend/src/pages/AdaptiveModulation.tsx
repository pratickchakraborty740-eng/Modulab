import React, { useEffect, useMemo, useState } from 'react'
import { ArrowDown, Info, Play, Pause, Radio, Cpu, Activity, BarChart3, Sliders, CheckCircle2 } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout, PassFail } from '../components/UI/Readout'
import { Slider, Dropdown, Selector, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { ConstellationScope } from '../components/Charts/ConstellationScope'
import { PassbandScope } from '../components/Charts/PassbandScope'
import { useSimulation } from '../state/SimulationContext'
import { selectAdaptiveModulation, buildAdaptationTimeline, type BerSource } from '../adaptive/selectAdaptiveModulation'
import { CHANNEL_REGISTRY, type ChannelId } from '../simulation/channel/registry'
import { runPipeline } from '../simulation/pipeline'
import { generateRandomBits } from '../simulations/simulationRunner'
import { buildPassband } from '../simulation/passband'
import type { ModulationScheme } from '../types'

const DEFAULT_SEQUENCE = [25, 20, 15, 10, 5]

const SCHEME_EFFICIENCY: Record<ModulationScheme, number> = {
  BPSK: 1,
  QPSK: 2,
  '16-QAM': 4,
  '64-QAM': 6,
}

// Full 15-level 3GPP LTE / 5G NR CQI Table
const CQI_TABLE = [
  { cqi: 1, mod: 'QPSK', codeRate: '78/1024', eff: 0.15, minSnr: -6 },
  { cqi: 2, mod: 'QPSK', codeRate: '120/1024', eff: 0.23, minSnr: -4 },
  { cqi: 3, mod: 'QPSK', codeRate: '193/1024', eff: 0.38, minSnr: -2 },
  { cqi: 4, mod: 'QPSK', codeRate: '308/1024', eff: 0.60, minSnr: 0 },
  { cqi: 5, mod: 'QPSK', codeRate: '449/1024', eff: 0.88, minSnr: 2 },
  { cqi: 6, mod: 'QPSK', codeRate: '602/1024', eff: 1.18, minSnr: 4 },
  { cqi: 7, mod: '16-QAM', codeRate: '378/1024', eff: 1.48, minSnr: 7 },
  { cqi: 8, mod: '16-QAM', codeRate: '490/1024', eff: 1.91, minSnr: 9 },
  { cqi: 9, mod: '16-QAM', codeRate: '616/1024', eff: 2.41, minSnr: 11 },
  { cqi: 10, mod: '64-QAM', codeRate: '466/1024', eff: 2.73, minSnr: 13 },
  { cqi: 11, mod: '64-QAM', codeRate: '567/1024', eff: 3.32, minSnr: 15 },
  { cqi: 12, mod: '64-QAM', codeRate: '666/1024', eff: 3.90, minSnr: 17 },
  { cqi: 13, mod: '64-QAM', codeRate: '772/1024', eff: 4.52, minSnr: 19 },
  { cqi: 14, mod: '64-QAM', codeRate: '873/1024', eff: 5.12, minSnr: 21 },
  { cqi: 15, mod: '64-QAM', codeRate: '948/1024', eff: 5.55, minSnr: 23 },
]

export function AdaptiveModulation() {
  const sim = useSimulation()
  const [berSource, setBerSource] = useState<BerSource>('THEORETICAL')
  const [timeline, setTimeline] = useState<ReturnType<typeof buildAdaptationTimeline> | null>(null)
  const [isWalking, setIsWalking] = useState(false)
  const [policyMode, setPolicyMode] = useState<'conservative' | 'balanced' | 'throughput'>('balanced')

  // Custom bit sequence and carrier frequency controls
  const [bitMode, setBitMode] = useState<'random' | 'custom'>('random')
  const [randomBitCount, setRandomBitCount] = useState<number>(1000)
  const [customBits, setCustomBits] = useState('1101001010110001')
  const [carrierFreqKHz, setCarrierFreqKHz] = useState(10)

  // Auto-set target BER according to selected policy
  useEffect(() => {
    if (policyMode === 'conservative') {
      sim.setTargetBer(0.0001)
    } else if (policyMode === 'throughput') {
      sim.setTargetBer(0.01)
    } else {
      sim.setTargetBer(0.001)
    }
  }, [policyMode])

  const snrRef = React.useRef(sim.snrDb)
  useEffect(() => {
    snrRef.current = sim.snrDb
  }, [sim.snrDb])

  // Dynamic Channel Walk (simulating Rayleigh/shadow fading variations)
  useEffect(() => {
    if (!isWalking) return
    const timer = setInterval(() => {
      const delta = (Math.random() - 0.48) * 3.5
      const raw = snrRef.current + delta
      const next = Math.max(1, Math.min(27, Math.round(raw * 2) / 2))
      sim.setSnrDb(next)
    }, 900)
    return () => clearInterval(timer)
  }, [isWalking, sim])

  const decision = useMemo(
    () =>
      selectAdaptiveModulation({
        snrDb: sim.snrDb,
        targetBer: sim.targetBer,
        channel: sim.channel,
        berSource,
        bitsPerCandidate: Math.min(bitMode === 'random' ? randomBitCount : 20000, 50000),
      }),
    [sim.snrDb, sim.targetBer, sim.channel, berSource, bitMode, randomBitCount]
  )

  const chosen = decision.candidates.find((c) => c.scheme === decision.recommended)!

  // Derived bit sequence for transmission
  const activeBits = useMemo(() => {
    if (bitMode === 'custom') {
      const raw = customBits.split('').map((b) => (b === '1' ? 1 : 0))
      if (raw.length === 0) return generateRandomBits(Math.min(randomBitCount, 50000), 42)
      // Repeat to at least 24 bits for clean multi-symbol constellations
      const repeated: number[] = []
      while (repeated.length < Math.max(24, raw.length)) {
        repeated.push(...raw)
      }
      return repeated
    }
    return generateRandomBits(Math.min(randomBitCount, 50000), 42)
  }, [bitMode, customBits, randomBitCount])

  // Live simulation for the active constellation & received symbols
  const liveRun = useMemo(() => {
    return runPipeline(activeBits, decision.recommended, sim.snrDb, 101)
  }, [activeBits, decision.recommended, sim.snrDb])

  // Passband waveform synthesis using the configured carrier frequency
  const passbandResult = useMemo(() => {
    const symbolRate = 1 // 1 kBd
    return {
      tx: buildPassband([liveRun.txSymbols], [{ id: 'c1', frequencyKHz: carrierFreqKHz }], symbolRate),
      rx: buildPassband([liveRun.rxSymbols], [{ id: 'c1', frequencyKHz: carrierFreqKHz }], symbolRate),
    }
  }, [liveRun.txSymbols, liveRun.rxSymbols, carrierFreqKHz])

  // Shannon Theoretical Capacity Bound: C/B = log2(1 + SNR_linear)
  const snrLinear = Math.pow(10, sim.snrDb / 10)
  const shannonCapacity = Math.log2(1 + snrLinear).toFixed(2)
  const effectiveGoodput = (chosen.spectralEfficiency * (1 - Math.min(1, chosen.ber))).toFixed(2)

  // Current Active 3GPP CQI Index
  const activeCqi = useMemo(() => {
    let match = CQI_TABLE[0]
    for (const item of CQI_TABLE) {
      if (sim.snrDb >= item.minSnr) {
        match = item
      }
    }
    return match
  }, [sim.snrDb])

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Flagship Architecture"
        title="Adaptive Modulation"
        description="Autonomous closed-loop Link Adaptation (AMC). Maximizes channel throughput while strictly enforcing target Bit Error Rates under dynamic channel fading."
      />

      {/* Pro Dynamic Channel Walk & AMC Banner */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded border border-mark/40 bg-mark/5 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded bg-mark/10 text-mark">
            <Radio size={20} className={isWalking ? 'animate-pulse' : ''} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-cond text-[16px] font-bold text-ink-900">Dynamic Fading Channel Walk</span>
              <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${isWalking ? 'bg-trace-green/20 text-trace-green' : 'bg-chassis-200 text-ink-500'}`}>
                {isWalking ? 'Active Simulation' : 'Paused'}
              </span>
            </div>
            <p className="text-[12px] text-ink-600">
              Simulate real-time multipath propagation fluctuations. Watch the AMC engine autonomously adjust modulation order on the fly.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsWalking(!isWalking)}
          className={`flex items-center gap-2 rounded px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-white shadow-sm transition-all ${
            isWalking ? 'bg-amber-600 hover:bg-amber-700' : 'bg-mark hover:bg-mark-soft'
          }`}
        >
          {isWalking ? <Pause size={14} /> : <Play size={14} />}
          <span>{isWalking ? 'Pause Dynamic Walk' : 'Start Dynamic Walk'}</span>
        </button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          {/* Custom Bitstream & Carrier Frequency Panel */}
          <Panel>
            <PanelHeader label="Signal Setup" title="Carrier & Source Bits" />
            <PanelBody className="space-y-4">
              {/* Bitstream Mode Selection */}
              <div>
                <Selector<'random' | 'custom'>
                  label="Source Bitstream"
                  value={bitMode}
                  onChange={setBitMode}
                  columns={2}
                  options={[
                    { label: `Random (${randomBitCount >= 1000000 ? '1M' : randomBitCount.toLocaleString()}b)`, value: 'random' },
                    { label: 'Custom Sequence', value: 'custom' },
                  ]}
                />

                {bitMode === 'random' && (
                  <div className="mt-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="silk">Bit Count</span>
                      <span className="font-mono text-[10px] font-bold text-mark">
                        {randomBitCount >= 1000000 ? '1,000,000 bits (1M)' : `${randomBitCount.toLocaleString()} bits`}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                      {[
                        { label: '1,000', value: 1000, desc: 'Fast' },
                        { label: '10,000', value: 10000, desc: 'Standard' },
                        { label: '1,000,000', value: 1000000, desc: '1M Bits' },
                      ].map((b) => (
                        <button
                          key={b.value}
                          type="button"
                          onClick={() => setRandomBitCount(b.value)}
                          className={`rounded px-1.5 py-1 text-center transition-all ${
                            randomBitCount === b.value
                              ? 'bg-ink-900 text-chassis-50 font-bold shadow-sm'
                              : 'border border-chassis-300 bg-chassis-100 text-ink-600 hover:bg-chassis-200'
                          }`}
                        >
                          <div>{b.label}</div>
                          <div className="text-[9px] opacity-75">{b.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {bitMode === 'custom' && (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="silk">Binary Sequence</span>
                      <span className="font-mono text-[10px] text-ink-400">{customBits.length} bits</span>
                    </div>
                    <input
                      type="text"
                      value={customBits}
                      onChange={(e) => setCustomBits(e.target.value.replace(/[^01]/g, ''))}
                      placeholder="Enter 0s and 1s..."
                      className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] tracking-wider text-ink-900 focus:border-ink-900 focus:bg-white"
                    />
                    <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => setCustomBits('1010101010101010')}
                        className="rounded border border-chassis-300 bg-chassis-100 px-2 py-0.5 text-ink-600 hover:bg-chassis-200"
                      >
                        1010 Clock
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomBits('1101001001101001')}
                        className="rounded border border-chassis-300 bg-chassis-100 px-2 py-0.5 text-ink-600 hover:bg-chassis-200"
                      >
                        PRBS Sequence
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomBits('1111000011110000')}
                        className="rounded border border-chassis-300 bg-chassis-100 px-2 py-0.5 text-ink-600 hover:bg-chassis-200"
                      >
                        Square Pulse
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Carrier Frequency Slider & Numeric Input */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="silk">Carrier Frequency (fc)</span>
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <input
                      type="number"
                      min={2}
                      max={40}
                      value={carrierFreqKHz}
                      onChange={(e) => setCarrierFreqKHz(Math.max(2, Math.min(40, Number(e.target.value) || 2)))}
                      className="w-14 border border-chassis-300 bg-chassis-50 px-1.5 py-0.5 text-right font-bold text-ink-900"
                    />
                    <span className="text-ink-500">kHz</span>
                  </div>
                </div>
                <Slider
                  label=""
                  value={carrierFreqKHz}
                  min={2}
                  max={40}
                  step={1}
                  unit=" kHz"
                  onChange={setCarrierFreqKHz}
                  ticks={[2, 10, 20, 30, 40]}
                />
                <div className="mt-1 flex flex-wrap gap-1 font-mono text-[10px]">
                  {[5, 10, 15, 20, 30].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCarrierFreqKHz(f)}
                      className={`rounded px-2 py-0.5 ${
                        carrierFreqKHz === f
                          ? 'bg-ink-900 text-chassis-50 font-bold'
                          : 'border border-chassis-300 bg-chassis-100 text-ink-600 hover:bg-chassis-200'
                      }`}
                    >
                      {f} kHz
                    </button>
                  ))}
                </div>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Inputs" title="Channel & Link State (CSI)" />
            <PanelBody className="space-y-5">
              <Slider label="Current CSI SNR" value={sim.snrDb} min={0} max={30} step={0.5} unit=" dB" onChange={sim.setSnrDb} ticks={[0, 10, 20, 30]} />

              {/* Strategy Policy Selector */}
              <div>
                <label className="silk mb-1.5 block text-ink-700">Link Adaptation Policy</label>
                <div className="space-y-1.5">
                  {[
                    { id: 'conservative', label: 'Conservative (URLLC)', target: '1e-4', desc: 'Ultra-reliable zero-loss priority' },
                    { id: 'balanced', label: 'Balanced (5G Cellular)', target: '1e-3', desc: 'Standard 3GPP cellular BLER' },
                    { id: 'throughput', label: 'High Throughput (eMBB)', target: '1e-2', desc: 'Aggressive data rate maximization' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPolicyMode(p.id as any)}
                      className={`w-full rounded border p-2 text-left transition-all ${
                        policyMode === p.id
                          ? 'border-mark bg-mark/10 text-ink-900 shadow-xs ring-1 ring-mark/30'
                          : 'border-chassis-300 bg-chassis-100/70 text-ink-600 hover:bg-chassis-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-cond text-[13px] font-bold">{p.label}</span>
                        <span className="font-mono text-[10px] text-mark font-semibold">BER ≤ {p.target}</span>
                      </div>
                      <div className="text-[10px] text-ink-500 mt-0.5">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Selector<ChannelId> label="Channel Model" value={sim.channel} onChange={sim.setChannel} columns={2}
                  options={CHANNEL_REGISTRY.map((c) => ({ label: c.label, value: c.id as ChannelId }))} />
                <div className="mt-2 border border-chassis-300 bg-chassis-100 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-500">
                  {CHANNEL_REGISTRY.find((c) => c.id === sim.channel)?.description}
                </div>
              </div>

              <Selector<BerSource> label="Evaluation Metric" value={berSource} onChange={setBerSource}
                options={[{ label: 'Theoretical', value: 'THEORETICAL' }, { label: 'Simulated', value: 'SIMULATED' }]} />
              <p className="border-t border-chassis-300 pt-3 text-[11px] leading-relaxed text-ink-500">
                {berSource === 'THEORETICAL'
                  ? 'Closed-form Q-function / erf error boundaries — instantaneous and accurate at deep fades.'
                  : `Real Monte Carlo pipeline running ${(bitMode === 'random' ? randomBitCount : activeBits.length).toLocaleString()} bits through the physical channel chain.`}
              </p>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Demonstration" title="Adaptation Timeline" dense />
            <PanelBody className="space-y-3">
              <p className="text-[11px] leading-relaxed text-ink-500">
                Executes the adaptation policy across a multi-step SNR drop sequence to observe the hysteresis and scheme handoffs.
              </p>
              <RunButton variant="secondary" className="w-full"
                onClick={() => setTimeline(buildAdaptationTimeline(DEFAULT_SEQUENCE, sim.targetBer, berSource, sim.channel))}>
                Run {DEFAULT_SEQUENCE.join(' → ')} dB ({sim.channel})
              </RunButton>
            </PanelBody>
          </Panel>

          <HowItWorks title="Adaptive Modulation System Architecture"
            steps={[
              'Sense instantaneous Channel State Information (CSI / SNR).',
              'Quantize channel quality into 3GPP CQI Index (1–15).',
              'Calculate bit error rate (BER) for all 4 candidate constellations.',
              'Filter candidates against the chosen policy reliability constraint.',
              'Among eligible candidates, select the highest spectral efficiency.',
              'Transmit at maximum effective goodput (Reff = η · (1 - BER)).',
              'Fallback to BPSK with warning if no candidate satisfies the constraint.',
            ]}
            note="Reliability constraint always takes precedence over modulation order." />
        </div>

        <div className="space-y-4">
          {/* Decision output & Dynamic Live Scopes */}
          <Panel className={decision.targetMet ? '' : 'border-trace-amber'}>
            <PanelHeader label="Active AMC State" title={decision.headline}
              action={<div className="flex items-center gap-2"><span className="border border-mark/40 bg-mark/10 px-2 py-0.5 font-mono text-[10px] font-bold text-mark uppercase">{sim.channel}</span><SourceTag kind={berSource} /><SourceTag kind="RULE-BASED" /></div>} />
            <PanelBody>
              <div className="grid gap-3 sm:grid-cols-4">
                <Readout label="Active Scheme" value={decision.recommended} tone={decision.targetMet ? 'green' : 'amber'} size="lg" />
                <Readout label="Operating BER" value={chosen.ber.toExponential(2)} tone={decision.targetMet ? 'green' : 'red'} />
                <Readout label="Spectral Eff." value={`${chosen.spectralEfficiency}`} unit="b/sym" />
                <Readout label="Effective Goodput" value={effectiveGoodput} unit="b/sym" tone="cyan" />
              </div>

              {!decision.targetMet && (
                <div className="mt-3 flex items-start gap-2 border border-trace-amber/50 bg-trace-amber/10 px-3 py-2 text-[12px] text-ink-700">
                  <Info size={13} className="mt-0.5 shrink-0 text-trace-amber" />
                  Required reliability not achieved by any available candidate — this is a best-effort fallback, not a valid solution.
                </div>
              )}

              {/* Dual Real-Time Scopes: Constellation + Passband RF Waveform */}
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Screen label={`Active Constellation Scope (${decision.recommended} @ ${sim.snrDb.toFixed(1)} dB)`}>
                  <ConstellationScope scheme={decision.recommended} received={liveRun.rxSymbols} height={190} maxPoints={900} showErrors={false} />
                </Screen>

                <Screen label={`Passband RF Waveform x(t) (${carrierFreqKHz} kHz Carrier)`}>
                  <PassbandScope tx={passbandResult.tx} rx={passbandResult.rx} height={190} />
                </Screen>
              </div>

              {/* Real-time telemetry summary bar */}
              <div className="mt-3 grid gap-3 sm:grid-cols-3 font-mono text-[11px] border border-chassis-200 bg-chassis-100/60 p-3 rounded">
                <div>
                  <span className="silk text-ink-400 block mb-0.5">Active Bitstream</span>
                  <span className="font-bold text-ink-800 truncate block">
                    {bitMode === 'custom' ? `${customBits.slice(0, 16)}${customBits.length > 16 ? '...' : ''} (${customBits.length}b)` : 'PRBS Random (1,000b)'}
                  </span>
                </div>
                <div>
                  <span className="silk text-ink-400 block mb-0.5">Carrier Frequency</span>
                  <span className="font-bold text-mark">{carrierFreqKHz} kHz ({decision.recommended})</span>
                </div>
                <div>
                  <span className="silk text-ink-400 block mb-0.5">Shannon Capacity Limit</span>
                  <span className="font-bold text-trace-green">{shannonCapacity} b/s/Hz (Goodput: {effectiveGoodput})</span>
                </div>
              </div>

              <div className="mt-3 border-l-2 border-mark bg-chassis-100 px-4 py-3">
                <div className="silk mb-1 text-mark">Link Adaptation Logic & Rationale</div>
                <p className="text-[13px] leading-relaxed text-ink-700">{decision.explanation}</p>
              </div>
            </PanelBody>
          </Panel>

          {/* 3GPP LTE / 5G NR CQI Feedback Mapping Table */}
          <Panel>
            <PanelHeader
              label="Standard Reference"
              title="3GPP LTE / 5G NR Channel Quality Indicator (CQI) Mapping Table"
              action={<span className="font-mono text-[10px] text-mark font-bold">Active: CQI {activeCqi.cqi}</span>}
            />
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-chassis-100 border-b border-chassis-300">
                  <tr>
                    {['CQI Index', 'Modulation', 'Code Rate × 1024', 'Efficiency (bits/symbol)', 'Min SNR (dB)', 'Link Status'].map((h) => (
                      <th key={h} className="px-3.5 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CQI_TABLE.map((row) => {
                    const isActive = row.cqi === activeCqi.cqi
                    return (
                      <tr
                        key={row.cqi}
                        className={`border-b border-chassis-200 font-mono text-[11px] transition-colors ${
                          isActive ? 'bg-mark/15 font-bold text-ink-900 ring-1 ring-mark/40' : 'hover:bg-chassis-100/50 text-ink-700'
                        }`}
                      >
                        <td className="px-3.5 py-1.5 flex items-center gap-1.5">
                          {isActive && <span className="h-2 w-2 rounded-full bg-mark" />}
                          <span>CQI {row.cqi}</span>
                        </td>
                        <td className="px-3.5 py-1.5">{row.mod}</td>
                        <td className="px-3.5 py-1.5 text-ink-500">{row.codeRate}</td>
                        <td className="px-3.5 py-1.5">{row.eff.toFixed(2)}</td>
                        <td className="px-3.5 py-1.5">{row.minSnr} dB</td>
                        <td className="px-3.5 py-1.5">
                          {isActive ? (
                            <span className="rounded bg-mark px-1.5 py-0.5 text-[9px] uppercase text-white font-sans">
                              Active CQI
                            </span>
                          ) : sim.snrDb >= row.minSnr ? (
                            <span className="text-[10px] text-trace-green font-semibold">Available</span>
                          ) : (
                            <span className="text-[10px] text-ink-400">Below SNR</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Candidate evaluation table */}
          <Panel>
            <PanelHeader label="Evaluation" title="Candidate Constellation Assessment"
              action={<span className="font-mono text-[10px] text-ink-400">Target BER ≤ {sim.targetBer.toExponential(0)}</span>} />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-chassis-300 bg-chassis-100">
                    {['Scheme', 'Bits/Symbol', 'Spectral Eff.', 'BER', 'vs Target', 'Status'].map((h) => (
                      <th key={h} className="px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {decision.candidates.map((c) => {
                    const selected = c.scheme === decision.recommended
                    return (
                      <tr key={c.scheme} className={`border-b border-chassis-200 ${selected ? 'bg-mark/[0.06]' : ''}`}>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            {selected && <span className="h-3 w-[3px] bg-mark" />}
                            <span className={`font-mono text-[13px] ${selected ? 'font-bold text-ink-900' : 'font-medium text-ink-700'}`}>{c.scheme}</span>
                            {selected && <span className="font-mono text-[9px] uppercase tracking-wider text-mark">selected</span>}
                          </div>
                        </td>
                        <td className="readout px-4 py-2.5 font-mono text-[12px] text-ink-500">{c.bitsPerSymbol}</td>
                        <td className="readout px-4 py-2.5 font-mono text-[12px] text-ink-500">{c.spectralEfficiency} b/sym</td>
                        <td className="readout px-4 py-2.5 font-mono text-[12px] text-ink-900">
                          {c.censored ? `< ${c.ber === 0 ? '5.0e-5' : c.ber.toExponential(2)}` : c.ber.toExponential(2)}
                        </td>
                        <td className="readout px-4 py-2.5 font-mono text-[11px] text-ink-400">
                          {c.ber <= sim.targetBer ? '≤ target' : `${(c.ber / sim.targetBer).toFixed(0)}× over`}
                        </td>
                        <td className="px-4 py-2.5"><PassFail pass={c.pass} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Decision flow + trade-off */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader label="Logic" title="Decision Flow" />
              <PanelBody>
                <Screen graticule={false} className="p-4">
                  <div className="space-y-1">
                    <FlowStage text={`Channel condition: ${sim.snrDb.toFixed(1)} dB`} />
                    <FlowArrow />
                    {decision.candidates.map((c) => (
                      <div key={c.scheme} className="flex items-center justify-between border border-screen-600 px-2.5 py-1">
                        <span className="font-mono text-[11px] text-trace-green/80">Evaluate {c.scheme}</span>
                        <span className={`font-mono text-[10px] font-semibold ${c.pass ? 'text-trace-green' : 'text-trace-red'}`}>{c.pass ? 'PASS' : 'FAIL'}</span>
                      </div>
                    ))}
                    <FlowArrow />
                    <FlowStage text={`Filter: BER ≤ ${sim.targetBer.toExponential(0)}`} />
                    <FlowArrow />
                    <FlowStage text={`${decision.candidates.filter((c) => c.pass).length} scheme(s) valid`} />
                    <FlowArrow />
                    <FlowStage text="Select highest spectral efficiency" />
                    <FlowArrow />
                    <div className="border border-trace-green/50 bg-trace-green/10 px-2.5 py-1.5 text-center font-mono text-[12px] font-bold text-trace-green">
                      {decision.recommended}
                    </div>
                  </div>
                </Screen>
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader label="Trade-off" title="Reliability vs Data Rate" />
              <PanelBody className="space-y-3">
                {decision.candidates.map((c) => {
                  const relPct = Math.max(2, Math.min(100, (Math.log10(sim.targetBer / Math.max(c.ber, 1e-12)) + 2) * 25))
                  const ratePct = (c.spectralEfficiency / 6) * 100
                  return (
                    <div key={c.scheme} className={`border px-3 py-2 ${c.scheme === decision.recommended ? 'border-mark bg-mark/[0.05]' : 'border-chassis-300'}`}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono text-[12px] font-semibold text-ink-900">{c.scheme}</span>
                        <PassFail pass={c.pass} />
                      </div>
                      <Bar label="Reliability margin" pct={c.pass ? relPct : 0} tone="bg-trace-green" />
                      <Bar label="Data rate" pct={ratePct} tone="bg-trace-blue" />
                    </div>
                  )
                })}
                <p className="text-[11px] leading-relaxed text-ink-500">
                  Data rate rises steadily with modulation order, but reliability margin collapses to zero the moment a
                  scheme fails the target — which is why the highest bar is not automatically the right answer.
                </p>
              </PanelBody>
            </Panel>
          </div>

          {timeline && (
            <Panel>
              <PanelHeader label="Demonstration" title="Adaptation Timeline"
                action={<RunButton variant="secondary" onClick={() => setTimeline(null)}>Clear</RunButton>} />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-chassis-300 bg-chassis-100">
                      {['SNR', 'Target BER', 'Selected', 'BER', 'Met', 'Reason'].map((h) => (
                        <th key={h} className="px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {timeline.map((row, i) => (
                      <tr key={i} className="border-b border-chassis-200">
                        <td className="readout px-4 py-2 font-mono text-[12px] font-semibold text-ink-900">{row.snrDb} dB</td>
                        <td className="readout px-4 py-2 font-mono text-[11px] text-ink-500">{row.targetBer.toExponential(0)}</td>
                        <td className="px-4 py-2 font-mono text-[12px] font-bold text-mark">{row.selected}</td>
                        <td className="readout px-4 py-2 font-mono text-[11px] text-ink-700">{row.ber.toExponential(2)}</td>
                        <td className="px-4 py-2"><PassFail pass={row.targetMet} /></td>
                        <td className="px-4 py-2 text-[11px] text-ink-500">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}

function FlowStage({ text }: { text: string }) {
  return <div className="border border-screen-600 bg-screen-800 px-2.5 py-1 font-mono text-[11px] text-trace-green/75">{text}</div>
}
function FlowArrow() {
  return <div className="flex justify-center py-0.5"><ArrowDown size={11} className="text-trace-green/35" /></div>
}
function Bar({ label, pct, tone }: { label: string; pct: number; tone: string }) {
  return (
    <div className="mb-1">
      <div className="mb-0.5 flex justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">
        <span>{label}</span>
      </div>
      <div className="h-1.5 w-full bg-chassis-200">
        <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
