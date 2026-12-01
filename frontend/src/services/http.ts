/**
 * Low-level HTTP client for the ModuLab API.
 *  - The short-lived ACCESS token lives only in this module's memory: never in localStorage,
 *    sessionStorage or a URL. A reload simply triggers a silent refresh.
 *  - The long-lived REFRESH token is an HttpOnly cookie that JavaScript cannot read.
 *  - Cookie-authenticated requests carry an X-CSRF-Token header (double-submit pattern).
 */
export const API_BASE: string = import.meta.env.VITE_API_URL ?? '' // '' = same origin (Vite proxy in dev)

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code: string = 'error', readonly fields: Record<string, string> = {}) {
    super(message); this.name = 'ApiError'
  }
  get isNetwork() { return this.status === 0 }
}

let accessToken: string | null = null
export const tokenStore = { get: () => accessToken, set: (t: string | null) => { accessToken = t } }

let authFailureHandler: (() => void) | null = null
/** Called when a session can no longer be recovered (refresh failed mid-use). */
export function onAuthFailure(fn: (() => void) | null) { authFailureHandler = fn }

function readCookie(name: string): string {
  const m = document.cookie.split('; ').find((c) => c.startsWith(name + '='))
  return m ? decodeURIComponent(m.slice(name.length + 1)) : ''
}
// Read fresh on every call: the server rotates the CSRF token with each refresh.
export const csrfHeader = () => ({ 'X-CSRF-Token': readCookie('modulab_csrf') })

async function parseError(res: Response): Promise<ApiError> {
  let body: any = null
  try { body = await res.json() } catch { /* non-JSON body */ }
  const d = body?.detail
  if (d && typeof d === 'object') return new ApiError(d.message ?? 'Request failed.', res.status, d.code ?? 'error', d.fields ?? {})
  if (typeof d === 'string') return new ApiError(d, res.status)
  return new ApiError(res.status >= 500 ? 'The server had a problem. Please try again.' : 'Request failed.', res.status)
}

async function send(path: string, init: RequestInit = {}, withAuth = true): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (withAuth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  try {
    return await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include' })
  } catch {
    throw new ApiError('Cannot reach the ModuLab server. Check that the backend is running.', 0, 'network')
  }
}

let inflightRefresh: Promise<string | null> | null = null

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers (React StrictMode's double
 * effect, several requests expiring together) share ONE request: the server rotates refresh tokens,
 * so two parallel refreshes would otherwise look like token theft.
 */
export function refreshSession(): Promise<string | null> {
  if (inflightRefresh) return inflightRefresh
  const attempt = (async () => {
    const res = await send('/api/auth/refresh', { method: 'POST', headers: csrfHeader() }, false)
    if (!res.ok) { accessToken = null; return null }
    accessToken = (await res.json()).access_token as string
    return accessToken
  })()
  // Share the request only while it is PENDING. Clearing the moment it settles means a later call
  // (for example a token that expired right after a refresh) always performs a genuinely new refresh
  // instead of being handed the previous, now-stale result.
  inflightRefresh = attempt
  const clear = () => { if (inflightRefresh === attempt) inflightRefresh = null }
  attempt.then(clear, clear)
  return attempt
}

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}, opts: { auth?: boolean; timeoutMs?: number } = {}): Promise<T> {
  const { auth = true, timeoutMs = 60000 } = opts
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const run = () => send(path, { ...init, signal: controller.signal }, auth)
  try {
    let res = await run()
    if (res.status === 401 && auth) {
      const code = (await res.clone().json().catch(() => null))?.detail?.code
      if (code === 'token_expired' || code === 'not_authenticated') {
        const renewed = await refreshSession()
        if (renewed) res = await run()
        else { authFailureHandler?.(); throw new ApiError('Your session has expired. Please sign in again.', 401, 'session_expired') }
      } else if (code === 'account_unavailable') authFailureHandler?.()
    }
    if (!res.ok) throw await parseError(res)
    if (res.status === 204) return undefined as T
    return ((res.headers.get('content-type') ?? '').includes('application/json') ? await res.json() : await res.text()) as T
  } catch (err) {
    if (err instanceof ApiError) throw err
    if ((err as Error).name === 'AbortError') throw new ApiError('The request took too long.', 0, 'timeout')
    throw err
  } finally {
    clearTimeout(timer)
  }
}
