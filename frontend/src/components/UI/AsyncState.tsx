import React from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div role="status" className="flex items-center gap-2 px-5 py-10 text-ink-500"><Loader2 size={15} className="animate-spin" aria-hidden="true" /><span className="font-mono text-[12px]">{label}</span></div>
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="m-5 flex items-start gap-2 border border-trace-red/40 bg-trace-red/5 px-4 py-3 text-[13px] text-trace-red">
      <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div><p>{message}</p>{onRetry && <button type="button" onClick={onRetry} className="mt-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] underline">Try again</button>}</div>
    </div>
  )
}
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="py-10 text-center"><div className="font-mono text-[12px] text-ink-500">{title}</div>{children && <div className="mx-auto mt-1 max-w-md font-mono text-[10px] leading-relaxed text-ink-400">{children}</div>}</div>
}
