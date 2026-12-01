import React, { useState } from 'react'
import { Trash2, X, HardDrive } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody } from '../components/UI/Panel'
import { RunButton } from '../components/UI/Controls'
import { PassFail } from '../components/UI/Readout'
import { useSimulation } from '../state/SimulationContext'
import { STORAGE_LABEL } from '../storage/records'

export function History() {
  const sim = useSimulation()
  const [compare, setCompare] = useState<string[]>([])

  const toggle = (id: string) =>
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c))

  const selected = sim.history.filter((h) => compare.includes(h.id))

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Analysis" title="Simulation History"
        description="Records logged from the Modulation Lab and Channel Simulator."
        actions={sim.history.length > 0 ? <RunButton variant="danger" onClick={sim.clearHistory}><Trash2 size={12} /> Clear History</RunButton> : undefined} />

      <div className="mb-4 flex items-center gap-2 border border-chassis-300 bg-chassis-50 px-3 py-2">
        <HardDrive size={13} className="text-ink-400" />
        <span className="font-mono text-[11px] text-ink-500">
          Stored in <b className="text-ink-700">{STORAGE_LABEL}</b> — saved per account on the ModuLab server, so they follow you between browsers. Other users cannot see them.
        </span>
      </div>

      {sim.persistError && <div role="alert" className="mb-4 border border-trace-red/40 bg-trace-red/5 px-3 py-2 text-[12px] text-trace-red">{sim.persistError}</div>}

      {selected.length >= 2 && (
        <Panel className="mb-4">
          <PanelHeader label="Comparison" title={`${selected.length} records`}
            action={<RunButton variant="secondary" onClick={() => setCompare([])}>Clear selection</RunButton>} />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-chassis-300 bg-chassis-100">
                  <th className="px-4 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">Metric</th>
                  {selected.map((s) => <th key={s.id} className="px-4 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{s.modulation} @ {s.snrDb.toFixed(1)} dB</th>)}
                </tr>
              </thead>
              <tbody>
                {([
                  ['BER', (r: typeof selected[0]) => r.ber.toExponential(2)],
                  ['Errors', (r: typeof selected[0]) => `${r.errorCount.toLocaleString()} / ${r.bitCount.toLocaleString()}`],
                  ['Target BER', (r: typeof selected[0]) => r.targetBer.toExponential(0)],
                  ['Recommendation', (r: typeof selected[0]) => r.recommendation],
                  ['Channel', (r: typeof selected[0]) => r.channel],
                ] as const).map(([label, fn]) => (
                  <tr key={label} className="border-b border-chassis-200">
                    <td className="px-4 py-2 font-mono text-[11px] text-ink-400">{label}</td>
                    {selected.map((s) => <td key={s.id} className="readout px-4 py-2 font-mono text-[12px] text-ink-900">{fn(s)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader label="Records" title={`${sim.history.length} stored`}
          action={<span className="font-mono text-[10px] text-ink-400">Tick up to 3 rows to compare</span>} />
        {sim.history.length === 0 ? (
          <PanelBody>
            <div className="py-14 text-center">
              <div className="font-mono text-[12px] text-ink-400">No records yet</div>
              <div className="mt-1 font-mono text-[10px] text-ink-300">Run a simulation in the Modulation Lab to create one</div>
            </div>
          </PanelBody>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-chassis-300 bg-chassis-100">
                  {['', 'Time', 'Source', 'Modulation', 'SNR', 'Channel', 'BER', 'Errors / Bits', 'Target', 'Recommended', ''].map((h, i) => (
                    <th key={i} className="whitespace-nowrap px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sim.history.map((h) => (
                  <tr key={h.id} className={`border-b border-chassis-200 ${compare.includes(h.id) ? 'bg-mark/[0.05]' : ''}`}>
                    <td className="px-3 py-2"><input type="checkbox" checked={compare.includes(h.id)} onChange={() => toggle(h.id)} className="accent-mark" /></td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-ink-400">{h.timestamp}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-ink-500">{h.source}</td>
                    <td className="px-3 py-2 font-mono text-[12px] font-semibold text-ink-900">{h.modulation}</td>
                    <td className="readout px-3 py-2 font-mono text-[11px] text-ink-700">{h.snrDb.toFixed(1)} dB</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-ink-500">{h.channel}</td>
                    <td className="readout px-3 py-2 font-mono text-[11px] text-ink-900">{h.ber.toExponential(2)}</td>
                    <td className="readout px-3 py-2 font-mono text-[11px] text-ink-500">{h.errorCount.toLocaleString()} / {h.bitCount.toLocaleString()}</td>
                    <td className="readout px-3 py-2 font-mono text-[10px] text-ink-400">{h.targetBer.toExponential(0)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-mark">{h.recommendation}</span>
                        <PassFail pass={h.recommendationMet} />
                      </div>
                    </td>
                    <td className="px-3 py-2"><button onClick={() => sim.deleteRecord(h.id)} className="text-ink-300 hover:text-trace-red"><X size={13} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
