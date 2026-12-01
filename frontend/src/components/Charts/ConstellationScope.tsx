import React, { useMemo, useRef, useEffect } from 'react'
import type { ModulationScheme } from '../../types'
import { idealConstellation, type IQSymbol } from '../../simulations/modulator'

/**
 * Constellation display driven by ACTUAL simulated symbols.
 *
 * Received points are drawn to a canvas because a 64-QAM run can contain
 * thousands of symbols — rendering those as individual SVG nodes would be slow.
 * Ideal points and axes stay as crisp SVG overlaid on top.
 */
export function ConstellationScope({
  scheme,
  received,
  errorFlags,
  height = 340,
  maxPoints = 3000,
  showErrors = true,
}: {
  scheme: ModulationScheme
  received?: IQSymbol[]
  errorFlags?: boolean[]
  height?: number
  maxPoints?: number
  showErrors?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ideal = useMemo(() => idealConstellation(scheme), [scheme])

  // Scale so the outermost ideal point sits comfortably inside the frame.
  const extent = useMemo(() => {
    const maxIdeal = Math.max(...ideal.map((p) => Math.max(Math.abs(p.i), Math.abs(p.q))), 1)
    return maxIdeal * 1.75
  }, [ideal])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const size = canvas.clientWidth
    canvas.width = size * dpr
    canvas.height = height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, height)

    if (!received || received.length === 0) return

    const cx = size / 2
    const cy = height / 2
    const scale = Math.min(size, height) / (2 * extent)

    // Subsample uniformly for very large runs so the display stays responsive.
    const stride = Math.max(1, Math.ceil(received.length / maxPoints))

    for (let idx = 0; idx < received.length; idx += stride) {
      const p = received[idx]
      const x = cx + p.i * scale
      const y = cy - p.q * scale
      const isError = showErrors && errorFlags?.[idx]
      ctx.fillStyle = isError ? 'rgba(222, 94, 76, 0.85)' : 'rgba(69, 200, 212, 0.42)'
      ctx.beginPath()
      ctx.arc(x, y, isError ? 2.1 : 1.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [received, errorFlags, extent, height, maxPoints, showErrors])

  const toPct = (v: number) => ((v / extent + 1) / 2) * 100

  return (
    <div className="relative w-full" style={{ height }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ height }} />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line x1="0" y1="50" x2="100" y2="50" stroke="#3FD98B" strokeWidth="0.15" opacity="0.35" />
        <line x1="50" y1="0" x2="50" y2="100" stroke="#3FD98B" strokeWidth="0.15" opacity="0.35" />
      </svg>
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        {ideal.map((p, i) => (
          <g key={i}>
            <circle cx={`${toPct(p.i)}%`} cy={`${100 - toPct(p.q)}%`} r="4.5" fill="none" stroke="#E0A03C" strokeWidth="1.1" opacity="0.9" />
            <circle cx={`${toPct(p.i)}%`} cy={`${100 - toPct(p.q)}%`} r="1" fill="#E0A03C" />
          </g>
        ))}
      </svg>
      <div className="pointer-events-none absolute bottom-2 left-3 font-mono text-[9px] uppercase tracking-[0.14em] text-trace-green/45">I →</div>
      <div className="pointer-events-none absolute left-3 top-2 font-mono text-[9px] uppercase tracking-[0.14em] text-trace-green/45">Q ↑</div>
    </div>
  )
}

export function ConstellationLegend({ symbolCount, errorCount }: { symbolCount: number; errorCount?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-ink-500">
      <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full border border-trace-amber" /> Ideal points</span>
      <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-trace-cyan/60" /> Received symbols</span>
      {errorCount !== undefined && (
        <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-trace-red/80" /> Symbol errors ({errorCount})</span>
      )}
      <span className="ml-auto">{symbolCount.toLocaleString()} symbols</span>
    </div>
  )
}
