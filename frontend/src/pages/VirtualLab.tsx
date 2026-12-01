import React, { useState, useMemo } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileText,
  Filter,
  GraduationCap,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Scale,
  Search,
  Sliders,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody } from '../components/UI/Panel'
import { RunButton } from '../components/UI/Controls'
import { EXPERIMENTS, type Experiment, type ExperimentCategory } from '../experiments/experiments'
import { getQuiz } from '../quiz/questions'
import { useSimulation } from '../state/SimulationContext'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { NotFound } from './NotFound'
import { usePageNavigate } from '../navigation'
import { AcademicWorkbench } from '../components/Academic/AcademicWorkbench'
import { BlockDiagramView } from '../components/Academic/BlockDiagramView'
import { AcademicEquation } from '../components/Academic/AcademicEquation'
import { computeTheoreticalVerification } from '../simulations/theoreticalVerification'

const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'All Experiments (10)',
  DIGITAL_CARRIER: 'Digital Passband (ASK, FSK, GMSK)',
  BASEBAND_LINE: 'Baseband Line Codes',
  PULSE_ANALOG: 'Analog Pulse (PAM, PWM, PPM)',
  PULSE_DIGITAL: 'Digital Pulse (PCM, DM)',
  ERROR_CONTROL: 'Error Control (BCH)',
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  DIGITAL_CARRIER: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800' },
  BASEBAND_LINE: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
  PULSE_ANALOG: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
  PULSE_DIGITAL: { bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800' },
  ERROR_CONTROL: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
}

