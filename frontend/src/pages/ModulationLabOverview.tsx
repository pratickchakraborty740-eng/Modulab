import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody } from '../components/UI/Panel'
import { idealConstellation } from '../simulations/modulator'
import { getSpec } from '../simulation/modulation/registry'
import { schemeToSlug } from '../navigation'
import type { ModulationScheme } from '../types'

const MODULES: { scheme: ModulationScheme; summary: string; useCase: string }[] = [
  { scheme: 'BPSK', summary: 'One bit per symbol on two antipodal points. The most noise-tolerant scheme and the simplest to analyse.', useCase: 'Poor links and the baseline for understanding BER.' },
  { scheme: 'QPSK', summary: 'Two bits per symbol on four phase states with Gray mapping. Doubles BPSK throughput at similar bit error performance.', useCase: 'Everyday links needing a good balance of rate and robustness.' },
  { scheme: '16-QAM', summary: 'Four bits per symbol on a 4×4 grid using amplitude and phase. Needs a cleaner channel than QPSK.', useCase: 'Studying the rate-versus-noise trade-off.' },
  { scheme: '64-QAM', summary: 'Six bits per symbol on an 8×8 grid. Highest data rate here, and the first scheme to fail as the channel degrades.', useCase: 'Seeing why adaptive modulation exists.' },
]

function Preview({ scheme }: { scheme: ModulationScheme }) {
  const pts = idealConstellation(scheme)
  const ext = Math.max(...pts.map((p) => Math.max(Math.abs(p.i), Math.abs(p.q)))) * 1.35
  return (
    <svg viewBox={`${-ext} ${-ext} ${2 * ext} ${2 * ext}`} role="img" aria-label={`${scheme} constellation, ${pts.length} points`} className="h-32 w-full">
      <line x1={-ext} x2={ext} y1="0" y2="0" stroke="#3FD98B" strokeWidth={ext / 90} opacity="0.35" />
      <line y1={-ext} y2={ext} x1="0" x2="0" stroke="#3FD98B" strokeWidth={ext / 90} opacity="0.35" />
      {pts.map((p, i) => <circle key={i} cx={p.i} cy={-p.q} r={ext / 14} fill="#E0A03C" />)}
    </svg>
  )
}

export function ModulationLabOverview() {
  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Modulation Lab" title="Choose an experiment"
        description="Each experiment runs the same simulation engine with a different modulation. Pick one to generate bits, modulate, add noise, demodulate and measure BER." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {MODULES.map((m) => {
          const spec = getSpec(m.scheme)
          return (
            <Panel key={m.scheme}>
              <div className="border-b border-chassis-300 bg-screen-900 px-3 py-2"><Preview scheme={m.scheme} /></div>
              <PanelBody className="space-y-3">
                <div className="flex items-baseline justify-between"><h2 className="font-cond text-[18px] font-bold text-ink-900">{m.scheme}</h2>
                  <span className="font-mono text-[10px] text-ink-500">{spec.bitsPerSymbol} bit{spec.bitsPerSymbol > 1 ? 's' : ''}/symbol · {spec.order} points</span></div>
                <p className="text-[12px] leading-relaxed text-ink-600">{m.summary}</p>
                <p className="text-[11px] leading-relaxed text-ink-500"><span className="silk">Use</span> {m.useCase}</p>
                <Link to={`/modulation-lab/${schemeToSlug(m.scheme)}`} className="flex items-center justify-center gap-2 border border-mark bg-mark px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft">
                  Run Experiment <ArrowRight size={12} aria-hidden="true" /></Link>
              </PanelBody>
            </Panel>)
        })}
      </div>
    </div>
  )
}
