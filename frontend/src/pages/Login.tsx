import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Info, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { emailError } from '../auth/validation'
import { ApiError } from '../services/http'
import { AuthHeader, Notice, PasswordField, SubmitButton, TextField } from '../components/auth/FormBits'

interface RoleInfo {
  role: 'student' | 'admin'
  title: string
  icon: string
  badge: string
  demoEmail: string
  demoPass: string
  tagline: string
  permissions: string[]
  dashboardPath: string
}

const ROLES_INFO: RoleInfo[] = [
  {
    role: 'student',
    title: 'Student',
    icon: '👨‍🎓',
    badge: 'Full Platform Access',
    demoEmail: 'sam@example.com',
    demoPass: 'Str0ngPassw0rd!x',
    tagline: 'Access to Adaptive Modulation, Modulation Lab, 10 Virtual Lab experiments, Reports & Quizzes',
    permissions: [
      'Adaptive Modulation System with dynamic closed-loop AMC & carrier controls',
      'Interactive 10 Virtual Lab experiments with real-time waveform synthesis',
      'Modulation Lab simulator with AWGN, Rayleigh & Rician channels',
      'Official laboratory report generation and 100-question quiz bank',
    ],
    dashboardPath: '/dashboard/student',
  },
  {
    role: 'admin',
    title: 'Administrator',
    icon: '⚙️',
    badge: 'System Governance & Maintenance',
    demoEmail: 'ada@example.com',
    demoPass: 'Str0ngPassw0rd!x',
    tagline: 'Maintain the platform, manage users & monitor system telemetry',
    permissions: [
      'User administration: search, promote, activate, or deactivate accounts',
      'System health telemetry, server status & SQLite database metrics',
      'Full RBAC (Role-Based Access Control) enforcement & audit logging',
      'Platform maintenance and security governance',
    ],
    dashboardPath: '/dashboard/admin',
  },
]

export function Login() {
  const { login, sessionExpired, serverUnreachable } = useAuth()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedRoleInfo, setSelectedRoleInfo] = useState<'student' | 'admin' | null>(null)

  async function performLogin(targetEmail: string, targetPass: string) {
    setLoading(true)
    setError(null)
    try {
      await login(targetEmail.trim(), targetPass)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs = { email: emailError(email) ?? undefined, password: password ? undefined : 'Enter your password.' }
    setFieldErrors(errs); setError(null)
    if (errs.email || errs.password) return
    await performLogin(email, password)
  }

  function handleQuickLogin(demoEmail: string, demoPass: string) {
    setEmail(demoEmail)
    setPassword(demoPass)
    setFieldErrors({})
    performLogin(demoEmail, demoPass)
  }

  return (
    <>
      <AuthHeader title="Log in" subtitle="Select your role for 1-click quick login or enter your credentials." />

      {/* Quick 1-Click Role Login Bar with (i) Info buttons */}
      <div className="border-b border-chassis-300 bg-chassis-100/70 p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="silk text-ink-500">Quick 1-Click Demo Login</span>
          <span className="text-[10px] text-ink-400">Click (i) to inspect role permissions</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ROLES_INFO.map((r) => {
            const isInfoOpen = selectedRoleInfo === r.role
            return (
              <div key={r.role} className="flex items-stretch rounded border border-chassis-300 bg-white shadow-xs overflow-hidden">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickLogin(r.demoEmail, r.demoPass)}
                  className="flex flex-1 items-center justify-center gap-1.5 px-2.5 py-2 text-[12px] font-medium text-ink-800 transition-colors hover:bg-mark/5 hover:text-mark active:scale-[0.98] disabled:opacity-50"
                  title={`Sign in as ${r.title} (${r.demoEmail})`}
                >
                  <span>{r.icon}</span>
                  <span>{r.title}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedRoleInfo(isInfoOpen ? null : r.role)
                  }}
                  className={`flex items-center justify-center border-l px-2 transition-colors ${
                    isInfoOpen
                      ? 'border-mark bg-mark text-white'
                      : 'border-chassis-200 text-ink-400 hover:bg-chassis-100 hover:text-ink-700'
                  }`}
                  title={`View ${r.title} permissions and scope`}
                  aria-label={`View ${r.title} permissions`}
                >
                  <Info size={13} />
                </button>
              </div>
            )
          })}
        </div>

        {/* Minimized Role Info Drawer (only displays when a user clicks (i) on any role) */}
        {selectedRoleInfo && (() => {
          const r = ROLES_INFO.find((x) => x.role === selectedRoleInfo)!
          return (
            <div className="mt-3 rounded border border-mark/40 bg-white p-3 text-[12px] shadow-sm">
              <div className="flex items-center justify-between border-b border-chassis-200 pb-1.5">
                <div className="flex items-center gap-1.5 font-bold text-ink-900">
                  <span>{r.icon}</span>
                  <span>{r.title} Role Permissions</span>
                  <span className="rounded bg-chassis-200 px-1.5 py-0.5 text-[10px] font-normal text-ink-600">{r.badge}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRoleInfo(null)}
                  className="text-ink-400 hover:text-ink-800 p-0.5 rounded"
                  title="Close role details"
                >
                  <X size={14} />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-ink-600">{r.tagline}</p>
              <ul className="mt-1.5 space-y-0.5 text-[11px] text-ink-500">
                {r.permissions.map((p, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <span className="text-mark">•</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2.5 pt-2 border-t border-chassis-200 flex items-center justify-between">
                <span className="font-mono text-[10px] text-ink-400">Destination: {r.dashboardPath}</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickLogin(r.demoEmail, r.demoPass)}
                  className="font-mono text-[11px] font-bold text-mark hover:underline"
                >
                  Sign in as {r.title} →
                </button>
              </div>
            </div>
          )
        })()}
      </div>

      <form onSubmit={submit} noValidate className="space-y-4 p-6">
        {notice && <Notice tone="success">{notice}</Notice>}
        {sessionExpired && !error && <Notice tone="info">Your session ended. Please sign in again.</Notice>}
        {serverUnreachable && <Notice tone="error">Cannot reach the ModuLab server. Check that the backend is running, then reload.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={fieldErrors.email} />
        <PasswordField label="Password" autoComplete="current-password" value={password} onChange={setPassword} error={fieldErrors.password} />
        <SubmitButton loading={loading}>{loading ? 'Signing in…' : 'Log in'}</SubmitButton>
        <div className="flex justify-between text-[12px]">
          <Link to="/forgot-password" className="text-ink-500 hover:text-ink-900 hover:underline">Forgot password?</Link>
          <Link to="/register" className="text-mark hover:underline">Create an account</Link>
        </div>
      </form>
    </>
  )
}
