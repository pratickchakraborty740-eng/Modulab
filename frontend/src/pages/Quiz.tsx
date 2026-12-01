import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { NotFound } from './NotFound'
import { CheckCircle2, XCircle, RotateCcw, ArrowLeft } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody } from '../components/UI/Panel'
import { RunButton } from '../components/UI/Controls'
import { EXPERIMENTS } from '../experiments/experiments'
import { getQuiz, TOTAL_QUESTIONS } from '../quiz/questions'
import { useSimulation } from '../state/SimulationContext'

const LEVEL_LABEL: Record<string, string> = { basic: 'Basic', intermediate: 'Intermediate', applied: 'Applied' }

export function Quiz() {
  const sim = useSimulation()
  const navigate = useNavigate()
  const { experimentId } = useParams()
  const known = !!experimentId && EXPERIMENTS.some((e) => e.id === experimentId)
  const selected: string | null = known ? experimentId! : null
  const setSelected = (id: string | null) => navigate(id ? `/quiz/${id}` : '/quiz')
  const onClearInitial = undefined as undefined | (() => void)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [choice, setChoice] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  // A different experiment (or the picker) always starts from a clean slate.
  useEffect(() => { setIndex(0); setAnswers([]); setChoice(null); setDone(false) }, [selected])

  const questions = useMemo(() => (selected ? getQuiz(selected) : []), [selected])
  const experiment = EXPERIMENTS.find((e) => e.id === selected)

  const start = (expId: string) => {
    setSelected(expId); setIndex(0); setAnswers([]); setChoice(null); setDone(false)
  }

  const submit = (i: number) => { if (choice === null) setChoice(i) }

  const next = () => {
    const recorded = [...answers, choice]
    setAnswers(recorded)
    if (index + 1 >= questions.length) {
      const score = recorded.reduce<number>((n, a, i) => n + (a === questions[i].answer ? 1 : 0), 0)
      sim.recordQuiz({ experimentId: selected!, experimentTitle: experiment?.title ?? '', score, total: questions.length })
      setDone(true)
    } else {
      setIndex(index + 1); setChoice(null)
    }
  }

  const score = answers.reduce<number>((n, a, i) => n + (a === questions[i]?.answer ? 1 : 0), 0)

  if (experimentId && !known) return <NotFound title="Quiz not found" message="There is no quiz for that experiment." />

  // Experiment picker
  if (!selected) {
    return (
      <div className="p-5 lg:p-7">
        <WorkspaceHeader label="Coursework" title="Quiz"
          description={`Each experiment has its own ten-question set — ${TOTAL_QUESTIONS} questions in total, progressing from basic recall to applied reasoning.`} />
        <div className="grid gap-3 sm:grid-cols-2">
          {EXPERIMENTS.map((exp) => {
            const attempts = sim.quizResults.filter((q) => q.experimentId === exp.id)
            const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null
            return (
              <Panel key={exp.id}>
                <PanelBody>
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="silk mb-1">Experiment {String(exp.number).padStart(2, '0')}</div>
                      <div className="font-cond text-[14px] font-semibold text-ink-900">{exp.title}</div>
                    </div>
                    {best !== null && (
                      <span className="shrink-0 border border-trace-green/40 bg-trace-green/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-trace-green">
                        Best {best}/10
                      </span>
                    )}
                  </div>
                  <div className="mb-3 font-mono text-[10px] text-ink-400">
                    {getQuiz(exp.id).length} questions · {attempts.length} attempt{attempts.length === 1 ? '' : 's'}
                  </div>
                  <RunButton variant="secondary" onClick={() => start(exp.id)}>Start Quiz</RunButton>
                </PanelBody>
              </Panel>
            )
          })}
        </div>
      </div>
    )
  }

  // Results review
  if (done) {
    return (
      <div className="p-5 lg:p-7">
        <WorkspaceHeader label="Result" title={experiment?.title ?? 'Quiz Complete'} />
        <Panel className="mb-4">
          <PanelBody>
            <div className="flex flex-wrap items-center gap-5">
              <div>
                <div className="silk mb-1">Score</div>
                <div className="readout font-mono text-[34px] font-bold leading-none text-ink-900">{score}<span className="text-[18px] text-ink-400">/{questions.length}</span></div>
              </div>
              <div className="h-10 w-px bg-chassis-300" />
              <div className="min-w-[160px] flex-1">
                <div className="mb-1.5 h-2 w-full bg-chassis-200">
                  <div className="h-full bg-trace-green" style={{ width: `${(score / questions.length) * 100}%` }} />
                </div>
                <div className="font-mono text-[11px] text-ink-500">{((score / questions.length) * 100).toFixed(0)}% correct · saved to Browser Local Storage</div>
              </div>
              <div className="flex gap-2">
                <RunButton onClick={() => start(selected)}><RotateCcw size={12} /> Retake</RunButton>
                <RunButton variant="secondary" onClick={() => { setSelected(null); onClearInitial?.() }}><ArrowLeft size={12} /> All Quizzes</RunButton>
              </div>
            </div>
          </PanelBody>
        </Panel>

        <div className="space-y-3">
          {questions.map((q, i) => {
            const given = answers[i]
            const correct = given === q.answer
            return (
              <Panel key={q.id}>
                <PanelBody>
                  <div className="mb-2 flex items-start gap-2">
                    {correct ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-trace-green" /> : <XCircle size={15} className="mt-0.5 shrink-0 text-trace-red" />}
                    <div className="font-cond text-[14px] font-semibold text-ink-900">{i + 1}. {q.prompt}</div>
                  </div>
                  <div className="ml-6 space-y-1 text-[12px]">
                    {!correct && given !== null && <div className="text-trace-red">Your answer: {q.options[given]}</div>}
                    <div className="text-trace-green">Correct: {q.options[q.answer]}</div>
                    <div className="mt-1.5 border-l-2 border-chassis-300 pl-2.5 leading-relaxed text-ink-600">{q.explanation}</div>
                  </div>
                </PanelBody>
              </Panel>
            )
          })}
        </div>
      </div>
    )
  }

  // Question view
  const q = questions[index]
  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label={`Experiment ${experiment?.number ?? ''}`} title={experiment?.title ?? 'Quiz'}
        actions={<RunButton variant="secondary" onClick={() => { setSelected(null); onClearInitial?.() }}><ArrowLeft size={12} /> Exit</RunButton>} />

      <div className="mx-auto max-w-2xl">
        <Panel>
          <PanelHeader label={LEVEL_LABEL[q.level]} title={`Question ${index + 1} of ${questions.length}`}
            action={<span className="font-mono text-[11px] text-ink-500">Score {answers.filter((a, i) => a === questions[i].answer).length}</span>} />
          <div className="h-1 w-full bg-chassis-200">
            <div className="h-full bg-mark transition-all" style={{ width: `${((index) / questions.length) * 100}%` }} />
          </div>
          <PanelBody>
            <h3 className="mb-4 font-cond text-[17px] font-semibold leading-snug text-ink-900">{q.prompt}</h3>
            <div className="space-y-2">
              {q.options.map((opt, i) => {
                const revealed = choice !== null
                const isCorrect = i === q.answer
                const isChoice = i === choice
                return (
                  <button key={i} onClick={() => submit(i)} disabled={revealed}
                    className={`flex w-full items-center justify-between gap-3 border px-3.5 py-2.5 text-left text-[13px] transition-colors ${
                      revealed && isCorrect ? 'border-trace-green bg-trace-green/10 text-ink-900'
                      : revealed && isChoice ? 'border-trace-red bg-trace-red/10 text-ink-900'
                      : revealed ? 'border-chassis-300 text-ink-400'
                      : 'border-chassis-300 bg-chassis-50 text-ink-700 hover:border-mark hover:bg-chassis-100'}`}>
                    <span className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] text-ink-400">{String.fromCharCode(65 + i)}</span>{opt}
                    </span>
                    {revealed && isCorrect && <CheckCircle2 size={15} className="shrink-0 text-trace-green" />}
                    {revealed && isChoice && !isCorrect && <XCircle size={15} className="shrink-0 text-trace-red" />}
                  </button>
                )
              })}
            </div>

            {choice !== null && (
              <>
                <div className="mt-4 border-l-2 border-mark bg-chassis-100 px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-700">
                  {q.explanation}
                </div>
                <RunButton className="mt-4" onClick={next}>
                  {index + 1 >= questions.length ? 'Finish & Review' : 'Next Question'}
                </RunButton>
              </>
            )}
          </PanelBody>
        </Panel>
      </div>
    </div>
  )
}
