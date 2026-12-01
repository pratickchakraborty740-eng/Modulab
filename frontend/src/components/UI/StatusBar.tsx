import React, { useMemo } from 'react'
import { StatusRail } from './Shell'
import { useSimulation } from '../../state/SimulationContext'
import { selectAdaptiveModulation } from '../../adaptive/selectAdaptiveModulation'

/** Live status strip built from the shared simulation state (values come from the real engine). */
export function StatusBar() {
  const sim = useSimulation()
  const decision = useMemo(() => selectAdaptiveModulation({ snrDb: sim.snrDb, targetBer: sim.targetBer }), [sim.snrDb, sim.targetBer])
  const run = sim.lastRun
  return (
    <StatusRail items={[
      { label: 'Status', value: run ? 'Measured' : 'Idle', tone: run ? 'text-trace-green' : 'text-ink-400' },
      { label: 'Modulation', value: run?.scheme ?? sim.scheme },
      { label: 'Channel', value: 'AWGN' },
      { label: 'SNR', value: `${(run?.snrDb ?? sim.snrDb).toFixed(1)} dB` },
      { label: 'BER', value: run ? (run.ber === 0 ? `< ${(1 / run.totalBits).toExponential(1)}` : run.ber.toExponential(2)) : '—' },
      { label: 'Target', value: sim.targetBer.toExponential(0) },
      { label: 'Adaptive', value: decision.recommended, tone: decision.targetMet ? 'text-mark' : 'text-trace-amber' },
      { label: 'Records', value: String(sim.history.length) },
    ]} />
  )
}
