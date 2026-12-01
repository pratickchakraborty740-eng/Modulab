import type { ChannelId } from '../simulation/channel/registry'
import type { ModulationScheme } from '../types'
import type { HistoryRow, QuizRow } from '../services/api'

/** Records are stored per user in the server's SQLite database (not in the browser). */
export const STORAGE_LABEL = 'Server database (SQLite)'

export interface SimulationRecord {
  id: string; timestamp: string; isoTime: string
  source: string; modulation: ModulationScheme; snrDb: number; channel: ChannelId
  ber: number; bitCount: number; errorCount: number; targetBer: number
  recommendation: ModulationScheme; recommendationMet: boolean; experimentId: string | null
}
export interface QuizRecord { id: string; experimentId: string; experimentTitle: string; timestamp: string; score: number; total: number }

export const fromHistoryRow = (r: HistoryRow): SimulationRecord => ({
  id: r.id, isoTime: r.created_at, timestamp: new Date(r.created_at).toLocaleString(), source: r.source,
  modulation: r.modulation as ModulationScheme, snrDb: r.snr_db, channel: r.channel as ChannelId, ber: r.ber,
  bitCount: r.bit_count, errorCount: r.error_count, targetBer: r.target_ber,
  recommendation: r.recommendation as ModulationScheme, recommendationMet: r.target_met, experimentId: r.experiment_id,
})
export const fromQuizRow = (r: QuizRow): QuizRecord => ({
  id: r.id, experimentId: r.experiment_id, experimentTitle: r.experiment_title, timestamp: new Date(r.created_at).toLocaleString(),
  score: r.score, total: r.total,
})
