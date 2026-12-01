import React from 'react'

/** Horizontal slider styled as an instrument fader with a tick scale. */
export function Slider({
  label, value, min, max, step = 1, unit = '', onChange, ticks,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string
  onChange: (v: number) => void; ticks?: number[]
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="silk">{label}</span>
        <span className="readout font-mono text-[15px] font-semibold text-ink-900">
          {step < 1 ? value.toFixed(1) : value}
          {unit && <span className="ml-0.5 text-[11px] font-normal text-ink-400">{unit}</span>}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
        className="modulab-fader w-full"
        style={{ background: `linear-gradient(to right, rgb(var(--mark)) ${pct}%, rgb(var(--chassis-300)) ${pct}%)` }}
      />
      <div className="mt-1 flex justify-between font-mono text-[9px] text-ink-300">
        {(ticks ?? [min, max]).map((t) => <span key={t}>{t}{unit}</span>)}
      </div>
      <style>{`
        input[type="range"].modulab-fader{-webkit-appearance:none;appearance:none;height:3px;outline:none;border-radius:0;}
        input[type="range"].modulab-fader::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:11px;height:20px;border-radius:1px;background:rgb(var(--chassis-100));border:1px solid rgb(var(--chassis-500));box-shadow:0 1px 2px rgba(0,0,0,.25);cursor:pointer;}
        input[type="range"].modulab-fader::-moz-range-thumb{width:11px;height:20px;border-radius:1px;background:rgb(var(--chassis-100));border:1px solid rgb(var(--chassis-500));box-shadow:0 1px 2px rgba(0,0,0,.25);cursor:pointer;}
      `}</style>
    </div>
  )
}

/** Row of hardware-style selector buttons. */
export function Selector<T extends string>({
  label, value, options, onChange, columns,
}: {
  label?: string; value: T; options: { label: string; value: T; disabled?: boolean }[]
  onChange: (v: T) => void; columns?: number
}) {
  return (
    <div>
      {label && <div className="silk mb-1.5">{label}</div>}
      <div className="grid gap-px border border-chassis-300 bg-chassis-300"
        style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0,1fr))` }}>
        {options.map((o) => {
          const active = o.value === value
          return (
            <button key={o.value} disabled={o.disabled} onClick={() => onChange(o.value)} title={o.disabled ? 'Future extension' : undefined}
              className={`px-2 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                o.disabled ? 'cursor-not-allowed bg-chassis-200 text-ink-300'
                : active ? 'bg-ink-900 text-chassis-50'
                : 'bg-chassis-50 text-ink-500 hover:bg-chassis-100 hover:text-ink-900'}`}>
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Dropdown<T extends string>({
  label, value, options, onChange,
}: { label: string; value: T; options: { label: string; value: T }[]; onChange: (v: T) => void }) {
  return (
    <div>
      <div className="silk mb-1.5">{label}</div>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}
        className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none focus:border-mark">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

/** Primary action — the physical "RUN" key on the panel. */
export function RunButton({
  children, onClick, disabled, variant = 'primary', className = '',
}: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean
  variant?: 'primary' | 'secondary' | 'danger'; className?: string
}) {
  const styles = {
    primary: 'bg-mark text-chassis-50 border-mark hover:bg-mark-soft',
    secondary: 'bg-chassis-50 text-ink-700 border-chassis-400 hover:bg-chassis-100',
    danger: 'bg-chassis-50 text-trace-red border-chassis-400 hover:bg-trace-red/5',
  }[variant]
  return (
    <button onClick={onClick} disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 border px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] shadow-raised transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${styles} ${className}`}>
      {children}
    </button>
  )
}

/** Collapsible "How it works" explainer used across modules. */
export function HowItWorks({ title = 'How it works', steps, note }: { title?: string; steps: string[]; note?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="border border-chassis-300 bg-chassis-100">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2 text-left">
        <span className="silk text-ink-500">{title}</span>
        <span className="font-mono text-[11px] text-ink-400">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="border-t border-chassis-300 px-3 py-3">
          <ol className="space-y-1">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-2 font-mono text-[11px] text-ink-700">
                <span className="text-ink-300">{String(i + 1).padStart(2, '0')}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          {note && <p className="mt-2.5 border-t border-chassis-300 pt-2 text-[12px] leading-relaxed text-ink-500">{note}</p>}
        </div>
      )}
    </div>
  )
}

/** Marks a value's provenance so the UI never blurs measured vs theoretical vs predicted. */
export function SourceTag({ kind }: { kind: 'SIMULATED' | 'THEORETICAL' | 'ML' | 'RULE-BASED' | 'FUTURE' }) {
  const tone = {
    SIMULATED: 'border-trace-green/50 text-trace-green bg-trace-green/10',
    THEORETICAL: 'border-trace-blue/50 text-trace-blue bg-trace-blue/10',
    ML: 'border-trace-violet/50 text-trace-violet bg-trace-violet/10',
    'RULE-BASED': 'border-ink-300 text-ink-500 bg-chassis-200',
    FUTURE: 'border-chassis-400 text-ink-300 bg-chassis-200',
  }[kind]
  return <span className={`border px-1.5 py-[1px] font-mono text-[9px] font-semibold uppercase tracking-[0.1em] ${tone}`}>{kind}</span>
}
