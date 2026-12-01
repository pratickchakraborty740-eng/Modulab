import React, { useState } from 'react'
import type { ExperimentBlockDiagram } from '../../experiments/experiments'
import { ZoomIn, Maximize2 } from 'lucide-react'

interface BlockDiagramViewProps {
  blockDiagrams?: ExperimentBlockDiagram[]
  experimentNumber?: number
  compact?: boolean
}

export function BlockDiagramView({ blockDiagrams, experimentNumber = 1, compact = false }: BlockDiagramViewProps) {
  const [activeModalSrc, setActiveModalSrc] = useState<{ src: string; title: string } | null>(null)

  if (!blockDiagrams || blockDiagrams.length === 0) {
    return null
  }

  return (
    <div className="space-y-4 my-3">
      <div className="flex items-center justify-between border-b border-chassis-300 pb-1">
        <span className="font-serif text-[13px] font-bold tracking-wide text-ink-900">
          Experimental Block Diagrams (Theory)
        </span>
        <span className="font-mono text-[9px] uppercase tracking-wider text-ink-400">
          Figure Schematics
        </span>
      </div>

      <div className={`grid gap-4 ${blockDiagrams.length > 1 && !compact ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
        {blockDiagrams.map((bd, idx) => (
          <div
            key={idx}
            className="group relative flex flex-col rounded border border-chassis-300 bg-white p-3 shadow-sm transition hover:border-chassis-500"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-serif text-[12px] font-bold text-ink-900">
                {bd.title}
              </span>
              <button
                type="button"
                onClick={() => setActiveModalSrc({ src: bd.imageSrc, title: bd.title })}
                className="hidden rounded p-1 text-ink-400 hover:bg-chassis-100 hover:text-ink-900 group-hover:block"
                title="Expand block diagram"
              >
                <Maximize2 size={13} />
              </button>
            </div>

            <div
              className="relative flex min-h-[140px] cursor-pointer items-center justify-center overflow-hidden rounded border border-chassis-200 bg-chassis-50 p-2"
              onClick={() => setActiveModalSrc({ src: bd.imageSrc, title: bd.title })}
            >
              <img
                src={bd.imageSrc}
                alt={bd.title}
                className="max-h-[220px] w-auto max-w-full object-contain transition group-hover:scale-[1.02]"
                loading="lazy"
              />
              <div className="absolute right-2 bottom-2 rounded bg-ink-900/70 p-1 text-chassis-50 opacity-0 transition group-hover:opacity-100">
                <ZoomIn size={12} />
              </div>
            </div>

            {bd.caption && (
              <p className="mt-2 font-serif text-[11px] leading-relaxed italic text-ink-600">
                {bd.caption}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Expanded Modal */}
      {activeModalSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveModalSrc(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl rounded-lg bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b pb-2">
              <h3 className="font-serif text-[14px] font-bold text-black">{activeModalSrc.title}</h3>
              <button
                onClick={() => setActiveModalSrc(null)}
                className="rounded bg-gray-200 px-2 py-0.5 font-mono text-[12px] font-bold text-black hover:bg-gray-300"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex max-h-[75vh] items-center justify-center overflow-auto p-2">
              <img
                src={activeModalSrc.src}
                alt={activeModalSrc.title}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
