import React from 'react'

/**
 * ModuLab mark: I/Q axes with a carrier wave crossing them and four
 * constellation points in the quadrants. Drawn as geometry, not an icon font,
 * so it scales cleanly and stays specific to this project.
 */
export function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} role="img" aria-label="ModuLab">
      {/* I/Q axes */}
      <line x1="16" y1="3" x2="16" y2="29" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <line x1="3" y1="16" x2="29" y2="16" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      {/* carrier wave through the origin */}
      <path
        d="M3 16 Q 7.5 6.5, 12 16 T 21 16 T 29 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* constellation points */}
      <circle cx="8.5" cy="8.5" r="1.9" fill="currentColor" />
      <circle cx="23.5" cy="8.5" r="1.9" fill="currentColor" />
      <circle cx="8.5" cy="23.5" r="1.9" fill="currentColor" />
      <circle cx="23.5" cy="23.5" r="1.9" fill="currentColor" />
    </svg>
  )
}

export function LogoLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={26} className="text-mark" />
      {!compact && (
        <div className="leading-none">
          <div className="font-cond text-[17px] font-700 font-bold tracking-tight text-ink-900">ModuLab</div>
          <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-ink-400">
            DigiComm Virtual Lab
          </div>
        </div>
      )}
    </div>
  )
}
