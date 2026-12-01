import React from 'react'
import { Link } from 'react-router-dom'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { EmptyState, ErrorState, Loading } from '../components/UI/AsyncState'
import { useAsync } from '../hooks/useAsync'
import { dashboardApi } from '../services/api'
import { EXPERIMENTS } from '../experiments/experiments'

const title = (id: string) => EXPERIMENTS.find((e) => e.id === id)?.title ?? id

export function InstructorDashboard() {
  const { data, error, loading, reload } = useAsync(() => dashboardApi.instructor(), [])
  if (loading && !data) return <Loading label="Loading cohort analytics…" />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null
  const popular = [...data.experiments].sort((a, b) => (b.total_runs ?? 0) - (a.total_runs ?? 0)).slice(0, 3)
  const noData = data.experiments.length === 0

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Instructor Panel · RUET ETE 3112 Sessional"
        title="Cohort overview"
        description="Aggregate sessional analytics and student progress across all digital communication laboratory experiments. Individual student records are anonymized into cohort performance metrics."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/virtual-lab"
              className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-200"
            >
              Curriculum Experiments
            </Link>
            <Link
              to="/quiz"
              className="border border-chassis-400 bg-chassis-50 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-200"
            >
              Sessional Quizzes
            </Link>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Readout label="Registered students" value={String(data.student_count)} size="lg" />
        <Readout label="Active accounts" value={String(data.active_student_count)} tone="cyan" />
        <Readout label="Simulations (7 days)" value={String(data.recent_activity.simulations_last_7_days)} />
        <Readout label="Quiz attempts (7 days)" value={String(data.recent_activity.quiz_attempts_last_7_days)} />
      </div>

      {data.student_count === 0 && <div className="mb-4 border border-chassis-400 bg-chassis-200 px-4 py-3 text-[12px] text-ink-600">No students are registered yet. This dashboard will populate as students register and use the system.</div>}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel>
          <PanelHeader label="Experiments" title="Completion and quiz performance" />
          {noData ? <PanelBody><EmptyState title="No experiment activity yet">Completion and score statistics appear after students run experiments and take quizzes.</EmptyState></PanelBody> : (
            <div className="overflow-x-auto"><table className="w-full border-collapse text-left"><caption className="sr-only">Per-experiment statistics</caption>
              <thead><tr className="border-b border-chassis-300 bg-chassis-100">{['Experiment', 'Students ran', 'Completed', 'Total runs', 'Quiz attempts', 'Avg score'].map((h) => <th key={h} scope="col" className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{h}</th>)}</tr></thead>
              <tbody>{data.experiments.map((e) => (
                <tr key={e.experiment_id} className="border-b border-chassis-200">
                  <td className="px-3 py-2 text-[12px] font-medium text-ink-900">{title(e.experiment_id)}</td>
                  <td className="readout px-3 py-2 font-mono text-[12px]">{e.students_ran}</td>
                  <td className="readout px-3 py-2 font-mono text-[12px]">{e.students_completed}</td>
                  <td className="readout px-3 py-2 font-mono text-[12px]">{e.total_runs}</td>
                  <td className="readout px-3 py-2 font-mono text-[12px]">{e.quiz_attempts}</td>
                  <td className="readout px-3 py-2 font-mono text-[12px]">{e.avg_score_pct == null ? '—' : `${e.avg_score_pct}%`}</td>
                </tr>))}</tbody></table></div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Engagement" title="Most popular experiments" dense />
            <PanelBody>
              {popular.length === 0 ? <EmptyState title="Nothing to rank yet" /> : (
                <ol className="space-y-2">{popular.map((e, i) => <li key={e.experiment_id} className="flex items-center justify-between gap-2 text-[12px]"><span className="text-ink-700">{i + 1}. {title(e.experiment_id)}</span><span className="readout font-mono text-ink-500">{e.total_runs} runs</span></li>)}</ol>
              )}
            </PanelBody>
          </Panel>
          <Panel>
            <PanelHeader label="Content" title="Experiments and quizzes" dense />
            <PanelBody className="space-y-2 text-[12px] leading-relaxed text-ink-600">
              <p>Experiment descriptions and quiz questions are part of the application source. A content-editing interface is <b>not implemented</b>, so these links are read-only.</p>
              <div className="flex gap-2"><Link to="/virtual-lab" className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-mark hover:underline">View experiments</Link><Link to="/quiz" className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-mark hover:underline">View quizzes</Link></div>
            </PanelBody>
          </Panel>
        </div>
      </div>
    </div>
  )
}