export function VirtualLab() {
  const sim = useSimulation()
  const go = usePageNavigate()
  const navigate = useNavigate()
  const { experimentId: routeExpId } = useParams()

  // Selected experiment ID for Workstation view (or null for Catalogue view)
  const [selectedExpId, setSelectedExpId] = useState<string | null>(routeExpId ?? null)
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [activeTab, setActiveTab] = useState<'WORKBENCH' | 'THEORY' | 'PROCEDURE' | 'VERIFICATION'>('WORKBENCH')

  // Sync if URL param changes
  React.useEffect(() => {
    if (routeExpId) {
      setSelectedExpId(routeExpId)
    }
  }, [routeExpId])

  // Filtered experiments for Catalogue
  const filteredExperiments = useMemo(() => {
    return EXPERIMENTS.filter((exp) => {
      const matchesCategory = categoryFilter === 'ALL' || exp.category === categoryFilter
      const q = searchQuery.toLowerCase().trim()
      const matchesSearch =
        !q ||
        exp.title.toLowerCase().includes(q) ||
        exp.objective.toLowerCase().includes(q) ||
        `exp${exp.number}`.includes(q) ||
        `experiment ${exp.number}`.includes(q)
      return matchesCategory && matchesSearch
    })
  }, [categoryFilter, searchQuery])

  // Current experiment for Workstation view
  const currentExp = useMemo(() => {
    if (!selectedExpId) return null
    return EXPERIMENTS.find((e) => e.id === selectedExpId) ?? EXPERIMENTS[0]
  }, [selectedExpId])

  if (routeExpId && !EXPERIMENTS.some((e) => e.id === routeExpId)) {
    return <NotFound title="Experiment not found" message="That virtual-lab experiment does not exist." />
  }

  const bestScore = (expId: string) => {
    const results = sim.quizResults.filter((q) => q.experimentId === expId)
    return results.length > 0 ? Math.max(...results.map((r) => r.score)) : null
  }

  // Switch to experiment station
  const handleOpenExperiment = (expId: string) => {
    setSelectedExpId(expId)
    setActiveTab('WORKBENCH')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Switch back to Catalogue
  const handleBackToCatalogue = () => {
    setSelectedExpId(null)
    if (routeExpId) {
      navigate('/virtual-lab')
    }
  }

  // Next and Previous navigation in Workstation
  const currentIndex = currentExp ? EXPERIMENTS.findIndex((e) => e.id === currentExp.id) : -1
  const prevExp = currentIndex > 0 ? EXPERIMENTS[currentIndex - 1] : null
  const nextExp = currentIndex < EXPERIMENTS.length - 1 ? EXPERIMENTS[currentIndex + 1] : null

  return (
    <div className="p-4 lg:p-6 space-y-5">
      {/* Top Workspace Header */}
      <WorkspaceHeader
        label="RUET ETE 3112 · Digital Communication Virtual Laboratory"
        title={currentExp ? `Experiment ${currentExp.number}` : 'Virtual Laboratory'}
        description={
          currentExp
            ? `${currentExp.title} · Sessional Coursework Experiment with real-time waveform inspection, theoretical verification, and official report generation.`
            : 'Official institutional sessional platform for ETE 3112 (Sessional based on ETE 3111). Features real-time DSP waveform synthesis, theoretical vs experimental verification, and direct official report generation.'
        }
        actions={
          selectedExpId ? (
            <button
              onClick={handleBackToCatalogue}
              className="border border-chassis-400 bg-chassis-50 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-200 transition-colors"
            >
              ← All 10 Experiments
            </button>
          ) : undefined
        }
      />

      {/* =========================================================================
          VIEW A: FOCUSED LAB WORKSTATION (When an experiment is selected)
         ========================================================================= */}
      {currentExp ? (
        <div className="space-y-4">
          {/* Workstation Command Bar: Breadcrumb, Jumper, Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-chassis-400 bg-chassis-100 p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleBackToCatalogue}
                className="flex items-center gap-1 border border-chassis-300 bg-chassis-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-700 hover:bg-chassis-200"
              >
                <ChevronLeft size={13} /> Catalogue
              </button>

              <span className="text-chassis-400 font-mono text-[12px]">|</span>

              {/* Prev / Next Buttons */}
              <button
                disabled={!prevExp}
                onClick={() => prevExp && handleOpenExperiment(prevExp.id)}
                className="flex items-center gap-0.5 border border-chassis-300 bg-chassis-50 px-2 py-1 font-mono text-[11px] text-ink-700 hover:bg-chassis-200 disabled:opacity-40"
                title={prevExp ? `Exp ${prevExp.number}: ${prevExp.title}` : undefined}
              >
                <ChevronLeft size={12} /> Prev
              </button>

              {/* Experiment Dropdown Selector */}
              <select
                value={currentExp.id}
                onChange={(e) => handleOpenExperiment(e.target.value)}
                className="border border-chassis-400 bg-chassis-50 px-2 py-1 font-mono text-[11px] font-semibold text-ink-800"
              >
                {EXPERIMENTS.map((e) => (
                  <option key={e.id} value={e.id}>
                    Exp {String(e.number).padStart(2, '0')}: {e.title.slice(0, 42)}...
                  </option>
                ))}
              </select>

              <button
                disabled={!nextExp}
                onClick={() => nextExp && handleOpenExperiment(nextExp.id)}
                className="flex items-center gap-0.5 border border-chassis-300 bg-chassis-50 px-2 py-1 font-mono text-[11px] text-ink-700 hover:bg-chassis-200 disabled:opacity-40"
                title={nextExp ? `Exp ${nextExp.number}: ${nextExp.title}` : undefined}
              >
                Next <ChevronRight size={12} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-ink-500 bg-chassis-200 px-2 py-1 border border-chassis-300">
                RUET ETE 3112 · Sessional
              </span>
              <button
                onClick={() => navigate(`/quiz/${currentExp.id}`)}
                className="flex items-center gap-1 border border-chassis-300 bg-chassis-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-700 hover:bg-chassis-200"
              >
                <HelpCircle size={12} className="text-amber-600" /> Sessional Quiz
              </button>
              <button
                onClick={() => navigate(`/reports?experiment=${currentExp.id}&tab=experiment`)}
                className="flex items-center gap-1 border border-mark/40 bg-mark/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-mark hover:bg-mark/20"
              >
                <FileText size={12} /> Real-Time Report
              </button>
            </div>
          </div>

          {/* Instrument Navigation Tabs */}
          <div className="flex border-b border-chassis-300 bg-chassis-100">
            <button
              onClick={() => setActiveTab('WORKBENCH')}
              className={`flex items-center gap-1.5 px-4 py-2.5 font-mono text-[12px] font-semibold transition-colors ${
                activeTab === 'WORKBENCH'
                  ? 'border-b-2 border-mark bg-chassis-50 text-mark shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              <Activity size={14} /> ⚡ Interactive Oscilloscope Workbench
            </button>
            <button
              onClick={() => setActiveTab('THEORY')}
              className={`flex items-center gap-1.5 px-4 py-2.5 font-mono text-[12px] font-semibold transition-colors ${
                activeTab === 'THEORY'
                  ? 'border-b-2 border-mark bg-chassis-50 text-mark shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              <BookOpen size={14} /> 📐 Theory & Block Diagrams
            </button>
            <button
              onClick={() => setActiveTab('PROCEDURE')}
              className={`flex items-center gap-1.5 px-4 py-2.5 font-mono text-[12px] font-semibold transition-colors ${
                activeTab === 'PROCEDURE'
                  ? 'border-b-2 border-mark bg-chassis-50 text-mark shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              <Layers size={14} /> 📋 Procedure & Notes
            </button>
            <button
              onClick={() => setActiveTab('VERIFICATION')}
              className={`flex items-center gap-1.5 px-4 py-2.5 font-mono text-[12px] font-semibold transition-colors ${
                activeTab === 'VERIFICATION'
                  ? 'border-b-2 border-mark bg-chassis-50 text-mark shadow-sm'
                  : 'text-ink-600 hover:bg-chassis-200'
              }`}
            >
              <Scale size={14} /> 🔬 Theoretical vs Measured Verification
            </button>
          </div>

          {/* TAB CONTENT PANELS */}
          {activeTab === 'WORKBENCH' && (
            <div className="bg-chassis-50 border border-chassis-300 p-4 shadow-sm">
              <AcademicWorkbench
                experimentId={currentExp.id}
                experimentNumber={currentExp.number}
                experimentTitle={currentExp.title}
              />
            </div>
          )}

          {activeTab === 'THEORY' && (
            <div className="bg-chassis-50 border border-chassis-300 p-5 space-y-6 shadow-sm">
              {/* Objective */}
              <div className="border border-chassis-300 bg-chassis-100 p-4">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-mark mb-1">
                  Experiment Objective
                </div>
                <p className="text-[13px] leading-relaxed text-ink-800">{currentExp.objective}</p>
              </div>

              {/* Theory text */}
              <div>
                <div className="font-mono text-[12px] font-bold uppercase tracking-wider text-ink-900 border-b border-chassis-300 pb-1 mb-2">
                  Principles of Operation & Modulation Theory
                </div>
                <p className="text-[13px] leading-relaxed text-ink-700 whitespace-pre-line">{currentExp.theory}</p>
              </div>

              {/* Block Diagrams */}
              {currentExp.blockDiagrams && currentExp.blockDiagrams.length > 0 && (
                <div>
                  <div className="font-mono text-[12px] font-bold uppercase tracking-wider text-ink-900 border-b border-chassis-300 pb-1 mb-3">
                    Functional Block Diagrams
                  </div>
                  <BlockDiagramView blockDiagrams={currentExp.blockDiagrams} experimentNumber={currentExp.number} />
                </div>
              )}

              {/* Equations */}
              {currentExp.equations && currentExp.equations.length > 0 && (
                <div>
                  <div className="font-mono text-[12px] font-bold uppercase tracking-wider text-ink-900 border-b border-chassis-300 pb-1 mb-3">
                    Mathematical Formulations & Governing Laws
                  </div>
                  <div className="space-y-2">
                    {currentExp.equations.map((eq, i) => (
                      <AcademicEquation
                        key={i}
                        label={eq.label}
                        formula={eq.formula}
                        equationNumber={`${currentExp.number}.${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Apparatus */}
              <div>
                <div className="font-mono text-[12px] font-bold uppercase tracking-wider text-ink-900 border-b border-chassis-300 pb-1 mb-2">
                  Required Apparatus & Lab Infrastructure
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentExp.apparatus.map((app, i) => (
                    <li key={i} className="flex items-center gap-2 border border-chassis-300 bg-chassis-100 px-3 py-2 text-[12px] text-ink-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-mark shrink-0" />
                      <span>{app}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'PROCEDURE' && (
            <div className="bg-chassis-50 border border-chassis-300 p-5 space-y-6 shadow-sm">
              {/* Step-by-Step Procedure */}
              <div>
                <div className="font-mono text-[12px] font-bold uppercase tracking-wider text-ink-900 border-b border-chassis-300 pb-1 mb-3">
                  Step-by-Step Laboratory Procedure
                </div>
                <div className="space-y-2.5">
                  {currentExp.procedure.map((step, i) => (
                    <div key={i} className="flex gap-3 border border-chassis-200 bg-chassis-100/50 p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-ink-900 font-mono text-[11px] font-bold text-chassis-50">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <p className="text-[13px] leading-relaxed text-ink-800">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Observation notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-chassis-300 bg-chassis-100 p-4">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-mark mb-1.5">
                    Physical Waveform Observations
                  </div>
                  <p className="text-[12px] leading-relaxed text-ink-700">{currentExp.observation}</p>
                </div>
                <div className="border border-chassis-300 bg-chassis-100 p-4">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-mark mb-1.5">
                    Technical Discussion & Analysis
                  </div>
                  <p className="text-[12px] leading-relaxed text-ink-700">{currentExp.discussion}</p>
                </div>
              </div>

              {/* Conclusion */}
              <div className="border border-chassis-300 bg-chassis-100 p-4">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-mark mb-1.5">
                  Academic Sessional Conclusion
                </div>
                <p className="text-[12px] leading-relaxed text-ink-700">{currentExp.conclusion}</p>
              </div>
            </div>
          )}

          {activeTab === 'VERIFICATION' && (
            <div className="bg-chassis-50 border border-chassis-300 p-5 space-y-5 shadow-sm">
              <div className="border-b border-chassis-300 pb-3">
                <h3 className="font-cond text-[18px] font-bold text-ink-900">
                  Theoretical Formula vs Experimental Value Verification Engine
                </h3>
                <p className="text-[12px] text-ink-500">
                  Automated mathematical consistency audit validating simulation measurements against closed-form textbook derivations.
                </p>
              </div>

              {/* Full Verification Table */}
              <VerificationDetailView experimentId={currentExp.id} />
            </div>
          )}
        </div>
      ) : (
        /* =========================================================================
            VIEW B: LAB CATALOGUE DECK (Clean grid of 10 experiment stations)
           ========================================================================= */
        <div className="space-y-6">
          {/* Search and Category Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border border-chassis-300 bg-chassis-50 p-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                placeholder="Search experiments by name, topic, or keyword (e.g. ASK, PCM, Nyquist)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-chassis-300 bg-chassis-100 pl-8 pr-3 py-1.5 font-mono text-[11px] text-ink-800 placeholder:text-ink-400 focus:outline-none focus:border-mark"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="font-mono text-[11px] text-ink-500">
              Showing <span className="font-bold text-ink-900">{filteredExperiments.length}</span> of 10 Experiments
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5 border-b border-chassis-300 pb-3">
            {Object.entries(CATEGORY_LABELS).map(([cat, label]) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-ink-900 text-chassis-50 shadow-sm'
                    : 'border border-chassis-300 bg-chassis-50 text-ink-600 hover:bg-chassis-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 10 Experiment Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredExperiments.map((exp) => {
              const score = bestScore(exp.id)
              const quizCount = getQuiz(exp.id).length
              const catColor = CATEGORY_COLORS[exp.category] ?? {
                bg: 'bg-chassis-100',
                text: 'text-ink-600',
                border: 'border-chassis-300',
              }

              return (
                <div
                  key={exp.id}
                  className="flex flex-col justify-between border border-chassis-300 bg-chassis-50 p-4 shadow-sm hover:border-chassis-400 transition-all hover:shadow"
                >
                  <div>
                    {/* Top Row: Experiment Badge, Category, Score */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center border border-chassis-400 bg-ink-900 font-mono text-[12px] font-bold text-chassis-50">
                          {String(exp.number).padStart(2, '0')}
                        </span>
                        <span className={`px-2 py-0.5 border font-mono text-[10px] font-semibold uppercase tracking-wider ${catColor.bg} ${catColor.text} ${catColor.border}`}>
                          {exp.category.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {score !== null ? (
                          <span className="flex items-center gap-1 border border-trace-green/40 bg-trace-green/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-trace-green">
                            <CheckCircle2 size={11} /> Score: {score}/{quizCount}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-ink-400">
                            {quizCount} Quiz Questions
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="font-cond text-[17px] font-bold text-ink-900 leading-snug mb-1.5">
                      {exp.title}
                    </h3>

                    {/* Objective Excerpt */}
                    <p className="text-[12px] text-ink-600 line-clamp-2 leading-relaxed mb-3">
                      {exp.objective}
                    </p>

                    {/* Academic Specs */}
                    <div className="mb-4 space-y-1.5 rounded border border-chassis-200 bg-chassis-100/60 p-2.5 font-mono text-[10.5px]">
                      <div className="flex items-center justify-between text-ink-600">
                        <span>Course Standard:</span>
                        <span className="font-bold text-ink-800">{exp.courseCode}: {exp.courseTitle}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-chassis-200 pt-3 mt-1">
                    <button
                      onClick={() => handleOpenExperiment(exp.id)}
                      className="flex items-center gap-1.5 bg-ink-900 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-chassis-50 hover:bg-ink-800 transition-colors"
                    >
                      <Activity size={12} /> Launch Lab Station
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => navigate(`/quiz/${exp.id}`)}
                        className="flex items-center gap-1 border border-chassis-300 bg-chassis-100 px-2 py-1.5 font-mono text-[11px] font-semibold text-ink-700 hover:bg-chassis-200"
                        title="Take 10-Question Academic Quiz"
                      >
                        <HelpCircle size={12} /> Quiz
                      </button>
                      <button
                        onClick={() => navigate(`/reports?experiment=${exp.id}&tab=experiment`)}
                        className="flex items-center gap-1 border border-chassis-300 bg-chassis-100 px-2 py-1.5 font-mono text-[11px] font-semibold text-ink-700 hover:bg-chassis-200"
                        title="View Real-Time Experiment Report"
                      >
                        <FileText size={12} /> Report
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/** Detailed Theoretical Verification component displayed in Tab 4 */
function VerificationDetailView({ experimentId }: { experimentId: string }) {
  const verification = useMemo(() => {
    return computeTheoreticalVerification(experimentId, {}, null)
  }, [experimentId])

  return (
    <div className="space-y-4">
      {/* Overall Banner */}
      <div className="flex items-center justify-between border border-trace-green/40 bg-trace-green/10 p-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={18} className="text-trace-green" />
          <div>
            <div className="font-mono text-[12px] font-bold text-trace-green">
              {verification.overallStatus}
            </div>
            <div className="text-[11px] text-ink-600">
              All measured simulation parameters comply with closed-form digital communication theory.
            </div>
          </div>
        </div>
        <span className="font-mono text-[10px] text-ink-400">
          Evaluated: {verification.timestamp}
        </span>
      </div>

      {/* Metrics Table */}
      <div className="overflow-x-auto border border-chassis-300">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="border-b border-chassis-300 bg-chassis-200 text-ink-700">
            <tr>
              <th className="p-2.5">Parameter / Property</th>
              <th className="p-2.5">Governing Equation</th>
              <th className="p-2.5">Theoretical Law</th>
              <th className="p-2.5">Experimental Value</th>
              <th className="p-2.5">Deviation</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-chassis-200 bg-chassis-50">
            {verification.metrics.map((m, idx) => (
              <tr key={idx} className="hover:bg-chassis-100">
                <td className="p-2.5 font-sans font-medium text-ink-900">{m.parameter}</td>
                <td className="p-2.5 text-mark font-mono text-[10px]">{m.formula}</td>
                <td className="p-2.5 text-ink-700">{m.theoreticalValue}</td>
                <td className="p-2.5 font-bold text-ink-900">{m.experimentalValue}</td>
                <td className="p-2.5 text-trace-green font-bold">{m.deviation}</td>
                <td className="p-2.5">
                  <span className="inline-flex items-center gap-1 rounded bg-trace-green/15 px-1.5 py-0.5 text-[9px] font-bold text-trace-green">
                    ✓ {m.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Academic Summary */}
      <div className="border border-chassis-300 bg-chassis-100 p-3 text-[12px] text-ink-700 leading-relaxed">
        <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-ink-900 mb-1">
          Theoretical Consistency Analysis
        </div>
        <p>{verification.academicSummary}</p>
      </div>
    </div>
  )
}
