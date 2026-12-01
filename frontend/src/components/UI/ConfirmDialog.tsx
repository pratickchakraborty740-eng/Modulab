import React, { useEffect, useId, useRef } from 'react'

/** Accessible confirmation modal for sensitive actions: Escape cancels, focus starts on the safe option and stays inside. */
export function ConfirmDialog({ open, title, children, confirmLabel, danger = false, busy = false, onConfirm, onCancel }: {
  open: boolean; title: string; children: React.ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean
  onConfirm: () => void; onCancel: () => void
}) {
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === 'Tab') {   // keep focus inside the dialog
        const first = cancelRef.current, last = confirmRef.current
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); previous?.focus() }
  }, [open, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-md border border-chassis-300 bg-chassis-50 shadow-xl">
        <div className="border-b border-chassis-300 bg-chassis-100 px-5 py-3"><h2 id={titleId} className="font-cond text-[16px] font-semibold text-ink-900">{title}</h2></div>
        <div className="px-5 py-4 text-[13px] leading-relaxed text-ink-700">{children}</div>
        <div className="flex justify-end gap-2 border-t border-chassis-300 px-5 py-3">
          <button ref={cancelRef} type="button" onClick={onCancel} className="border border-chassis-400 bg-chassis-50 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Cancel</button>
          <button ref={confirmRef} type="button" onClick={onConfirm} disabled={busy}
            className={`border px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 disabled:opacity-60 ${danger ? 'border-trace-red bg-trace-red hover:opacity-90' : 'border-mark bg-mark hover:bg-mark-soft'}`}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
