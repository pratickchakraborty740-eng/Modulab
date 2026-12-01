import React, { useId, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Info, Loader2 } from 'lucide-react'

export function AuthHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-chassis-300 bg-chassis-100 px-6 py-4">
      <h1 className="font-cond text-[22px] font-bold tracking-tight text-ink-900">{title}</h1>
      {subtitle && <p className="mt-1 text-[12px] leading-relaxed text-ink-500">{subtitle}</p>}
    </div>
  )
}

export function Notice({ tone, children }: { tone: 'error' | 'success' | 'info'; children: React.ReactNode }) {
  const style = { error: 'border-trace-red/40 bg-trace-red/5 text-trace-red', success: 'border-trace-green/40 bg-trace-green/10 text-ink-700', info: 'border-chassis-400 bg-chassis-200 text-ink-600' }[tone]
  const Icon = tone === 'error' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 border px-3 py-2 text-[12px] leading-relaxed ${style}`}>
      <Icon size={14} className="mt-0.5 shrink-0" aria-hidden="true" /><div>{children}</div>
    </div>
  )
}

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string
}

export function TextField({ label, value, onChange, error, hint, ...rest }: FieldProps) {
  const id = useId()
  const describedBy = [error ? `${id}-err` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="silk mb-1.5 block">{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={describedBy}
        className={`w-full border bg-chassis-50 px-3 py-2 font-mono text-[13px] text-ink-900 outline-none focus:border-mark ${error ? 'border-trace-red' : 'border-chassis-300'}`} {...rest} />
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-[11px] text-ink-400">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-[11px] text-trace-red">{error}</p>}
    </div>
  )
}

export function PasswordField({ label, value, onChange, error, hint, ...rest }: FieldProps) {
  const [shown, setShown] = useState(false)
  const id = useId()
  const describedBy = [error ? `${id}-err` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="silk mb-1.5 block">{label}</label>
      <div className="relative">
        <input id={id} type={shown ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={describedBy}
          className={`w-full border bg-chassis-50 py-2 pl-3 pr-10 font-mono text-[13px] text-ink-900 outline-none focus:border-mark ${error ? 'border-trace-red' : 'border-chassis-300'}`} {...rest} />
        <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown}
          className="absolute inset-y-0 right-0 px-3 text-ink-400 hover:text-ink-900">{shown ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}</button>
      </div>
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-[11px] text-ink-400">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-[11px] text-trace-red">{error}</p>}
    </div>
  )
}

export function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={loading}
      className="flex w-full items-center justify-center gap-2 border border-mark bg-mark px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 shadow-raised hover:bg-mark-soft disabled:cursor-not-allowed disabled:opacity-60">
      {loading && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}{children}
    </button>
  )
}

export function PasswordChecklist({ rules, strength }: { rules: { id: string; label: string; ok: boolean }[]; strength: number }) {
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1" aria-hidden="true">{[1, 2, 3, 4].map((n) => <span key={n} className={`h-1 flex-1 ${n <= strength ? (strength >= 3 ? 'bg-trace-green' : 'bg-trace-amber') : 'bg-chassis-300'}`} />)}</div>
        <span className="w-12 text-right font-mono text-[10px] text-ink-500">{labels[strength]}</span>
      </div>
      <ul className="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2">
        {rules.map((r) => <li key={r.id} className={`flex items-center gap-1.5 text-[11px] ${r.ok ? 'text-ink-700' : 'text-ink-400'}`}>
          <span aria-hidden="true" className={r.ok ? 'text-trace-green' : ''}>{r.ok ? '✓' : '○'}</span>{r.label}<span className="sr-only">{r.ok ? ' (met)' : ' (not met)'}</span></li>)}
      </ul>
    </div>
  )
}
