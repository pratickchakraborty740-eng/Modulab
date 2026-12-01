import React from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '../components/brand/Logo'
import { ThemeToggle } from '../components/UI/ThemeToggle'

const COLS: { title: string; links: { to: string; label: string }[] }[] = [
  { title: 'Quick links', links: [
    { to: '/', label: 'Home' }, { to: '/how-it-works', label: 'How It Works' }, { to: '/modulation-lab', label: 'Modulation Lab' },
    { to: '/adaptive-modulation', label: 'Adaptive Modulation' }, { to: '/virtual-lab', label: 'Virtual Lab' }] },
  { title: 'Learning', links: [{ to: '/learn', label: 'Learn' }, { to: '/quiz', label: 'Quiz' }, { to: '/ber-analysis', label: 'BER Analysis' }] },
  { title: 'Project', links: [{ to: '/about', label: 'About' }, { to: '/about#technology', label: 'Technology Stack' }] },
]

export function Footer() {
  return (
    <footer className="no-print border-t border-chassis-300 bg-chassis-50">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-2.5"><LogoMark size={24} className="text-mark" /><span className="font-cond text-[16px] font-bold text-ink-900">ModuLab</span></div>
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-ink-500">
            An educational software simulation of digital modulation, noisy channels and adaptive modulation. It models the mathematics only: there is no radio hardware, transmitter or receiver.
          </p>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <div className="silk mb-2.5">{c.title}</div>
            <ul className="space-y-1.5">
              {c.links.map((l) => <li key={l.to}><Link to={l.to} className="text-[13px] text-ink-600 hover:text-ink-900 hover:underline">{l.label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-chassis-300">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center">
          <p className="font-mono text-[10px] text-ink-400">© {new Date().getFullYear()} ModuLab. All rights reserved.</p>
          <div className="flex items-center gap-2"><span className="silk">Theme</span><ThemeToggle /></div>
        </div>
      </div>
    </footer>
  )
}
