import React from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/** Bottom measurement rail: a compact strip of live labelled values. */
export function StatusRail({ items }: { items: { label: string; value: string; tone?: string }[] }) {
  return (
    <div className="flex items-center gap-px overflow-x-auto bg-chassis-300" role="status" aria-label="Simulation status">
      {items.map((it) => (
        <div key={it.label} className="flex min-w-0 shrink-0 items-baseline gap-2 bg-chassis-50 px-3 py-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-400">{it.label}</span>
          <span className={`readout font-mono text-[11px] font-medium ${it.tone ?? 'text-ink-900'}`}>{it.value}</span>
        </div>
      ))}
      <div className="flex-1 bg-chassis-50 py-1.5" />
    </div>
  )
}

export function WorkspaceHeader({
  label,
  title,
  description,
  actions,
  backTo,
  backLabel,
  showBack = true,
}: {
  label: string
  title: string
  description?: string
  actions?: React.ReactNode
  backTo?: string
  backLabel?: string
  showBack?: boolean
}) {
  const navigate = useNavigate()

  return (
    <div className="mb-5 border-b border-chassis-300 pb-4">
      {showBack && (
        <div className="mb-2">
          {backTo ? (
            <Link
              to={backTo}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ink-500 hover:text-ink-900 transition-colors"
            >
              <ArrowLeft size={12} />
              <span>{backLabel ?? 'Back'}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) {
                  navigate(-1)
                } else {
                  navigate('/')
                }
              }}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-ink-500 hover:text-ink-900 transition-colors"
              title="Return to previous page"
            >
              <ArrowLeft size={12} />
              <span>Back</span>
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="silk mb-1.5 text-mark">{label}</div>
          <h1 className="font-cond text-[26px] font-bold leading-tight tracking-tight text-ink-900">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}
