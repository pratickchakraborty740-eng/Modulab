/** Typed endpoints. Every call goes through apiFetch (auth header, silent refresh, error mapping). */
import { API_BASE, ApiError, apiFetch, csrfHeader } from './http'

export { ApiError }
export const API_BASE_URL = API_BASE
export type Role = 'student' | 'instructor' | 'admin'

export interface User { id: number; email: string; full_name: string; role: Role; is_active: boolean; created_at: string; last_login_at: string | null }
export interface BackendHealth { status: string; service: string; version: string; storage: string; ml_backend: string }
export interface HistoryRow {
  id: string; created_at: string; source: string; modulation: string; snr_db: number; channel: string; ber: number
  bit_count: number; error_count: number; target_ber: number; recommendation: string; target_met: boolean; experiment_id: string | null
}
export interface QuizRow { id: string; created_at: string; experiment_id: string; experiment_title: string; score: number; total: number }
export interface ProgressRow { experiment_id: string; simulation_runs: number; quiz_best: number | null; quiz_total: number | null; status: 'not_started' | 'in_progress' | 'completed'; updated_at: string }
export interface StudentDashboard {
  counts: { simulations: number; quiz_attempts: number; experiments_completed: number }
  last_simulation: HistoryRow | null; recent_simulations: HistoryRow[]; progress: ProgressRow[]; recent_quizzes: QuizRow[]
}
export interface InstructorDashboard {
  student_count: number; active_student_count: number
  experiments: { experiment_id: string; students_ran: number; students_completed: number; total_runs: number; quiz_attempts: number; avg_score_pct: number | null }[]
  recent_activity: { simulations_last_7_days: number; quiz_attempts_last_7_days: number }
}
export interface AuditEntry { id: number; created_at: string; actor_email: string | null; action: string; target_email: string | null; detail: string | null }
export interface AdminDashboard {
  total_users: number; active_users: number; inactive_users: number; users_by_role: Record<Role, number>; recent_registrations: User[]
  usage: { simulations_total: number; simulations_last_7_days: number; quiz_attempts_total: number; users_with_active_session: number }
  audit: AuditEntry[]
}
export interface UserPage { users: User[]; total: number; page: number; page_size: number; pages: number }

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })
const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) })

export const authApi = {
  register: (b: { full_name: string; email: string; password: string; confirm_password: string }) => apiFetch<{ user: User }>('/api/auth/register', post(b), { auth: false }),
  login: (b: { email: string; password: string }) => apiFetch<{ access_token: string; expires_in: number }>('/api/auth/login', post(b), { auth: false }),
  me: () => apiFetch<{ user: User }>('/api/auth/me'),
  updateMe: (full_name: string) => apiFetch<{ user: User }>('/api/auth/me', patch({ full_name })),
  logout: () => apiFetch<{ detail: string }>('/api/auth/logout', { method: 'POST', headers: csrfHeader() }, { auth: false }),
  changePassword: (b: { current_password: string; new_password: string; confirm_password: string }) => apiFetch<{ detail: string }>('/api/auth/change-password', post(b)),
  forgotPassword: (email: string) => apiFetch<{ detail: string }>('/api/auth/forgot-password', post({ email }), { auth: false }),
  resetPassword: (b: { token: string; new_password: string; confirm_password: string }) => apiFetch<{ detail: string }>('/api/auth/reset-password', post(b), { auth: false }),
}
export const dashboardApi = {
  student: () => apiFetch<StudentDashboard>('/api/student/dashboard'),
  instructor: () => apiFetch<InstructorDashboard>('/api/instructor/dashboard'),
  admin: () => apiFetch<AdminDashboard>('/api/admin/dashboard'),
}
export const adminApi = {
  users: (p: { search?: string; role?: string; page?: number; page_size?: number }) => {
    const q = new URLSearchParams()
    Object.entries(p).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)) })
    return apiFetch<UserPage>(`/api/admin/users?${q}`)
  },
  setRole: (id: number, role: Role) => apiFetch<{ user: User }>(`/api/admin/users/${id}/role`, patch({ role })),
  setActive: (id: number, is_active: boolean) => apiFetch<{ user: User }>(`/api/admin/users/${id}/status`, patch({ is_active })),
  audit: (limit = 50) => apiFetch<{ entries: AuditEntry[] }>(`/api/admin/audit?limit=${limit}`),
}
export const recordsApi = {
  history: () => apiFetch<{ storage: string; records: HistoryRow[] }>('/api/history'),
  addHistory: (b: Omit<HistoryRow, 'id' | 'created_at'>) => apiFetch<HistoryRow>('/api/history', post(b)),
  deleteHistory: (id: string) => apiFetch<{ deleted: string }>(`/api/history/${id}`, { method: 'DELETE' }),
  clearHistory: () => apiFetch<{ deleted: number }>('/api/history', { method: 'DELETE' }),
  quizResults: () => apiFetch<{ results: QuizRow[] }>('/api/quiz/results'),
  addQuiz: (b: { experiment_id: string; experiment_title: string; score: number; total: number }) => apiFetch<QuizRow>('/api/quiz/results', post(b)),
}
export const api = {
  async health(): Promise<BackendHealth | null> {
    try { return await apiFetch<BackendHealth>('/api/health', {}, { auth: false, timeoutMs: 2500 }) } catch { return null }
  },
  trainModel: (body: { algorithm: 'decision_tree' | 'random_forest'; samples: number; snr_min?: number; snr_max?: number; target_ber: number; mode?: 'SIMULATED' | 'THEORETICAL'; max_depth?: number; n_estimators?: number; seed?: number }) =>
    apiFetch<{ model_id: string; algorithm: string; accuracy: number; train_size: number; test_size: number; classes: string[]; feature_names: string[]; feature_importances: number[]; depth: number | null; leaves: number | null; dataset_rows: number; dataset_mode: string }>('/api/ml/train', post(body), { timeoutMs: 300000 }),
  predict: (body: { model_id: string; snr: number; target_ber: number; noise?: string }) =>
    apiFetch<{ model_id: string; algorithm: string; prediction: string; confidence: number; class_probabilities: Record<string, number>; features: Record<string, number>; model_accuracy: number
      decision_path: { feature_index: number; feature_name: string; threshold: number; value: number; went_left: boolean }[] | null; rule_based_decision: string; agrees_with_rule: boolean }>('/api/ml/predict', post(body)),
}
