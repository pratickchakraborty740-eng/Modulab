import React from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const TABS = [
  { to: '/modulation-lab', label: 'Overview', end: true }, { to: '/modulation-lab/bpsk', label: 'BPSK' }, { to: '/modulation-lab/qpsk', label: 'QPSK' },
  { to: '/modulation-lab/16-qam', label: '16-QAM' }, { to: '/modulation-lab/64-qam', label: '64-QAM' },
]

/** Parent layout for /modulation-lab and its per-scheme child routes. */
export function ModulationLabLayout() {
  return (
    <>
      <nav aria-label="Modulation experiments" className="flex gap-px overflow-x-auto border-b border-chassis-300 bg-chassis-300 px-5 lg:px-7">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => `shrink-0 px-4 py-2 font-mono text-[11px] font-medium ${isActive ? 'bg-ink-900 text-chassis-50' : 'bg-chassis-50 text-ink-500 hover:bg-chassis-100 hover:text-ink-900'}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
