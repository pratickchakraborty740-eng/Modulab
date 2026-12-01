import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader } from '../components/UI/Panel'
import { PassFail, QualityTag, Readout } from '../components/UI/Readout'
import { SourceTag } from '../components/UI/Controls'
import { EmptyState, ErrorState, Loading } from '../components/UI/AsyncState'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../auth/AuthContext'
import { useSimulation } from '../state/SimulationContext'
import { dashboardApi } from '../services/api'
import { EXPERIMENTS } from '../experiments/experiments'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'

const STATUS_LABEL = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' } as const
const STATUS_TONE = { not_started: 'text-ink-400 border-chassis-400', in_progress: 'text-trace-amber border-trace-amber/50', completed: 'text-trace-green border-trace-green/50' } as const
const fmtBer = (b: number, bits: number) => (b === 0 ? `< ${(1 / bits).toExponential(1)}` : b.toExponential(2))

export function StudentDashboard() {
  const { user } = useAuth()
  const sim = useSimulation()
  const { data, error, loading, reload } = useAsync(() => dashboardApi.student(), [sim.history.length, sim.quizResults.length])

  const last = data?.last_simulation ?? null
  // The recommendation is computed by the real engine from the student's last simulation settings (or the current instrument settings).
  const snr = last?.snr_db ?? sim.snrDb
  const target = last?.target_ber ?? sim.targetBer
  const decision = useMemo(() => selectAdaptiveModulation({ snrDb: snr, targetBer: target }), [snr, target])
  const chosen = decision.candidates.find((c) => c.scheme === decision.recommended)!
  const progress = useMemo(() => new Map((data?.progress ?? []).map((p) => [p.experiment_id, p])), [data])

  if (loading && !data) return <Loading label="Loading your dashboard…" />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null
  const empty = data.counts.simulations === 0 && data.counts.quiz_attempts === 0

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Student Panel · RUET ETE 3112 Sessional"
        title={`Welcome, ${user?.full_name.split(' ')[0] ?? 'student'}`}
        description="Your personal student portal: track your real-time sessional experiment progress, launch virtual lab workbenches, inspect live reports, and view quiz scores."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/virtual-lab"
              className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-200"
            >
              Virtual Lab (10 Exps)
            </Link>
            <Link
              to="/reports"
              className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-200"
            >
              Reports
            </Link>
            <Link
              to="/modulation-lab"
              className="border border-mark bg-mark px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft"
            >
              Modulation Lab
            </Link>
          </div>
        }
      />

      {empty && (
        <div className="mb-5 border border-chassis-400 bg-chassis-200 px-4 py-3 text-[12px] text-ink-600">
          You have no saved simulations or quiz results yet. Run an experiment in the Modulation Lab and your history, progress and scores will appear here.
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Readout label="Simulations run" value={String(data.counts.simulations)} size="lg" />
        <Readout label="Quiz attempts" value={String(data.counts.quiz_attempts)} />
        <Readout label="Experiments done" value={`${data.counts.experiments_completed}/${EXPERIMENTS.length}`} tone="cyan" />
        <Readout label="Last modulation" value={last?.modulation ?? '—'} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Latest" title="Most recent simulation" action={last ? <SourceTag kind="SIMULATED" /> : undefined} />
            <PanelBody>
              {!last ? <EmptyState title="No simulations yet">Your latest run will be summarised here.</EmptyState> : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Readout label="Modulation" value={last.modulation} tone="cyan" size="sm" />
                  <Readout label="SNR" value={last.snr_db.toFixed(1)} unit="dB" size="sm" />
                  <Readout label="Target BER" value={last.target_ber.toExponential(0)} size="sm" />
                  <Readout label="Measured BER" value={fmtBer(last.ber, last.bit_count)} tone={last.ber <= last.target_ber ? 'green' : 'red'} size="sm" />
                </div>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Adaptive engine" title="Recommendation" action={<div className="flex gap-2"><SourceTag kind="RULE-BASED" /><QualityTag quality={decision.channelQuality} /></div>} />
            <PanelBody>
              <p className="mb-3 font-mono text-[10px] text-ink-400">Evaluated at {snr.toFixed(1)} dB and target BER {target.toExponential(0)} ({last ? 'from your last simulation' : 'from the current instrument settings'}).</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Readout label="Recommended" value={decision.recommended} tone={decision.targetMet ? 'green' : 'amber'} size="lg" />
                <Readout label="Estimated BER" value={chosen.ber.toExponential(2)} size="sm" />
                <Readout label="Spectral eff." value={String(chosen.spectralEfficiency)} unit="b/sym" size="sm" />
                <Readout label="Target met" value={decision.targetMet ? 'YES' : 'NO'} tone={decision.targetMet ? 'green' : 'red'} size="sm" />
              </div>
              <p className="mt-3 border-l-2 border-mark bg-chassis-100 px-3 py-2 text-[12px] leading-relaxed text-ink-700">{decision.explanation}</p>
              <Link to="/adaptive-modulation" className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-mark hover:underline">Open Adaptive Modulation <ArrowRight size={12} aria-hidden="true" /></Link>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Log" title="Recent BER measurements" action={<Link to="/history" className="font-mono text-[10px] uppercase tracking-wider text-mark hover:underline">View all</Link>} />
            <PanelBody>
              {data.recent_simulations.length === 0 ? <EmptyState title="No measurements yet" /> : (
                <table className="w-full border-collapse text-left"><caption className="sr-only">Recent simulations</caption>
                  <thead><tr className="border-b border-chassis-300">{['Time', 'Modulation', 'SNR', 'BER', 'Target'].map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-400">{h}</th>)}</tr></thead>
                  <tbody>{data.recent_simulations.map((r) => (
                    <tr key={r.id} className="border-b border-chassis-200">
                      <td className="py-1.5 pr-3 font-mono text-[10px] text-ink-400">{new Date(r.created_at).toLocaleString()}</td>
                      <td className="py-1.5 pr-3 font-mono text-[12px] font-semibold text-ink-900">{r.modulation}</td>
                      <td className="readout py-1.5 pr-3 font-mono text-[11px] text-ink-700">{r.snr_db.toFixed(1)} dB</td>
                      <td className="readout py-1.5 pr-3 font-mono text-[11px] text-ink-900">{fmtBer(r.ber, r.bit_count)}</td>
                      <td className="py-1.5"><PassFail pass={r.ber <= r.target_ber} /></td>
                    </tr>))}</tbody></table>
              )}
            </PanelBody>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Coursework" title="Experiment progress" />
            <ul>
              {EXPERIMENTS.map((e) => {
                const p = progress.get(e.id)
                const st = p?.status ?? 'not_started'
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 border-b border-chassis-200 px-4 py-2.5 last:border-0">
                    <div className="min-w-0">
                      <Link to={`/virtual-lab/${e.id}`} className="block truncate font-cond text-[13px] font-medium text-ink-900 hover:underline">{e.number}. {e.title}</Link>
                      <div className="font-mono text-[10px] text-ink-400">
                        {p?.simulation_runs ?? 0} run{(p?.simulation_runs ?? 0) === 1 ? '' : 's'} · quiz {p?.quiz_best != null ? `${p.quiz_best}/${p.quiz_total}` : 'not attempted'}
                      </div>
                    </div>
                    <span className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${STATUS_TONE[st]}`}>{STATUS_LABEL[st]}</span>
                  </li>)
              })}
            </ul>
          </Panel>

          <Panel>
            <PanelHeader label="Assessment" title="Recent quiz scores" action={<Link to="/quiz" className="font-mono text-[10px] uppercase tracking-wider text-mark hover:underline">All quizzes</Link>} />
            <PanelBody>
              {data.recent_quizzes.length === 0 ? <EmptyState title="No quiz attempts yet" /> : (
                <ul className="space-y-1.5">{data.recent_quizzes.map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] text-ink-700">{q.experiment_title}</span>
                    <span className="readout font-mono text-[12px] font-semibold text-ink-900">{q.score}/{q.total}</span>
                  </li>))}</ul>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader label="Navigate" title="Quick links" dense />
            <PanelBody className="space-y-1.5">
              {[['/modulation-lab', 'Modulation Lab'], ['/learn', 'Learning modules'], ['/virtual-lab', 'Virtual Laboratory'], ['/dataset-generator', 'Dataset Generator']].map(([to, label]) => (
                <Link key={to} to={to} className="flex items-center justify-between border border-chassis-300 bg-chassis-50 px-3 py-2 font-cond text-[13px] font-medium text-ink-900 hover:border-mark hover:bg-chassis-100">{label}<ArrowRight size={12} aria-hidden="true" className="text-ink-300" /></Link>
              ))}
            </PanelBody>
          </Panel>
        </div>
      </div>
    </div>
  )
}
