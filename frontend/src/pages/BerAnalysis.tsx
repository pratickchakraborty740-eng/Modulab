import React, { useState } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts'
import { Play, Loader2 } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Slider, Dropdown, Selector, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { useSimulation } from '../state/SimulationContext'
import { sweepBerVsSnr, type MonteCarloPoint } from '../simulation/metrics/monteCarlo'
import { generateBerCurve } from '../services/ber'
import { ACTIVE_SCHEMES } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY } from '../simulation/channel/registry'
import type { ModulationScheme } from '../types'

const COLORS: Record<ModulationScheme, string> = {
  BPSK: '#3FD98B', QPSK: '#45C8D4', '16-QAM': '#5A8CD8', '64-QAM': '#E0A03C',
}
const BITS_OPTIONS = [5000, 20000, 50000, 100000]

export function BerAnalysis() {
  const sim = useSimulation()
  const [mode, setMode] = useState<'SIMULATED' | 'THEORETICAL'>('SIMULATED')
  const [enabled, setEnabled] = useState<Record<ModulationScheme, boolean>>({ BPSK: true, QPSK: true, '16-QAM': true, '64-QAM': true })
  const [bitsPerPoint, setBitsPerPoint] = useState(20000)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 31, scheme: '' })
  const [curves, setCurves] = useState<Record<string, MonteCarloPoint[]> | null>(null)

  const active = ACTIVE_SCHEMES.filter((s) => enabled[s])

  const runSweep = async () => {
    if (active.length === 0) return
    setRunning(true)
    setCurves(null)
    const out: Record<string, MonteCarloPoint[]> = {}
    try {
      for (const scheme of active) {
        setProgress({ done: 0, total: 31, scheme })
        out[scheme] = await sweepBerVsSnr(scheme, 0, 30, 1, bitsPerPoint, (done, total) => setProgress({ done, total, scheme }), sim.channel)
      }
      setCurves(out)
    } finally {
      setRunning(false)
    }
  }

  const loadTheoretical = () => {
    const out: Record<string, MonteCarloPoint[]> = {}
    for (const scheme of active) {
      out[scheme] = generateBerCurve(scheme, sim.channel, 0, 30, 1).map((p) => ({
        snr: p.snr, ber: p.ber, bits: 0, errors: 0, censored: false,
      }))
    }
    setCurves(out)
  }

  // Merge curves into Recharts rows. Censored (zero-error) points are omitted
  // rather than plotted at zero, which a log axis cannot represent honestly.
  const chartData = (() => {
    if (!curves) return []
    const snrs = Array.from(new Set(Object.values(curves).flat().map((p) => p.snr))).sort((a, b) => a - b)
    return snrs.map((snr) => {
      const row: Record<string, number | null> = { snr }
      for (const scheme of Object.keys(curves)) {
        const p = curves[scheme].find((q) => q.snr === snr)
        row[scheme] = p && !p.censored && p.ber > 0 ? p.ber : null
      }
      return row
    })
  })()

  const censoredNote = curves
    ? Object.entries(curves).filter(([, pts]) => pts.some((p) => p.censored)).map(([s]) => s)
    : []

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Instrument 04"
        title="BER vs SNR"
        description="Sweeps SNR from 0 to 30 dB and measures the error rate at each step by running the full chain, then plots the resulting waterfall curves."
      />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Sweep" title="Measurement Setup" />
            <PanelBody className="space-y-5">
              <Selector<'SIMULATED' | 'THEORETICAL'> label="Curve Source" value={mode} onChange={setMode}
                options={[{ label: 'Simulated', value: 'SIMULATED' }, { label: 'Theoretical', value: 'THEORETICAL' }]} />

              <Selector label="Channel Model" value={sim.channel} onChange={sim.setChannel} columns={2}
                options={CHANNEL_REGISTRY.map((c) => ({ label: c.label, value: c.id }))} />

              <div>
                <div className="silk mb-1.5">Schemes</div>
                <div className="space-y-1">
                  {ACTIVE_SCHEMES.map((s) => (
                    <label key={s} className="flex cursor-pointer items-center gap-2 border border-chassis-300 bg-chassis-50 px-2.5 py-1.5">
                      <input type="checkbox" checked={enabled[s]} onChange={(e) => setEnabled({ ...enabled, [s]: e.target.checked })} className="accent-mark" />
                      <span className="h-0.5 w-4" style={{ background: COLORS[s] }} />
                      <span className="font-mono text-[12px] text-ink-900">{s}</span>
                    </label>
                  ))}
                </div>
              </div>

              {mode === 'SIMULATED' && (
                <Dropdown label="Bits per SNR point" value={String(bitsPerPoint)} onChange={(v) => setBitsPerPoint(parseInt(v))}
                  options={BITS_OPTIONS.map((b) => ({ label: b.toLocaleString(), value: String(b) }))} />
              )}

              <Dropdown label="Target BER" value={String(sim.targetBer)} onChange={(v) => sim.setTargetBer(parseFloat(v))}
                options={[{ label: '1e-2', value: '0.01' }, { label: '1e-3', value: '0.001' }, { label: '1e-4', value: '0.0001' }]} />

              <RunButton onClick={mode === 'SIMULATED' ? runSweep : loadTheoretical} disabled={running || active.length === 0} className="w-full">
                {running ? <><Loader2 size={13} className="animate-spin" /> Sweeping…</> : <><Play size={13} /> Generate Curves</>}
              </RunButton>

              {running && (
                <div>
                  <div className="mb-1 flex justify-between font-mono text-[10px] text-ink-500">
                    <span>{progress.scheme}</span><span>{progress.done}/{progress.total} dB</span>
                  </div>
                  <div className="h-1 w-full bg-chassis-200">
                    <div className="h-full bg-mark transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
                  </div>
                </div>
              )}
            </PanelBody>
          </Panel>

          <HowItWorks title="How the sweep works"
            steps={[
              'Pick an SNR value in the 0–30 dB range.',
              `Generate ${bitsPerPoint.toLocaleString()} random bits.`,
              'Modulate, add AWGN, demodulate.',
              'Count mismatched bits and divide by the total.',
              'Repeat for every SNR step and every selected scheme.',
            ]}
            note="If a point produces zero errors it is censored, not plotted: zero errors proves only that BER is below 1/bits, it does not measure it." />
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Display" title="BER vs SNR — Logarithmic"
              action={<SourceTag kind={mode} />} />
            <PanelBody>
              <Screen className="p-3">
                <div className="h-[420px] w-full">
                  {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-center">
                      <div>
                        <div className="font-mono text-[12px] text-trace-green/55">No curve data</div>
                        <div className="mt-1 font-mono text-[10px] text-trace-green/30">Select schemes and generate curves</div>
                      </div>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 18, bottom: 14, left: 4 }}>
                        <CartesianGrid stroke="#1B262B" strokeDasharray="2 3" />
                        <XAxis dataKey="snr" stroke="#2A383F" tick={{ fill: '#5C7078', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                          label={{ value: 'SNR (dB)', position: 'insideBottom', offset: -6, fill: '#5C7078', fontSize: 10 }} />
                        <YAxis scale="log" domain={['auto', 1]} allowDataOverflow stroke="#2A383F"
                          tick={{ fill: '#5C7078', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                          tickFormatter={(v) => Number(v).toExponential(0)}
                          label={{ value: 'BER', angle: -90, position: 'insideLeft', fill: '#5C7078', fontSize: 10 }} />
                        <Tooltip contentStyle={{ background: '#0B1013', border: '1px solid #1B262B', borderRadius: 0, fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#E9EFF4' }}
                          formatter={(v: number) => v?.toExponential(2) ?? '—'} labelFormatter={(l) => `SNR ${l} dB`} />
                        <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                        <ReferenceLine y={sim.targetBer} stroke="#DE5E4C" strokeDasharray="4 3"
                          label={{ value: `Target ${sim.targetBer.toExponential(0)}`, fill: '#DE5E4C', fontSize: 10, position: 'insideTopRight' }} />
                        {Object.keys(curves ?? {}).map((s) => (
                          <Line key={s} type="monotone" dataKey={s} stroke={COLORS[s as ModulationScheme]} strokeWidth={1.8}
                            dot={{ r: 1.6 }} connectNulls isAnimationActive={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Screen>

              {censoredNote.length > 0 && (
                <div className="mt-3 border border-trace-amber/40 bg-trace-amber/5 px-3 py-2 font-mono text-[11px] text-ink-600">
                  Curves truncated for {censoredNote.join(', ')}: at high SNR no errors occurred in {bitsPerPoint.toLocaleString()} bits,
                  so the BER is only known to be below {(1 / bitsPerPoint).toExponential(1)}. Increase bits per point to extend the curve.
                </div>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Interpretation" title="Why the curves differ" />
            <PanelBody>
              <p className="text-[13px] leading-relaxed text-ink-700">
                All four curves fall steeply once the SNR is high enough — the characteristic waterfall shape — but they
                are shifted horizontally from each other. BPSK and QPSK sit furthest left because their constellation
                points are widely spaced, so a large noise excursion is needed to cause an error. As the constellation
                grows to 16 and then 64 points at the same average power, the minimum distance between neighbouring
                points shrinks, and progressively more SNR is needed to reach the same error rate.
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-700">
                The point where each curve crosses the target BER line is the practical switching threshold: below that
                SNR the scheme cannot meet the reliability budget, which is precisely the test the adaptive engine applies.
              </p>
            </PanelBody>
          </Panel>
        </div>
      </div>
    </div>
  )
}
