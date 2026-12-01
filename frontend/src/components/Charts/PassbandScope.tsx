import React, { useMemo } from 'react'
import { magnitudeSpectrum, type PassbandResult } from '../../simulation/passband'

const GREEN = '#3FD98B', AMBER = '#E0A03C', CYAN = '#45C8D4', GRID = '#3FD98B'

/** Composite carrier waveform (transmitted vs received) with symbol boundaries marked. */
export function PassbandScope({ tx, rx, height = 170 }: { tx: PassbandResult; rx: PassbandResult; height?: number }) {
  const { txPath, rxPath, boundaries } = useMemo(() => {
    const peak = Math.max(1e-9, ...tx.composite.map(Math.abs), ...rx.composite.map(Math.abs)) * 1.1
    const n = tx.composite.length
    const path = (arr: number[]) => arr.map((v, k) => `${k === 0 ? 'M' : 'L'}${((k / Math.max(1, n - 1)) * 100).toFixed(2)},${(50 - (v / peak) * 46).toFixed(2)}`).join(' ')
    const b = Array.from({ length: tx.windowSymbols + 1 }, (_, s) => (s * tx.samplesPerSymbol) / Math.max(1, n - 1) * 100)
    return { txPath: path(tx.composite), rxPath: path(rx.composite), boundaries: b }
  }, [tx, rx])

  return (
    <div className="relative w-full" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img"
        aria-label="Composite passband waveform, transmitted and received">
        {boundaries.map((x, i) => <line key={i} x1={x} x2={x} y1="0" y2="100" stroke={GRID} strokeWidth="0.15" strokeDasharray="1 1.5" opacity="0.35" vectorEffect="non-scaling-stroke" />)}
        <line x1="0" y1="50" x2="100" y2="50" stroke={GRID} strokeWidth="0.2" opacity="0.35" />
        <path d={rxPath} fill="none" stroke={AMBER} strokeWidth="0.6" opacity="0.85" vectorEffect="non-scaling-stroke" />
        <path d={txPath} fill="none" stroke={GREEN} strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="pointer-events-none absolute bottom-1 right-2 font-mono text-[9px] uppercase tracking-[0.12em] text-trace-green/45">
        {(tx.time[tx.time.length - 1] ?? 0).toFixed(2)} ms · {tx.windowSymbols} symbols
      </div>
    </div>
  )
}

/** Magnitude spectrum of the transmitted composite, with each configured carrier marked. */
export function SpectrumScope({ tx, symbolRateKBd, height = 170 }: { tx: PassbandResult; symbolRateKBd: number; height?: number }) {
  const maxFc = Math.max(...tx.carriers.map((c) => c.frequencyKHz))
  const fmax = Math.min(tx.sampleRateKHz / 2, maxFc * 1.25 + 4 * symbolRateKBd)
  const sp = useMemo(() => magnitudeSpectrum(tx.composite, tx.sampleRateKHz, fmax), [tx, fmax])
  const path = sp.freqKHz.map((f, k) => `${k === 0 ? 'M' : 'L'}${((f / fmax) * 100).toFixed(2)},${(4 + (-sp.db[k] / 60) * 90).toFixed(2)}`).join(' ')

  return (
    <div className="relative w-full" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Transmitted spectrum with carrier markers">
        {[0, 20, 40].map((db) => <line key={db} x1="0" x2="100" y1={4 + (db / 60) * 90} y2={4 + (db / 60) * 90} stroke={GRID} strokeWidth="0.15" opacity="0.3" vectorEffect="non-scaling-stroke" />)}
        {tx.carriers.map((c) => (
          <line key={c.id} x1={(c.frequencyKHz / fmax) * 100} x2={(c.frequencyKHz / fmax) * 100} y1="0" y2="100" stroke={CYAN} strokeWidth="0.4" strokeDasharray="2 2" opacity="0.7" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={path} fill="none" stroke={GREEN} strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
      </svg>
      {tx.carriers.map((c) => (
        <span key={c.id} className="pointer-events-none absolute top-1 -translate-x-1/2 font-mono text-[9px] text-trace-cyan"
          style={{ left: `${(c.frequencyKHz / fmax) * 100}%` }}>{c.frequencyKHz} kHz</span>
      ))}
      <div className="pointer-events-none absolute bottom-1 left-2 font-mono text-[9px] uppercase tracking-[0.12em] text-trace-green/45">0 → {fmax.toFixed(0)} kHz · 0 to −60 dB</div>
    </div>
  )
}
