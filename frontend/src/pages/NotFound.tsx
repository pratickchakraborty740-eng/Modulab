import React from 'react'
import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'

export function NotFound({ title = 'Page not found', message = 'The address you followed does not match any page in ModuLab.' }: { title?: string; message?: string }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <SearchX size={28} className="mb-3 text-ink-400" aria-hidden="true" />
      <div className="silk mb-1 text-mark">Error 404</div>
      <h1 className="font-cond text-[24px] font-bold text-ink-900">{title}</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-500">{message}</p>
      <div className="mt-5 flex gap-2">
        <Link to="/" className="border border-chassis-400 bg-chassis-50 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Home</Link>
        <Link to="/modulation-lab" className="border border-mark bg-mark px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft">Modulation Lab</Link>
      </div>
    </div>
  )
}
