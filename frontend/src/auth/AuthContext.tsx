import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { authApi, type Role, type User } from '../services/api'
import { ApiError, onAuthFailure, refreshSession, tokenStore } from '../services/http'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthCtx {
  user: User | null
  status: AuthStatus
  /** The last session ended unexpectedly (expired / revoked / account disabled). */
  sessionExpired: boolean
  /** The server could not be reached while restoring the session. */
  serverUnreachable: boolean
  login: (email: string, password: string) => Promise<User>
  logout: () => Promise<void>
  reloadUser: () => Promise<void>
  hasRole: (...roles: Role[]) => boolean
}

export const AuthContext = createContext<AuthCtx | null>(null)

export const dashboardPathFor = (role: Role): string =>
  role === 'admin' ? '/dashboard/admin' : role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [sessionExpired, setSessionExpired] = useState(false)
  const [serverUnreachable, setServerUnreachable] = useState(false)
  const restored = useRef(false)

  const clear = useCallback((expired = false) => {
    tokenStore.set(null); setUser(null); setStatus('unauthenticated'); setSessionExpired(expired)
  }, [])

  // Restore after a page load: refresh cookie -> new access token -> /me. The role shown in the UI
  // always comes from the server here, never from client-side storage.
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    ;(async () => {
      try {
        const token = await refreshSession()
        if (!token) { clear(); return }
        const { user: me } = await authApi.me()
        setUser(me); setStatus('authenticated')
      } catch (err) {
        if (err instanceof ApiError && err.isNetwork) setServerUnreachable(true)
        clear()
      }
    })()
  }, [clear])

  useEffect(() => { onAuthFailure(() => clear(true)); return () => onAuthFailure(null) }, [clear])

  const login = useCallback(async (email: string, password: string) => {
    const { access_token } = await authApi.login({ email, password })
    tokenStore.set(access_token)
    try {
      const { user: me } = await authApi.me() // profile and role loaded from the server
      setUser(me); setStatus('authenticated'); setSessionExpired(false); setServerUnreachable(false)
      return me
    } catch (err) { tokenStore.set(null); throw err }
  }, [])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch { /* server may be down: still end the local session */ }
    clear(false)
  }, [clear])

  const reloadUser = useCallback(async () => { setUser((await authApi.me()).user) }, [])
  const hasRole = useCallback((...roles: Role[]) => !!user && roles.includes(user.role), [user])

  const value = useMemo<AuthCtx>(() => ({ user, status, sessionExpired, serverUnreachable, login, logout, reloadUser, hasRole }),
    [user, status, sessionExpired, serverUnreachable, login, logout, reloadUser, hasRole])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
