import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Play, AlertTriangle, Loader2, Plus, Trash2 } from 'lucide-react'
import { NotFound } from './NotFound'
import { SCHEME_EXPERIMENT, schemeToSlug, slugToScheme } from '../navigation'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout, PassFail } from '../components/UI/Readout'
import { Slider, Selector, Dropdown, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { ConstellationScope, ConstellationLegend } from '../components/Charts/ConstellationScope'
import { SignalTrace, BitCompare } from '../components/Charts/SignalTrace'
import { PassbandScope, SpectrumScope } from '../components/Charts/PassbandScope'
import { MAX_CARRIERS, buildPassband, hasErrors, nextCarrierFrequency, validateCarriers, type Carrier, type PassbandResult } from '../simulation/passband'
import { useSimulation } from '../state/SimulationContext'
import { runPipeline, type PipelineResult } from '../simulation/pipeline'
import { generateRandomBits, validateBinaryString } from '../simulations/simulationRunner'
import { ACTIVE_SCHEMES, getSpec } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY } from '../simulation/channel/registry'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import type { ModulationScheme } from '../types'

const BIT_COUNTS = [100, 1000, 10000, 100000]

/**
 * /modulation-lab/:scheme. The URL decides the modulation. Switching to another scheme remounts the
 * experiment (key), which resets its run results, custom bits and carrier setup; the shared SNR,
 * target BER and bit count live in SimulationContext and are deliberately kept.
 */
export function ModulationLab() {
  const { scheme } = useParams()
  const resolved = slugToScheme(scheme)
  if (!resolved) return <NotFound title="Unknown modulation" message="That modulation experiment does not exist. Choose BPSK, QPSK, 16-QAM or 64-QAM from the Modulation Lab." />
  return <ModulationExperiment key={resolved} scheme={resolved} />
}

