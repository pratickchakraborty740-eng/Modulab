import React from 'react'

type Tone = 'default' | 'green' | 'amber' | 'red' | 'cyan'

const TONE: Record<Tone, string> = {
  default: 'text-trace-green',
  green: 'text-trace-green',
  amber: 'text-trace-amber',
  red: 'text-trace-red',
  cyan: 'text-trace-cyan',
}

/** A measurement readout, styled like a digit window on a test instrument. */
export function Readout({
  label,
  value,
  unit,
  tone = 'default',
  size = 'md',
}: {
  label: string
  value: string
  unit?: string
  tone?: Tone
  size?: 'sm' | 'md' | 'lg'
}) {
  const valueSize = size === 'lg' ? 'text-[26px]' : size === 'sm' ? 'text-[15px]' : 'text-[19px]'
  return (
    <div className="border border-screen-600 bg-screen-900 px-3 py-2.5 shadow-inset">
      <div className="silk-on-screen mb-1.5 text-trace-green/40">{label}</div>
      <div className={`readout font-mono font-medium leading-none ${valueSize} ${TONE[tone]}`}>
        {value}
        {unit && <span className="ml-1 text-[11px] text-trace-green/45">{unit}</span>}
      </div>
    </div>
  )
}

/** Compact label/value pair printed directly on the chassis (no screen). */
export function ChassisStat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <div className="silk mb-1">{label}</div>
      <div className={`readout font-mono text-[15px] font-medium ${tone ?? 'text-ink-900'}`}>{value}</div>
    </div>
  )
}

export function PassFail({ pass }: { pass: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
        pass ? 'border-trace-green/40 bg-trace-green/10 text-trace-green' : 'border-trace-red/40 bg-trace-red/10 text-trace-red'
      }`}
    >
      {pass ? 'PASS' : 'FAIL'}
    </span>
  )
}

const QUALITY_TONE: Record<string, string> = {
  POOR: 'border-trace-red/40 bg-trace-red/10 text-trace-red',
  FAIR: 'border-trace-amber/40 bg-trace-amber/10 text-trace-amber',
  GOOD: 'border-trace-cyan/40 bg-trace-cyan/10 text-trace-cyan',
  EXCELLENT: 'border-trace-green/40 bg-trace-green/10 text-trace-green',
}

export function QualityTag({ quality }: { quality: string }) {
  return (
    <span className={`border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${QUALITY_TONE[quality] ?? QUALITY_TONE.GOOD}`}>
      {quality}
    </span>
  )
}
