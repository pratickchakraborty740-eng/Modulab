import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

/** Shown to signed-in users who request a page their role does not permit. The server enforces the same rule. */
export function AccessDenied() {
  return (
    <div role="alert" className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <ShieldAlert size={28} className="mb-3 text-trace-red" aria-hidden="true" />
      <div className="silk mb-1 text-mark">Error 403</div>
      <h1 className="font-cond text-[24px] font-bold text-ink-900">Access denied</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-500">Your account does not have permission to view this page. If you think this is a mistake, ask an administrator to review your role.</p>
      <Link to="/dashboard" className="mt-5 border border-chassis-400 bg-chassis-50 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Go to my dashboard</Link>
    </div>
  )
}
