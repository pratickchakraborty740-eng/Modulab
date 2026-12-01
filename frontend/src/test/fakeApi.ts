import { vi } from 'vitest'

export interface FakeUser { id: number; email: string; full_name: string; role: 'student' | 'instructor' | 'admin'; is_active: boolean; password: string }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const err = (status: number, code: string, message: string) => json({ detail: { code, message } }, status)

export const USERS: FakeUser[] = [
  { id: 1, email: 'sam@example.com', full_name: 'Sam Student', role: 'student', is_active: true, password: 'Str0ngPassw0rd!x' },
  { id: 2, email: 'ina@example.com', full_name: 'Ina Instructor', role: 'instructor', is_active: true, password: 'Str0ngPassw0rd!x' },
  { id: 3, email: 'ada@example.com', full_name: 'Ada Admin', role: 'admin', is_active: true, password: 'Str0ngPassw0rd!x' },
]
export const PASSWORD = 'Str0ngPassw0rd!x'

/** An in-memory stand-in for the ModuLab API: real HTTP shapes, real status codes, no network. */
export function installFakeApi(opts: { signedInAs?: number } = {}) {
  const state = {
    users: USERS.map((u) => ({ ...u })),
    sessionUserId: opts.signedInAs ?? (null as number | null),   // the HttpOnly refresh cookie
    tokens: new Map<string, number>(),
    expired: new Set<string>(),
    failRefresh: false,
    refreshCalls: 0,
    registered: [] as string[],
    log: [] as string[],
  }
  let n = 0
  const issue = (userId: number) => { const t = `tok-${userId}-${++n}`; state.tokens.set(t, userId); return t }
  const userOf = (init?: RequestInit) => {
    const h = new Headers(init?.headers).get('Authorization')?.replace('Bearer ', '')
    if (!h) return { error: err(401, 'not_authenticated', 'Authentication required.') }
    if (state.expired.has(h)) return { error: err(401, 'token_expired', 'Your session has expired.') }
    const id = state.tokens.get(h)
    const user = state.users.find((u) => u.id === id)
    if (!user || !user.is_active) return { error: err(401, 'account_unavailable', 'This account is unavailable.') }
    return { user }
  }
  const pub = (u: FakeUser) => ({ id: u.id, email: u.email, full_name: u.full_name, role: u.role, is_active: u.is_active, created_at: '2026-01-01T00:00:00+00:00', last_login_at: null })

  const handler = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname, method = (init?.method ?? 'GET').toUpperCase()
    state.log.push(`${method} ${path}`)
    const body = init?.body ? JSON.parse(String(init.body)) : {}

    if (path === '/api/auth/refresh') {
      state.refreshCalls++
      const u = state.users.find((x) => x.id === state.sessionUserId)
      if (state.failRefresh || !u || !u.is_active) return err(401, 'no_session', 'No active session.')
      return json({ access_token: issue(u.id), token_type: 'bearer', expires_in: 900 })
    }
    if (path === '/api/auth/login') {
      const u = state.users.find((x) => x.email === String(body.email).toLowerCase())
      if (!u || u.password !== body.password) return err(401, 'invalid_credentials', 'Incorrect email or password.')
      if (!u.is_active) return err(403, 'account_disabled', 'This account has been deactivated.')
      state.sessionUserId = u.id
      return json({ access_token: issue(u.id), token_type: 'bearer', expires_in: 900 })
    }
    if (path === '/api/auth/logout') { state.sessionUserId = null; return json({ detail: 'Logged out.' }) }
    if (path === '/api/auth/register') {
      if (state.users.some((x) => x.email === String(body.email).toLowerCase())) return err(409, 'email_taken', 'An account with this email already exists.')
      state.registered.push(body.email)
      return json({ user: { id: 99, email: body.email, full_name: body.full_name, role: 'student' } }, 201)
    }
    if (path === '/api/auth/forgot-password') return json({ detail: 'If an account exists for that email, a reset link has been sent.' }, 202)
    if (path === '/api/health') return json({ status: 'ok' })

    const { user, error } = userOf(init)
    if (error) return error
    if (path === '/api/auth/me') return json({ user: pub(user!) })
    if (path === '/api/student/dashboard') {
      if (user!.role !== 'student') return err(403, 'forbidden', 'You do not have permission to do this.')
      return json({ counts: { simulations: 0, quiz_attempts: 0, experiments_completed: 0 }, last_simulation: null, recent_simulations: [], progress: [], recent_quizzes: [] })
    }
    if (path === '/api/instructor/dashboard') {
      if (user!.role === 'student') return err(403, 'forbidden', 'You do not have permission to do this.')
      return json({ student_count: 1, active_student_count: 1, experiments: [], recent_activity: { simulations_last_7_days: 0, quiz_attempts_last_7_days: 0 } })
    }
    if (path.startsWith('/api/admin')) {
      if (user!.role !== 'admin') return err(403, 'forbidden', 'You do not have permission to do this.')
      if (path === '/api/admin/dashboard') return json({ total_users: 3, active_users: 3, inactive_users: 0, users_by_role: { student: 1, instructor: 1, admin: 1 },
        recent_registrations: state.users.map(pub), usage: { simulations_total: 0, simulations_last_7_days: 0, quiz_attempts_total: 0, users_with_active_session: 1 }, audit: [] })
      if (path === '/api/admin/users') return json({ users: state.users.map(pub), total: 3, page: 1, page_size: 8, pages: 1 })
    }
    if (path === '/api/history' && method === 'POST') return json({ ...body, id: `h${++n}`, created_at: new Date().toISOString() }, 201)
    if (path === '/api/history') return json({ storage: 'SQLite', records: [] })
    if (path === '/api/quiz/results') return json({ results: [] })
    return err(404, 'not_found', 'Not found')
  }
  const spy = vi.fn(handler)
  vi.stubGlobal('fetch', spy)
  return Object.assign(state, { issue, spy })
}
