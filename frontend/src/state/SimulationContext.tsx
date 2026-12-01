import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ModulationScheme } from '../types'
import type { ChannelId } from '../simulation/channel/registry'
import type { PipelineResult } from '../simulation/pipeline'
import type { ExperimentPreset } from '../experiments/experiments'
import { useAuth } from '../auth/AuthContext'
import { recordsApi } from '../services/api'
import { fromHistoryRow, fromQuizRow, type QuizRecord, type SimulationRecord } from '../storage/records'
import type { VerificationReport } from '../simulations/theoreticalVerification'

export type NewRun = Omit<SimulationRecord, 'id' | 'timestamp' | 'isoTime' | 'experimentId'> & { experimentId?: string | null }

export interface AcademicRunRecord {
  experimentId: string
  experimentNumber: number
  experimentTitle: string
  timestamp: string
  inputs: Record<string, any>
  parameters: Array<{ name: string; value: string; description?: string }>
  verification: VerificationReport
  simData: any
}

interface Ctx {
  scheme: ModulationScheme; setScheme: (s: ModulationScheme) => void
  snrDb: number; setSnrDb: (v: number) => void
  targetBer: number; setTargetBer: (v: number) => void
  bitCount: number; setBitCount: (v: number) => void
  channel: ChannelId; setChannel: (c: ChannelId) => void
  lastRun: PipelineResult | null; setLastRun: (r: PipelineResult | null) => void

  // Per-user records, persisted on the server.
  history: SimulationRecord[]
  recordRun: (r: NewRun) => void
  deleteRecord: (id: string) => void
  clearHistory: () => void
  quizResults: QuizRecord[]
  recordQuiz: (r: Omit<QuizRecord, 'id' | 'timestamp'>) => void
  recordsLoading: boolean
  /** Set when saving or loading records failed, so the UI never pretends something was saved. */
  persistError: string | null

  pendingPreset: ExperimentPreset | null
  applyPreset: (p: ExperimentPreset) => void
  consumePreset: () => void

  // Academic Virtual Lab live runs storage for direct fetching in lab reports
  academicRuns: Record<string, AcademicRunRecord>
  saveAcademicRun: (record: AcademicRunRecord) => void
  getAcademicRun: (expId: string) => AcademicRunRecord | undefined
}

const SimulationContext = createContext<Ctx | null>(null)
const message = (e: unknown) => (e instanceof Error ? e.message : 'Request failed.')
const ACADEMIC_RUNS_STORAGE_KEY = 'modulab_academic_runs'