function ModulationExperiment({ scheme }: { scheme: ModulationScheme }) {
  const sim = useSimulation()
  const navigate = useNavigate()
  const [inputMode, setInputMode] = useState<'RANDOM' | 'CUSTOM'>('RANDOM')
  const [customBits, setCustomBits] = useState('1011001010110010')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PipelineResult | null>(null)

  // Carrier configuration. Carrier 1 is the primary; each extra carrier carries its own independent stream.
  const [symbolRate, setSymbolRate] = useState(1)                       // kBd
  const [carriers, setCarriers] = useState<Carrier[]>([{ id: 'c1', frequencyKHz: 10 }])
  const [passband, setPassband] = useState<{
    tx: PassbandResult; rx: PassbandResult; symbolRate: number
    runs: { id: string; frequencyKHz: number; result: PipelineResult }[]
  } | null>(null)
  const carrierIssues = useMemo(() => validateCarriers(carriers, symbolRate), [carriers, symbolRate])
  const nextId = React.useRef(2)

  const updateCarrier = (id: string, frequencyKHz: number) =>
    setCarriers((cs) => cs.map((c) => (c.id === id ? { ...c, frequencyKHz } : c)))
  const addCarrier = () => setCarriers((cs) => cs.length >= MAX_CARRIERS ? cs
    : [...cs, { id: `c${nextId.current++}`, frequencyKHz: nextCarrierFrequency(cs, symbolRate) }])
  const removeCarrier = (id: string) => setCarriers((cs) => (cs.length > 1 ? cs.filter((c) => c.id !== id) : cs))

  useEffect(() => { sim.setScheme(scheme); if (sim.pendingPreset) sim.consumePreset() }, [scheme])

  const run = () => {
    setError(null)
    if (hasErrors(carrierIssues)) { setError('Fix the carrier settings highlighted in the Carrier panel before running.'); return }
    let bits: number[]

    if (inputMode === 'CUSTOM') {
      const v = validateBinaryString(customBits)
      if (!v.valid || !v.bits) { setError(v.error ?? 'Invalid binary input.'); return }
      const k = getSpec(scheme).bitsPerSymbol
      if (v.bits.length < k) { setError(`${scheme} needs at least ${k} bits to form one symbol.`); return }
      bits = v.bits
    } else {
      bits = generateRandomBits(sim.bitCount, Date.now() % 1000000)
    }

    setRunning(true)
    // Defer so the running state paints before a large run blocks the thread.
    setTimeout(() => {
      try {
        const seed = Date.now() % 99991
        const res = runPipeline(bits, scheme, sim.snrDb, seed, 64, sim.channel)
        setResult(res)
        sim.setLastRun(res)

        // One complete simulation per carrier: the primary uses the run above, each extra carrier gets its
        // own random bits (same length) and its own noise realisation.
        const runs = carriers.map((c, idx) => ({
          id: c.id, frequencyKHz: c.frequencyKHz,
          result: idx === 0 ? res : runPipeline(generateRandomBits(bits.length, seed + idx * 7919), scheme, sim.snrDb, seed + idx * 104729, 64, sim.channel),
        }))
        setPassband({
          tx: buildPassband(runs.map((r) => r.result.txSymbols), carriers, symbolRate),
          rx: buildPassband(runs.map((r) => r.result.rxSymbols), carriers, symbolRate),
          symbolRate, runs,
        })
        const decision = selectAdaptiveModulation({ snrDb: sim.snrDb, targetBer: sim.targetBer, channel: sim.channel })
        sim.recordRun({
          source: 'Modulation Lab', modulation: scheme, snrDb: sim.snrDb, channel: sim.channel,
          ber: res.ber, bitCount: res.totalBits, errorCount: res.errorBits, targetBer: sim.targetBer,
          recommendation: decision.recommended, recommendationMet: decision.targetMet,
          experimentId: SCHEME_EXPERIMENT[scheme],
        })
      } catch {
        setError('Simulation failed. Check the parameters and try again.')
      } finally {
        setRunning(false)
      }
    }, 20)
  }

  const spec = getSpec(scheme)
  const meetsTarget = result ? result.ber <= sim.targetBer : false

  const symbolErrorFlags = useMemo(() => {
    if (!result) return undefined
    const k = spec.bitsPerSymbol
    return Array.from({ length: result.symbolCount }, (_, s) => {
      for (let b = 0; b < k; b++) {
        const i = s * k + b
        if (result.txBits[i] !== result.rxBits[i]) return true
      }
      return false
    })
  }, [result, spec.bitsPerSymbol])

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Modulation Lab"
        title={`${scheme} Experiment`}
        description="Runs the complete chain and exposes every intermediate stage: bit grouping, symbol mapping, I/Q values, channel effect, demodulation and measured BER."
        actions={<>
          <Link to={`/virtual-lab/${SCHEME_EXPERIMENT[scheme]}`} className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Virtual experiment</Link>
          <Link to={`/quiz/${SCHEME_EXPERIMENT[scheme]}`} className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Take quiz</Link>
        </>}
      />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        {/* Control column */}
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Setup" title="Transmit Parameters" />
            <PanelBody className="space-y-5">
              <Selector<ModulationScheme> label="Modulation" value={scheme} onChange={(s) => navigate(`/modulation-lab/${schemeToSlug(s)}`)} columns={4}
                options={ACTIVE_SCHEMES.map((s) => ({ label: s.replace('-QAM', 'Q'), value: s }))} />
              <div className="border border-chassis-300 bg-chassis-100 px-2.5 py-2 font-mono text-[10px] text-ink-500">
                {spec.bitsPerSymbol} bits/symbol · {spec.order} points
              </div>

              <Selector<'RANDOM' | 'CUSTOM'> label="Input Source" value={inputMode} onChange={setInputMode}
                options={[{ label: 'Random', value: 'RANDOM' }, { label: 'Custom', value: 'CUSTOM' }]} />

              {inputMode === 'RANDOM' ? (
                <Dropdown label="Number of Bits" value={String(sim.bitCount)} onChange={(v) => sim.setBitCount(parseInt(v))}
                  options={BIT_COUNTS.map((b) => ({ label: b.toLocaleString(), value: String(b) }))} />
              ) : (
                <div>
                  <div className="silk mb-1.5">Custom Binary Sequence</div>
                  <textarea value={customBits} onChange={(e) => setCustomBits(e.target.value)} rows={3} spellCheck={false}
                    className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-2 font-mono text-[12px] text-ink-900 outline-none focus:border-mark" />
                  <div className="mt-1 font-mono text-[10px] text-ink-400">{customBits.replace(/[^01]/g, '').length} valid bits</div>
                </div>
              )}

              <Slider label="SNR" value={sim.snrDb} min={0} max={30} step={0.5} unit=" dB" onChange={sim.setSnrDb} ticks={[0, 10, 20, 30]} />

              <div>
                <Selector label="Channel" value={sim.channel} onChange={sim.setChannel} columns={4}
                  options={CHANNEL_REGISTRY.map((c) => ({ label: c.label, value: c.id }))} />
                <div className="mt-1.5 border border-chassis-300 bg-chassis-100 px-2 py-1 font-mono text-[10px] text-ink-500">
                  {CHANNEL_REGISTRY.find((c) => c.id === sim.channel)?.description}
                </div>
              </div>

              <Dropdown label="Target BER" value={String(sim.targetBer)} onChange={(v) => sim.setTargetBer(parseFloat(v))}
                options={[{ label: '1e-2', value: '0.01' }, { label: '1e-3', value: '0.001' }, { label: '1e-4', value: '0.0001' }]} />

              {error && (
                <div className="flex items-start gap-2 border border-trace-red/40 bg-trace-red/5 px-2.5 py-2 text-[12px] text-trace-red">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" />{error}
                </div>
              )}

              <RunButton onClick={run} disabled={running} className="w-full">
                {running ? <><Loader2 size={13} className="animate-spin" /> Running Simulation…</> : <><Play size={13} /> Run Simulation</>}
              </RunButton>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Setup" title="Carrier Frequency"
              action={<span className="font-mono text-[10px] text-ink-400">{carriers.length}/{MAX_CARRIERS} carriers</span>} />
            <PanelBody className="space-y-4">
              <div>
                <label htmlFor="symbol-rate" className="silk mb-1.5 block">Symbol Rate (kBd)</label>
                <input id="symbol-rate" type="number" min={0.1} step={0.1} value={Number.isFinite(symbolRate) ? symbolRate : ''}
                  onChange={(e) => setSymbolRate(parseFloat(e.target.value))}
                  className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none focus:border-mark" />
              </div>

              <div>
                <div className="silk mb-1.5">Carrier Presets</div>
                <div className="flex flex-wrap gap-1.5">
                  {[5, 10, 20, 50].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateCarrier(carriers[0].id, f)}
                      className="border border-chassis-300 bg-chassis-50 px-2 py-0.5 font-mono text-[11px] text-ink-600 hover:border-mark hover:text-mark"
                    >
                      {f} kHz
                    </button>
                  ))}
                </div>
              </div>

              <ul className="space-y-2.5">
                {carriers.map((c, idx) => {
                  const mine = carrierIssues.filter((i) => i.carrierId === c.id)
                  const invalid = mine.some((i) => i.level === 'error')
                  return (
                    <li key={c.id}>
                      <label htmlFor={`fc-${c.id}`} className="silk mb-1.5 flex items-center justify-between">
                        <span>{idx === 0 ? 'Carrier 1 (primary)' : `Carrier ${idx + 1} (extra)`} · kHz</span>
                        {Number.isFinite(c.frequencyKHz) && symbolRate > 0 && <span className="normal-case tracking-normal text-ink-400">{(c.frequencyKHz / symbolRate).toFixed(1)} cycles/symbol</span>}
                      </label>
                      <div className="flex gap-1.5">
                        <input id={`fc-${c.id}`} type="number" min={0} step={0.5} value={Number.isFinite(c.frequencyKHz) ? c.frequencyKHz : ''}
                          aria-invalid={invalid} aria-describedby={mine.length ? `fc-${c.id}-msg` : undefined}
                          onChange={(e) => updateCarrier(c.id, parseFloat(e.target.value))}
                          className={`min-w-0 flex-1 border bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none focus:border-mark ${invalid ? 'border-trace-red' : 'border-chassis-300'}`} />
                        {carriers.length > 1 && (
                          <button type="button" onClick={() => removeCarrier(c.id)} aria-label={`Remove carrier ${idx + 1}`}
                            className="border border-chassis-300 bg-chassis-50 px-2 text-ink-500 hover:border-trace-red hover:text-trace-red"><Trash2 size={13} aria-hidden="true" /></button>
                        )}
                      </div>
                      {mine.length > 0 && (
                        <div id={`fc-${c.id}-msg`} className="mt-1 space-y-0.5">
                          {mine.map((i, k) => <p key={k} className={`text-[11px] leading-snug ${i.level === 'error' ? 'text-trace-red' : 'text-ink-500'}`}>{i.level === 'warning' ? 'Note: ' : ''}{i.message}</p>)}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {carrierIssues.filter((i) => !i.carrierId).map((i, k) => <p key={k} className="text-[11px] text-trace-red">{i.message}</p>)}

              <RunButton variant="secondary" onClick={addCarrier} disabled={carriers.length >= MAX_CARRIERS} className="w-full">
                <Plus size={13} /> Add Carrier
              </RunButton>
              <p className="text-[11px] leading-relaxed text-ink-500">
                Each extra carrier transmits its own independent random bit stream using the selected modulation, and is noised and decoded separately.
              </p>
            </PanelBody>
          </Panel>

          <HowItWorks
            steps={[
              'Generate or read the input binary sequence.',
              `Group bits into blocks of ${spec.bitsPerSymbol}.`,
              'Map each block to an I/Q constellation point using Gray coding.',
              'Add complex Gaussian noise scaled by the SNR setting.',
              'Detect each received point by nearest-neighbour search.',
              'Convert detected symbols back to bits and count mismatches.',
              'BER = error bits / total transmitted bits.',
            ]}
            note="Every number shown on this page is produced by running this chain — none are read from a formula."
          />
        </div>

        {/* Measurement column */}
        <div className="space-y-4">
          {!result ? (
            <Panel>
              <PanelBody>
                <Screen className="flex h-[340px] items-center justify-center">
                  <div className="text-center">
                    <div className="font-mono text-[12px] text-trace-green/55">No measurement</div>
                    <div className="mt-1 font-mono text-[10px] text-trace-green/30">Configure parameters and press RUN SIMULATION</div>
                  </div>
                </Screen>
              </PanelBody>
            </Panel>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Readout label="Measured BER" value={result.ber === 0 ? `< ${(1 / result.totalBits).toExponential(1)}` : result.ber.toExponential(3)} tone={meetsTarget ? 'green' : 'red'} size="lg" />
                <Readout label="Bit Errors" value={result.errorBits.toLocaleString()} tone={result.errorBits > 0 ? 'amber' : 'green'} />
                <Readout label="Total Bits" value={result.totalBits.toLocaleString()} />
                <Readout label="Symbols" value={result.symbolCount.toLocaleString()} />
              </div>

              <div className="flex flex-wrap items-center gap-3 border border-chassis-300 bg-chassis-50 px-4 py-2.5">
                <SourceTag kind="SIMULATED" />
                <span className="font-mono text-[11px] text-ink-500">
                  Target {sim.targetBer.toExponential(0)} —
                </span>
                <PassFail pass={meetsTarget} />
                <span className="ml-auto font-mono text-[10px] text-ink-400">
                  σ² = {result.noiseVariance.toExponential(3)} per dimension
                  {result.droppedBits > 0 && ` · ${result.droppedBits} trailing bit(s) dropped to fill a whole symbol`}
                </span>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel>
                  <PanelHeader label="Stage 05–07" title="Received Constellation" />
                  <PanelBody>
                    <Screen label={`${scheme} · ${sim.snrDb.toFixed(1)} dB`}>
                      <ConstellationScope scheme={scheme} received={result.rxSymbols} errorFlags={symbolErrorFlags} height={300} />
                    </Screen>
                    <div className="mt-2.5">
                      <ConstellationLegend symbolCount={result.symbolCount} errorCount={symbolErrorFlags?.filter(Boolean).length ?? 0} />
                    </div>
                  </PanelBody>
                </Panel>

                <Panel>
                  <PanelHeader label="Stage 05–06" title="Signal (In-phase Component)" />
                  <PanelBody>
                    <Screen label="TX vs RX">
                      <SignalTrace tx={result.txSymbols} rx={result.rxSymbols} height={140} />
                    </Screen>
                    <div className="mt-2.5 flex gap-4 font-mono text-[10px] text-ink-500">
                      <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-green" /> Transmitted</span>
                      <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-amber" /> Received (noisy)</span>
                    </div>
                    <div className="mt-4">
                      <Screen graticule={false} className="p-3">
                        <BitCompare txBits={result.txBits} rxBits={result.rxBits} />
                      </Screen>
                    </div>
                  </PanelBody>
                </Panel>
              </div>

              {passband && (
                <Panel>
                  <PanelHeader label="Stage 04–06" title="Passband Signal"
                    action={<SourceTag kind="SIMULATED" />} />
                  <PanelBody>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div>
                        <div className="silk mb-1.5">Composite waveform · {passband.runs.length} carrier{passband.runs.length > 1 ? 's' : ''}</div>
                        <Screen label="x(t) TX vs RX"><PassbandScope tx={passband.tx} rx={passband.rx} /></Screen>
                        <div className="mt-2 flex gap-4 font-mono text-[10px] text-ink-500">
                          <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-green" /> Transmitted</span>
                          <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-amber" /> Received (noisy symbols)</span>
                        </div>
                      </div>
                      <div>
                        <div className="silk mb-1.5">Transmitted spectrum</div>
                        <Screen label="|X(f)|"><SpectrumScope tx={passband.tx} symbolRateKBd={passband.symbolRate} /></Screen>
                        <div className="mt-2 font-mono text-[10px] text-ink-500">Dashed lines mark the configured carrier frequencies.</div>
                      </div>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <caption className="sr-only">Per-carrier results</caption>
                        <thead>
                          <tr className="border-b border-chassis-300 bg-chassis-100">
                            {['Carrier', 'Frequency', 'Cycles/symbol', 'Bits', 'Errors', 'BER', 'vs target'].map((h) => (
                              <th key={h} scope="col" className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {passband.runs.map((r, idx) => (
                            <tr key={r.id} className="border-b border-chassis-200">
                              <td className="px-3 py-1.5 font-mono text-[11px] font-semibold text-ink-900">{idx + 1}{idx === 0 ? ' (primary)' : ''}</td>
                              <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-700">{r.frequencyKHz} kHz</td>
                              <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{(r.frequencyKHz / passband.symbolRate).toFixed(1)}</td>
                              <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.result.totalBits.toLocaleString()}</td>
                              <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.result.errorBits.toLocaleString()}</td>
                              <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-900">{r.result.ber === 0 ? `< ${(1 / r.result.totalBits).toExponential(1)}` : r.result.ber.toExponential(2)}</td>
                              <td className="px-3 py-1.5"><PassFail pass={r.result.ber <= sim.targetBer} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
                      Rectangular symbol pulses, x(t) = I·cos(2πf<sub>c</sub>t) − Q·sin(2πf<sub>c</sub>t). Noise is applied to the symbols (equivalent-baseband AWGN), so the received
                      waveform is the carrier modulated by the noisy symbols. Time-domain noise, pulse shaping and inter-carrier interference are not modelled.
                      The BER readouts and constellation above are for the primary carrier.
                    </p>
                  </PanelBody>
                </Panel>
              )}

              <Panel>
                <PanelHeader label="Stage 02–08" title="Symbol Mapping Trace"
                  action={<span className="font-mono text-[10px] text-ink-400">first {result.traces.length} symbols</span>} />
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-chassis-300 bg-chassis-100">
                        {['#', 'Bits', 'TX I', 'TX Q', 'RX I', 'RX Q', 'Decoded', ''].map((h) => (
                          <th key={h} className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.traces.slice(0, 16).map((t) => (
                        <tr key={t.index} className={`border-b border-chassis-200 ${t.hasError ? 'bg-trace-red/5' : ''}`}>
                          <td className="px-3 py-1.5 font-mono text-[11px] text-ink-300">{t.index}</td>
                          <td className="px-3 py-1.5 font-mono text-[11px] font-semibold text-ink-900">{t.bits.join('')}</td>
                          <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{t.tx.i.toFixed(3)}</td>
                          <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{t.tx.q.toFixed(3)}</td>
                          <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-700">{t.rx.i.toFixed(3)}</td>
                          <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-700">{t.rx.q.toFixed(3)}</td>
                          <td className={`px-3 py-1.5 font-mono text-[11px] font-semibold ${t.hasError ? 'text-trace-red' : 'text-ink-900'}`}>{t.decodedBits.join('')}</td>
                          <td className="px-3 py-1.5">{t.hasError && <span className="font-mono text-[9px] font-semibold text-trace-red">ERR</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
