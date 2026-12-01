import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { dashboardPathFor, useAuth } from './AuthContext'
import type { Role } from '../services/api'
import { AccessDenied } from '../pages/AccessDenied'

export function FullPageSpinner({ label = 'Restoring session…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center gap-2 text-ink-500">
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span className="font-mono text-[12px]">{label}</span>
    </div>
  )
}

/** Requires a signed-in user. Waits for session restoration so a page refresh never bounces to /login. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'unauthenticated') return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

/** Requires one of the roles. Signed-in users without permission see Access Denied (no redirect loop). */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user, status } = useAuth()
  if (status === 'loading') return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <AccessDenied />
  return <Outlet />
}

/** Login/Register: signed-in users are sent onward instead of seeing the form again. */
export function PublicOnly() {
  const { user, status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSpinner />
  if (user) {
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname
    return <Navigate to={from && from !== '/login' ? from : dashboardPathFor(user.role)} replace />
  }
  return <Outlet />
}

/** /dashboard -> the dashboard matching the server-reported role. */
export function DashboardRedirect() {
  const { user } = useAuth()
  return user ? <Navigate to={dashboardPathFor(user.role)} replace /> : <Navigate to="/login" replace />
}
