import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LayoutDashboard, LogOut, Lock, Menu, Settings, User as UserIcon, X } from 'lucide-react'
import { LogoMark } from '../components/brand/Logo'
import { ThemeToggle } from '../components/UI/ThemeToggle'
import { dashboardPathFor, useAuth } from '../auth/AuthContext'
import { MAIN_NAV, MORE_NAV, type NavLinkItem } from '../navigation'

const ROLE_LABEL = { student: 'Student', instructor: 'Instructor', admin: 'Administrator' } as const

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative px-3 py-2 font-cond text-[14px] transition-colors ${isActive ? 'font-semibold text-ink-900' : 'font-medium text-ink-500 hover:text-ink-900'}`

function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement>) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open, close, ref])
}

function Underline() { return <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-[2px] bg-mark" /> }

function MoreMenu({ items, signedIn }: { items: NavLinkItem[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])
  useDismiss(open, () => setOpen(false), ref)
  const anyActive = items.some((i) => location.pathname.startsWith(i.to))
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1 px-3 py-2 font-cond text-[14px] ${anyActive ? 'font-semibold text-ink-900' : 'font-medium text-ink-500 hover:text-ink-900'}`}>
        More <ChevronDown size={13} aria-hidden="true" className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div role="menu" aria-label="More modules" className="absolute left-0 top-full z-40 mt-1 w-56 border border-chassis-300 bg-chassis-50 py-1 shadow-lg">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} role="menuitem"
              className={({ isActive }) => `flex items-center justify-between px-3 py-2 text-[13px] ${isActive ? 'bg-chassis-200 font-semibold text-ink-900' : 'text-ink-600 hover:bg-chassis-100 hover:text-ink-900'}`}>
              {i.label}{i.auth && !signedIn && <Lock size={11} aria-label="Sign in required" className="text-ink-300" />}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

function AccountMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])
  useDismiss(open, () => setOpen(false), ref)
  if (!user) return null
  const initials = user.full_name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
  const item = 'flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-ink-600 hover:bg-chassis-100 hover:text-ink-900'
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${user.full_name}`} onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 border border-chassis-300 bg-chassis-50 py-1 pl-1 pr-2 hover:bg-chassis-100">
        <span className="flex h-6 w-6 items-center justify-center bg-ink-900 font-mono text-[10px] font-semibold text-chassis-50">{initials}</span>
        <span className="hidden text-left leading-none sm:block">
          <span className="block max-w-[110px] truncate font-cond text-[12px] font-semibold text-ink-900">{user.full_name}</span>
          <span className="block font-mono text-[9px] uppercase tracking-[0.1em] text-mark">{ROLE_LABEL[user.role]}</span>
        </span>
        <ChevronDown size={12} aria-hidden="true" className="text-ink-400" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-1 w-60 border border-chassis-300 bg-chassis-50 py-1 shadow-lg">
          <div className="border-b border-chassis-300 px-3 py-2">
            <div className="truncate font-cond text-[13px] font-semibold text-ink-900">{user.full_name}</div>
            <div className="truncate font-mono text-[10px] text-ink-400">{user.email}</div>
            <div className="mt-1 inline-block border border-mark/40 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-mark">{ROLE_LABEL[user.role]}</div>
          </div>
          <Link role="menuitem" to={dashboardPathFor(user.role)} className={item}><LayoutDashboard size={13} aria-hidden="true" /> Dashboard</Link>
          <Link role="menuitem" to="/profile" className={item}><UserIcon size={13} aria-hidden="true" /> Profile</Link>
          <Link role="menuitem" to="/settings" className={item}><Settings size={13} aria-hidden="true" /> Settings</Link>
          <button role="menuitem" type="button" className={`${item} border-t border-chassis-300`}
            onClick={async () => { setOpen(false); await logout(); navigate('/', { replace: true }) }}>
            <LogOut size={13} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function Navbar() {
  const { user, status } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const signedIn = !!user
  useEffect(() => setMobileOpen(false), [location.pathname]) // close after navigating
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  return (
    <header className="no-print sticky top-0 z-30 border-b border-chassis-300 bg-chassis-50">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-2">
        <div className="flex items-center gap-1">
          <button type="button" className="mr-1 p-1.5 text-ink-500 lg:hidden" aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen} aria-controls="mobile-nav" onClick={() => setMobileOpen((o) => !o)}>
            {mobileOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
          <Link to="/" className="flex items-center gap-2.5 pr-3" aria-label="ModuLab home">
            <LogoMark size={26} className="text-mark" />
            <span className="leading-none">
              <span className="block font-cond text-[17px] font-bold tracking-tight text-ink-900">ModuLab</span>
              <span className="mt-0.5 hidden font-mono text-[9px] uppercase tracking-[0.16em] text-ink-400 sm:block">Digital Communication Laboratory</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden items-center lg:flex">
            {MAIN_NAV.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={linkClass}>
                {({ isActive }) => (<>
                  <span className="inline-flex items-center gap-1">{i.label}{i.auth && !signedIn && status !== 'loading' && <Lock size={10} aria-label="Sign in required" className="text-ink-300" />}</span>
                  {isActive && <Underline />}
                </>)}
              </NavLink>
            ))}
            <MoreMenu items={MORE_NAV} signedIn={signedIn} />
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {status === 'loading' ? <span className="h-8 w-20 animate-pulse bg-chassis-200" aria-hidden="true" />
            : signedIn ? <AccountMenu />
            : (<>
                <Link to="/login" className="px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:text-ink-900">Log in</Link>
                <Link to="/register" className="border border-mark bg-mark px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft">Register</Link>
              </>)}
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[75vh] overflow-y-auto border-t border-chassis-300 bg-chassis-50 py-2 lg:hidden">
          {[...MAIN_NAV, ...MORE_NAV].map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end}
              className={({ isActive }) => `flex items-center justify-between border-l-2 px-4 py-2.5 text-[14px] ${isActive ? 'border-mark bg-chassis-200 font-semibold text-ink-900' : 'border-transparent text-ink-600 hover:bg-chassis-100'}`}>
              {i.label}{i.auth && !signedIn && <Lock size={11} aria-label="Sign in required" className="text-ink-300" />}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