function loadSavedAcademicRuns(): Record<string, AcademicRunRecord> {
  try {
    const raw = localStorage.getItem(ACADEMIC_RUNS_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {}
}

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [scheme, setScheme] = useState<ModulationScheme>('QPSK')
  const [snrDb, setSnrDbRaw] = useState(12)
  const [channel, setChannel] = useState<ChannelId>('AWGN')
  const [targetBer, setTargetBer] = useState(1e-3)
  const [bitCount, setBitCount] = useState(2000)
  const [lastRun, setLastRun] = useState<PipelineResult | null>(null)
  const [history, setHistory] = useState<SimulationRecord[]>([])
  const [quizResults, setQuizResults] = useState<QuizRecord[]>([])
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [persistError, setPersistError] = useState<string | null>(null)
  const [pendingPreset, setPendingPreset] = useState<ExperimentPreset | null>(null)
  const [academicRuns, setAcademicRuns] = useState<Record<string, AcademicRunRecord>>(loadSavedAcademicRuns)

  // Load this user's records after sign-in; wipe everything on sign-out or when a different user signs in.
  const userId = user?.id ?? null
  useEffect(() => {
    setHistory([]); setQuizResults([]); setLastRun(null); setPersistError(null)
    if (userId === null) return
    let cancelled = false
    setRecordsLoading(true)
    Promise.all([recordsApi.history(), recordsApi.quizResults()])
      .then(([h, q]) => { if (!cancelled) { setHistory(h.records.map(fromHistoryRow)); setQuizResults(q.results.map(fromQuizRow)) } })
      .catch((e) => { if (!cancelled) setPersistError(`Could not load your records: ${message(e)}`) })
      .finally(() => { if (!cancelled) setRecordsLoading(false) })
    return () => { cancelled = true }
  }, [userId])

  const setSnrDb = useCallback((v: number) => { if (isFinite(v)) setSnrDbRaw(Math.min(30, Math.max(0, v))) }, [])

  const recordRun = useCallback((r: NewRun) => {
    recordsApi.addHistory({
      source: r.source, modulation: r.modulation, snr_db: r.snrDb, channel: r.channel, ber: r.ber, bit_count: r.bitCount,
      error_count: r.errorCount, target_ber: r.targetBer, recommendation: r.recommendation, target_met: r.recommendationMet,
      experiment_id: r.experimentId ?? null,
    }).then((row) => { setHistory((h) => [fromHistoryRow(row), ...h]); setPersistError(null) })
      .catch((e) => setPersistError(`This run was not saved: ${message(e)}`))
  }, [])

  const deleteRecord = useCallback((id: string) => {
    recordsApi.deleteHistory(id).then(() => setHistory((h) => h.filter((x) => x.id !== id)))
      .catch((e) => setPersistError(`Could not delete the record: ${message(e)}`))
  }, [])
  const clearHistory = useCallback(() => {
    recordsApi.clearHistory().then(() => setHistory([])).catch((e) => setPersistError(`Could not clear history: ${message(e)}`))
  }, [])

  const recordQuiz = useCallback((r: Omit<QuizRecord, 'id' | 'timestamp'>) => {
    recordsApi.addQuiz({ experiment_id: r.experimentId, experiment_title: r.experimentTitle, score: r.score, total: r.total })
      .then((row) => { setQuizResults((q) => [fromQuizRow(row), ...q]); setPersistError(null) })
      .catch((e) => setPersistError(`Quiz result was not saved: ${message(e)}`))
  }, [])

  const applyPreset = useCallback((p: ExperimentPreset) => {
    if (p.scheme) setScheme(p.scheme)
    if (p.snrDb !== undefined) setSnrDbRaw(p.snrDb)
    if (p.targetBer !== undefined) setTargetBer(p.targetBer)
    if (p.bitCount !== undefined) setBitCount(p.bitCount)
    setPendingPreset(p)
  }, [])
  const consumePreset = useCallback(() => setPendingPreset(null), [])

  const saveAcademicRun = useCallback((record: AcademicRunRecord) => {
    setAcademicRuns((prev) => {
      const existing = prev[record.experimentId]
      if (
        existing &&
        JSON.stringify(existing.inputs) === JSON.stringify(record.inputs)
      ) {
        return prev
      }
      const updated = { ...prev, [record.experimentId]: record }
      try {
        localStorage.setItem(ACADEMIC_RUNS_STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // ignore
      }
      return updated
    })
  }, [])

  const getAcademicRun = useCallback((expId: string) => {
    return academicRuns[expId]
  }, [academicRuns])

  const value = useMemo<Ctx>(() => ({
    scheme, setScheme, snrDb, setSnrDb, targetBer, setTargetBer, bitCount, setBitCount, channel, setChannel, lastRun, setLastRun,
    history, recordRun, deleteRecord, clearHistory, quizResults, recordQuiz, recordsLoading, persistError,
    pendingPreset, applyPreset, consumePreset,
    academicRuns, saveAcademicRun, getAcademicRun,
  }), [scheme, snrDb, setSnrDb, targetBer, bitCount, channel, setChannel, lastRun, history, recordRun, deleteRecord, clearHistory, quizResults, recordQuiz,
    recordsLoading, persistError, pendingPreset, applyPreset, consumePreset, academicRuns, saveAcademicRun, getAcademicRun])

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>
}

export function useSimulation(): Ctx {
  const ctx = useContext(SimulationContext)
  if (!ctx) throw new Error('useSimulation must be used inside SimulationProvider')
  return ctx
}
