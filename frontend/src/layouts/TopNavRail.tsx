import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Home, PanelLeftOpen, ChevronRight } from 'lucide-react'

export interface TopNavRailProps {
  onToggleSlideBar: () => void
}

const ROUTE_LABELS: Record<string, string> = {
  '': 'Home',
  'how-it-works': 'How It Works',
  'virtual-lab': 'Virtual Laboratory',
  'modulation-lab': 'Modulation Lab',
  'adaptive-modulation': 'Adaptive Modulation',
  'channel-simulator': 'Channel Simulator',
  'constellation-lab': 'Constellation Lab',
  'ber-analysis': 'BER Analysis',
  'ai-ml-lab': 'AI / ML Lab',
  'dataset-generator': 'Dataset Generator',
  quiz: 'Academic Quiz',
  reports: 'Reports',
  history: 'Simulation History',
  dashboard: 'Dashboard',
  student: 'Student Panel',
  instructor: 'Instructor Panel',
  admin: 'Admin Panel',
  learn: 'Learn',
  about: 'About',
  settings: 'Settings',
  profile: 'User Profile',
  login: 'Sign In',
  register: 'Register',
}

export function TopNavRail({ onToggleSlideBar }: TopNavRailProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const pathname = location.pathname

  // Parse path segments for breadcrumbs
  const segments = pathname.split('/').filter(Boolean)
  const isHome = pathname === '/'

  return (
    <div className="no-print border-b border-chassis-300 bg-chassis-50/90 backdrop-blur-sm dark:border-chassis-700 dark:bg-chassis-900/90">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-1.5">
        {/* Navigation Action Buttons: Slidebar, Back, Home */}
        <div className="flex items-center gap-1.5">
          {/* Slidebar Drawer Toggle */}
          <button
            type="button"
            onClick={onToggleSlideBar}
            aria-label="Open Navigation Slidebar"
            className="flex items-center gap-1.5 border border-chassis-300 bg-chassis-100 px-2.5 py-1 font-cond text-[12px] font-semibold text-ink-800 transition-colors hover:bg-chassis-200 dark:border-chassis-600 dark:bg-chassis-800 dark:text-ink-200 dark:hover:bg-chassis-700"
          >
            <PanelLeftOpen size={13} className="text-mark" />
            <span className="hidden sm:inline">Slidebar</span>
          </button>

          {/* Return to Previous Page (only rendered on secondary pages, never on Home page) */}
          {!isHome && (
            <button
              type="button"
              onClick={() => {
                if (pathname === '/reports') {
                  const params = new URLSearchParams(window.location.search)
                  const exp = params.get('experiment')
                  if (exp) {
                    navigate(`/virtual-lab/${exp}`)
                    return
                  }
                  navigate('/virtual-lab')
                  return
                }
                navigate(-1)
              }}
              aria-label="Return to previous page"
              className="flex items-center gap-1 border border-chassis-300 bg-chassis-100 px-2.5 py-1 font-cond text-[12px] font-semibold text-ink-800 transition-colors hover:bg-chassis-200 dark:border-chassis-600 dark:bg-chassis-800 dark:text-ink-200 dark:hover:bg-chassis-700"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          )}

          {/* Return to Home Page */}
          <Link
            to="/"
            aria-label="Return to home page"
            className={`flex items-center gap-1 border border-chassis-300 px-2.5 py-1 font-cond text-[12px] font-semibold transition-colors dark:border-chassis-600 ${
              isHome
                ? 'bg-ink-900 text-chassis-50 dark:bg-chassis-100 dark:text-ink-900'
                : 'bg-chassis-100 text-ink-800 hover:bg-chassis-200 dark:bg-chassis-800 dark:text-ink-200 dark:hover:bg-chassis-700'
            }`}
          >
            <Home size={13} />
            <span>Home</span>
          </Link>
        </div>

        {/* Live Breadcrumb Path */}
        <div className="flex items-center gap-1 overflow-hidden font-mono text-[11px] text-ink-500 dark:text-ink-400">
          <Link to="/" className="hover:text-ink-900 dark:hover:text-ink-100">
            Home
          </Link>
          {segments.map((seg, idx) => {
            const isLast = idx === segments.length - 1
            const path = `/${segments.slice(0, idx + 1).join('/')}`
            const label = ROUTE_LABELS[seg] ?? (seg.startsWith('exp') ? `Exp ${seg.replace('exp', '')}` : seg)

            return (
              <React.Fragment key={path}>
                <ChevronRight size={11} className="text-ink-300 dark:text-ink-600" />
                {isLast ? (
                  <span className="truncate font-semibold text-ink-900 dark:text-ink-100">
                    {label}
                  </span>
                ) : (
                  <Link to={path} className="truncate hover:text-ink-900 dark:hover:text-ink-100">
                    {label}
                  </Link>
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}
