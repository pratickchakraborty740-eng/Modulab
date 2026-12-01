import React, { useMemo, useState } from 'react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { Slider, Selector, HowItWorks, SourceTag } from '../components/UI/Controls'
import { ConstellationScope, ConstellationLegend } from '../components/Charts/ConstellationScope'
import { useSimulation } from '../state/SimulationContext'
import { runPipeline } from '../simulation/pipeline'
import { generateRandomBits } from '../simulations/simulationRunner'
import { ACTIVE_SCHEMES, getSpec } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY } from '../simulation/channel/registry'
import type { ModulationScheme } from '../types'

export function Constellation() {
  const sim = useSimulation()
  const [symbolCount, setSymbolCount] = useState(1200)
  const [showErrors, setShowErrors] = useState(true)

  const spec = getSpec(sim.scheme)

  const result = useMemo(
    () => runPipeline(generateRandomBits(symbolCount * spec.bitsPerSymbol, 55555), sim.scheme, sim.snrDb, 31415, 64, sim.channel),
    [sim.scheme, sim.snrDb, symbolCount, spec.bitsPerSymbol, sim.channel]
  )

  const errorFlags = useMemo(() => {
    const k = spec.bitsPerSymbol
    return Array.from({ length: result.symbolCount }, (_, s) => {
      for (let b = 0; b < k; b++) if (result.txBits[s * k + b] !== result.rxBits[s * k + b]) return true
      return false
    })
  }, [result, spec.bitsPerSymbol])

  const symbolErrors = errorFlags.filter(Boolean).length

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Instrument 03"
        title="Constellation Lab"
        description="Plots actual simulated symbols on the I/Q plane. Every point shown was transmitted, corrupted by noise and detected by the receiver."
      />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Analyser" title="Display Settings" />
            <PanelBody className="space-y-5">
              <Selector<ModulationScheme> label="Modulation" value={sim.scheme} onChange={sim.setScheme} columns={4}
                options={ACTIVE_SCHEMES.map((s) => ({ label: s.replace('-QAM', 'Q'), value: s }))} />
              <Selector label="Channel Model" value={sim.channel} onChange={sim.setChannel} columns={2}
                options={CHANNEL_REGISTRY.map((c) => ({ label: c.label, value: c.id }))} />
              <Slider label="SNR" value={sim.snrDb} min={0} max={30} step={0.5} unit=" dB" onChange={sim.setSnrDb} ticks={[0, 10, 20, 30]} />
              <Slider label="Symbols Plotted" value={symbolCount} min={100} max={4000} step={100} onChange={setSymbolCount} ticks={[100, 4000]} />
              <Selector<'ON' | 'OFF'> label="Highlight Symbol Errors" value={showErrors ? 'ON' : 'OFF'}
                onChange={(v) => setShowErrors(v === 'ON')} options={[{ label: 'On', value: 'ON' }, { label: 'Off', value: 'OFF' }]} />
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Reading" title="Current State" dense />
            <PanelBody className="space-y-3">
              <Readout label="Modulation Order" value={`${spec.order}`} unit="points" size="sm" />
              <Readout label="Bits per Symbol" value={`${spec.bitsPerSymbol}`} size="sm" />
              <Readout label="Symbol Errors" value={`${symbolErrors} / ${result.symbolCount}`} tone={symbolErrors > 0 ? 'amber' : 'green'} size="sm" />
              <Readout label="Noise Variance" value={result.noiseVariance.toExponential(2)} size="sm" />
            </PanelBody>
          </Panel>

          <HowItWorks title="Reading a constellation"
            steps={[
              'Horizontal axis is the in-phase (I) component.',
              'Vertical axis is the quadrature (Q) component.',
              'Amber rings mark ideal transmit positions.',
              'Cyan dots are received samples after noise.',
              'The receiver picks the nearest ideal point.',
              'An error happens when noise pushes a sample past a decision boundary.',
            ]}
            note="At high SNR the clusters stay inside their own decision regions. Lower the SNR until neighbouring clusters merge — that is the point where the scheme stops being usable." />
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Display" title={`${sim.scheme} — I/Q Plane`} action={<SourceTag kind="SIMULATED" />} />
            <PanelBody>
              <Screen label={`${sim.snrDb.toFixed(1)} dB · ${spec.order}-point`}>
                <ConstellationScope scheme={sim.scheme} received={result.rxSymbols} errorFlags={errorFlags}
                  height={430} showErrors={showErrors} maxPoints={4000} />
              </Screen>
              <div className="mt-3"><ConstellationLegend symbolCount={result.symbolCount} errorCount={showErrors ? symbolErrors : undefined} /></div>
            </PanelBody>
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel>
              <PanelBody>
                <div className="silk mb-2">High SNR</div>
                <p className="text-[13px] leading-relaxed text-ink-700">
                  Received samples stay concentrated near the ideal points, well inside their decision regions, and the
                  receiver recovers nearly every symbol correctly.
                </p>
              </PanelBody>
            </Panel>
            <Panel>
              <PanelBody>
                <div className="silk mb-2">Low SNR</div>
                <p className="text-[13px] leading-relaxed text-ink-700">
                  The clouds broaden until neighbouring clusters overlap. Samples that cross a boundary are detected as
                  the wrong symbol, and those are the ones highlighted in red.
                </p>
              </PanelBody>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  )
}
