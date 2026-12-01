import React, { useMemo } from 'react'
import type { IQSymbol } from '../../simulations/modulator'

/**
 * Time-domain trace of the actual transmitted vs received in-phase samples.
 * Shows a short window of real simulation output rather than a decorative sine.
 */
export function SignalTrace({
  tx, rx, height = 130, windowSize = 48,
}: { tx: IQSymbol[]; rx: IQSymbol[]; height?: number; windowSize?: number }) {
  const { txPath, rxPath, extent } = useMemo(() => {
    const n = Math.min(windowSize, tx.length, rx.length)
    if (n === 0) return { txPath: '', rxPath: '', extent: 1 }

    const all = [...tx.slice(0, n), ...rx.slice(0, n)]
    const ext = Math.max(1, ...all.map((s) => Math.abs(s.i))) * 1.15
    const W = 100
    const toPath = (arr: IQSymbol[]) =>
      arr.slice(0, n).map((s, i) => {
        const x = (i / Math.max(1, n - 1)) * W
        const y = 50 - (s.i / ext) * 44
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
      }).join(' ')

    return { txPath: toPath(tx), rxPath: toPath(rx), extent: ext }
  }, [tx, rx, windowSize])

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        <line x1="0" y1="50" x2="100" y2="50" stroke="#3FD98B" strokeWidth="0.2" opacity="0.3" />
        {rxPath && <path d={rxPath} fill="none" stroke="#E0A03C" strokeWidth="0.55" opacity="0.85" vectorEffect="non-scaling-stroke" />}
        {txPath && <path d={txPath} fill="none" stroke="#3FD98B" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />}
      </svg>
    </div>
  )
}

export function BitCompare({
  txBits, rxBits, maxBits = 96,
}: { txBits: number[]; rxBits: number[]; maxBits?: number }) {
  const n = Math.min(maxBits, txBits.length)
  return (
    <div className="space-y-1.5 font-mono text-[12px] leading-snug">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="w-8 shrink-0 text-trace-green/50">TX</span>
        <span className="break-all text-trace-green/90">{txBits.slice(0, n).join('')}</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="w-8 shrink-0 text-trace-green/50">RX</span>
        <span className="break-all">
          {rxBits.slice(0, n).map((b, i) => (
            <span key={i} className={b !== txBits[i] ? 'bg-trace-red/30 text-trace-red' : 'text-trace-green/90'}>{b}</span>
          ))}
        </span>
      </div>
      {txBits.length > n && <div className="pt-1 text-[10px] text-trace-green/35">Window: first {n} of {txBits.length.toLocaleString()} bits</div>}
    </div>
  )
}
