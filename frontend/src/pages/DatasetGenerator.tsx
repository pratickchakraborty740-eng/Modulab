import React, { useState } from 'react'
import { Download, Loader2, Play } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { Slider, Dropdown, Selector, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { generateDataset, datasetStats, downloadCsv, type DatasetStats } from '../services/datasetGenerator'
import { ACTIVE_SCHEMES } from '../simulation/modulation/registry'
import { useSimulation } from '../state/SimulationContext'
import type { DatasetRow, ModulationScheme } from '../types'

export function DatasetGenerator() {
  const sim = useSimulation()
  const [samples, setSamples] = useState(300)
  const [snrMin, setSnrMin] = useState(0)
  const [snrMax, setSnrMax] = useState(30)
  const [mode, setMode] = useState<'SIMULATED' | 'THEORETICAL'>('SIMULATED')
  const [enabled, setEnabled] = useState<Record<ModulationScheme, boolean>>({ BPSK: true, QPSK: true, '16-QAM': true, '64-QAM': true })
  const [rows, setRows] = useState<DatasetRow[] | null>(null)
  const [stats, setStats] = useState<DatasetStats | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)

  const schemes = ACTIVE_SCHEMES.filter((s) => enabled[s])

  const generate = async () => {
    setBusy(true); setRows(null); setStats(null); setProgress(0)
    try {
      const data = await generateDataset(
        { samples, snrMin, snrMax, targetBer: sim.targetBer, schemes, mode, bitsPerRow: 4000 },
        (done, total) => setProgress(Math.round((done / total) * 100))
      )
      setRows(data)
      setStats(datasetStats(data, mode))
    } finally { setBusy(false) }
  }

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Analysis" title="Dataset Generator"
        description="Produces labelled rows by running the communication chain across randomly sampled channel conditions, for training the models in the AI / ML Lab." />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Setup" title="Generation Parameters" />
            <PanelBody className="space-y-5">
              <Selector<'SIMULATED' | 'THEORETICAL'> label="BER Source" value={mode} onChange={setMode}
                options={[{ label: 'Simulated', value: 'SIMULATED' }, { label: 'Theoretical', value: 'THEORETICAL' }]} />
              <Slider label="Number of Samples" value={samples} min={50} max={1500} step={50} onChange={setSamples} ticks={[50, 1500]} />
              <Slider label="SNR Range — Min" value={snrMin} min={0} max={snrMax - 1} unit=" dB" onChange={setSnrMin} ticks={[0, 29]} />
              <Slider label="SNR Range — Max" value={snrMax} min={snrMin + 1} max={30} unit=" dB" onChange={setSnrMax} ticks={[1, 30]} />
              <Dropdown label="Target BER" value={String(sim.targetBer)} onChange={(v) => sim.setTargetBer(parseFloat(v))}
                options={[{ label: '1e-2', value: '0.01' }, { label: '1e-3', value: '0.001' }, { label: '1e-4', value: '0.0001' }]} />
              <div>
                <div className="silk mb-1.5">Schemes Considered</div>
                <div className="space-y-1">
                  {ACTIVE_SCHEMES.map((s) => (
                    <label key={s} className="flex cursor-pointer items-center gap-2 border border-chassis-300 bg-chassis-50 px-2.5 py-1.5">
                      <input type="checkbox" checked={enabled[s]} onChange={(e) => setEnabled({ ...enabled, [s]: e.target.checked })} className="accent-mark" />
                      <span className="font-mono text-[12px] text-ink-900">{s}</span>
                    </label>
                  ))}
                </div>
              </div>

              <RunButton onClick={generate} disabled={busy || schemes.length === 0} className="w-full">
                {busy ? <><Loader2 size={13} className="animate-spin" /> Generating… {progress}%</> : <><Play size={13} /> Generate Dataset</>}
              </RunButton>
              {busy && <div className="h-1 w-full bg-chassis-200"><div className="h-full bg-mark transition-all" style={{ width: `${progress}%` }} /></div>}

              <RunButton variant="secondary" className="w-full" disabled={!rows} onClick={() => rows && downloadCsv(rows)}>
                <Download size={13} /> Download CSV
              </RunButton>
            </PanelBody>
          </Panel>

          <HowItWorks title="How rows are produced"
            steps={[
              'Draw a random SNR within the selected range and a random noise level.',
              'Shift the effective SNR according to that noise level.',
              mode === 'SIMULATED' ? 'Run 4,000 bits through the chain for each scheme and count errors.' : 'Evaluate the closed-form BER for each scheme.',
              'Apply the reliability constraint against the target BER.',
              'Label the row with the highest-order scheme that passed.',
            ]}
            note="Labels come from the same reliability-first rule the adaptive engine uses, so a trained model is learning that rule from simulation evidence." />
        </div>

        <div className="space-y-4">
          {stats && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Readout label="Rows" value={stats.rows.toLocaleString()} tone="cyan" size="lg" />
                <Readout label="SNR Range" value={`${stats.snrRange[0].toFixed(1)}–${stats.snrRange[1].toFixed(1)}`} unit="dB" />
                <Readout label="Classes" value={String(Object.keys(stats.labelCounts).length)} />
                <Readout label="Source" value={stats.mode === 'SIMULATED' ? 'SIM' : 'THEORY'} tone="amber" />
              </div>

              <Panel>
                <PanelHeader label="Statistics" title="Label Distribution" action={<SourceTag kind={stats.mode} />} />
                <PanelBody className="space-y-2">
                  {Object.entries(stats.labelCounts).sort((a, b) => b[1] - a[1]).map(([label, count]) => (
                    <div key={label}>
                      <div className="mb-1 flex justify-between font-mono text-[11px] text-ink-600">
                        <span>{label}</span><span>{count} rows ({((count / stats.rows) * 100).toFixed(1)}%)</span>
                      </div>
                      <div className="h-1.5 w-full bg-chassis-200"><div className="h-full bg-trace-blue" style={{ width: `${(count / stats.rows) * 100}%` }} /></div>
                    </div>
                  ))}
                </PanelBody>
              </Panel>
            </>
          )}

          <Panel>
            <PanelHeader label="Preview" title={rows ? `First 40 of ${rows.length} rows` : 'Dataset Preview'} />
            {!rows ? (
              <PanelBody>
                <Screen className="flex h-[280px] items-center justify-center">
                  <div className="text-center font-mono text-[12px] text-trace-green/50">Generate a dataset to preview rows</div>
                </Screen>
              </PanelBody>
            ) : (
              <div className="max-h-[460px] overflow-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0">
                    <tr className="border-b border-chassis-300 bg-chassis-100">
                      {['SNR', 'Noise', 'BER_BPSK', 'BER_QPSK', 'BER_16QAM', 'BER_64QAM', 'Target', 'Best'].map((h) => (
                        <th key={h} className="whitespace-nowrap px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 40).map((r, i) => (
                      <tr key={i} className="border-b border-chassis-200">
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-900">{r.snr.toFixed(1)}</td>
                        <td className="px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.noise}</td>
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.ber_bpsk.toExponential(1)}</td>
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.ber_qpsk.toExponential(1)}</td>
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.ber_16qam.toExponential(1)}</td>
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-500">{r.ber_64qam.toExponential(1)}</td>
                        <td className="readout px-3 py-1.5 font-mono text-[11px] text-ink-400">{r.target_ber.toExponential(0)}</td>
                        <td className="px-3 py-1.5 font-mono text-[11px] font-semibold text-mark">{r.best_modulation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
