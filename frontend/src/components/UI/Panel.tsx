import React from 'react'

/** A module mounted on the instrument chassis. Square corners, thin rules, silkscreen header. */
export function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`border border-chassis-300 bg-chassis-50 shadow-panel ${className}`}>{children}</section>
}

export function PanelHeader({
  label,
  title,
  action,
  dense = false,
}: {
  label?: string
  title?: string
  action?: React.ReactNode
  dense?: boolean
}) {
  return (
    <header className={`flex items-center justify-between gap-3 border-b border-chassis-300 bg-chassis-100 px-4 ${dense ? 'py-2' : 'py-2.5'}`}>
      <div className="min-w-0">
        {label && <div className="silk">{label}</div>}
        {title && <h3 className="truncate font-cond text-[14px] font-semibold tracking-tight text-ink-900">{title}</h3>}
      </div>
      {action}
    </header>
  )
}

export function PanelBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-4 ${className}`}>{children}</div>
}

/**
 * A recessed measurement display. Dark phosphor surface with a graticule —
 * this is where signals, constellations and traces are drawn.
 */
export function Screen({
  children,
  className = '',
  graticule = true,
  label,
}: {
  children: React.ReactNode
  className?: string
  graticule?: boolean
  label?: string
}) {
  return (
    <div className={`relative overflow-hidden border border-screen-600 bg-screen-900 shadow-inset ${className}`}>
      {graticule && <div className="pointer-events-none absolute inset-0 bg-graticule bg-graticule" />}
      {label && (
        <div className="pointer-events-none absolute left-3 top-2.5 z-10 font-mono text-label uppercase tracking-[0.14em] text-trace-green/50">
          {label}
        </div>
      )}
      <div className="relative">{children}</div>
    </div>
  )
}
