import React, { useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  X,
  BookOpen,
  Sliders,
  FileText,
  HelpCircle,
  Home,
  Waves,
  Layers,
  Activity,
  Cpu,
  Database,
  History,
  Info,
  ChevronRight,
  GraduationCap,
  FlaskConical,
  UserCheck,
  ShieldAlert,
} from 'lucide-react'
import { EXPERIMENTS } from '../experiments/experiments'
import { LogoMark } from '../components/brand/Logo'
import { ThemeToggle } from '../components/UI/ThemeToggle'

export interface SlideBarProps {
  open: boolean
  onClose: () => void
}

export function SlideBar({ open, onClose }: SlideBarProps) {
  const location = useLocation()

  // Close on route change
  useEffect(() => {
    onClose()
  }, [location.pathname])

  // Close on Escape key
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Drawer */}
      <aside
        aria-label="Navigation Slidebar"
        className="relative flex h-full w-80 max-w-[85vw] flex-col border-r border-chassis-300 bg-chassis-50 shadow-2xl transition-transform dark:border-chassis-700 dark:bg-chassis-900"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-chassis-300 px-4 py-3 dark:border-chassis-700">
          <div className="flex items-center gap-2.5">
            <LogoMark size={22} className="text-mark" />
            <span className="font-cond text-[16px] font-bold text-ink-900 dark:text-ink-100">
              ModuLab Slidebar
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Slidebar"
              className="rounded p-1 text-ink-500 hover:bg-chassis-200 hover:text-ink-900 dark:hover:bg-chassis-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          {/* Quick Hub Links */}
          <div className="space-y-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 font-cond text-[14px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-chassis-200 text-ink-900 dark:bg-chassis-800'
                    : 'text-ink-600 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                }`
              }
            >
              <Home size={15} className="text-mark" /> Home Page
            </NavLink>
            <NavLink
              to="/how-it-works"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 font-cond text-[14px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-chassis-200 text-ink-900 dark:bg-chassis-800'
                    : 'text-ink-600 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                }`
              }
            >
              <BookOpen size={15} /> How It Works
            </NavLink>
          </div>

          {/* Section A: Academic Virtual Laboratory */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase tracking-wider text-mark">
              <GraduationCap size={13} />
              <span>Academic Virtual Lab (RUET ETE 3112)</span>
            </div>
            <div className="space-y-0.5">
              <NavLink
                to="/virtual-lab"
                end
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-1.5 font-cond text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-mark/10 text-mark font-bold'
                      : 'text-ink-700 hover:bg-chassis-100 dark:text-ink-300'
                  }`
                }
              >
                <span>Virtual Lab Hub</span>
                <span className="font-mono text-[10px] text-ink-400">10 Exps</span>
              </NavLink>

              {/* 10 Individual Experiments */}
              <div className="ml-2 border-l border-chassis-300 pl-2 space-y-0.5 dark:border-chassis-700">
                {EXPERIMENTS.map((exp) => (
                  <NavLink
                    key={exp.id}
                    to={`/virtual-lab/${exp.id}`}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-2.5 py-1 text-[12px] transition-colors ${
                        isActive
                          ? 'bg-chassis-200 font-bold text-ink-900 dark:bg-chassis-800'
                          : 'text-ink-600 hover:text-ink-900 dark:text-ink-400'
                      }`
                    }
                  >
                    <span className="font-mono text-[10px] text-mark font-semibold">
                      {String(exp.number).padStart(2, '0')}.
                    </span>
                    <span className="truncate">{exp.title}</span>
                  </NavLink>
                ))}
              </div>

              <NavLink
                to="/quiz"
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-1.5 font-cond text-[13px] font-medium transition-colors ${
                    isActive ? 'bg-chassis-200 font-bold text-ink-900' : 'text-ink-700 hover:bg-chassis-100'
                  }`
                }
              >
                <HelpCircle size={14} className="text-trace-amber" /> Academic Quiz (100 Questions)
              </NavLink>
            </div>
          </div>

          {/* Section: Academic Portals & Management Panels */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase tracking-wider text-mark">
              <GraduationCap size={13} />
              <span>Panels & Management Portals</span>
            </div>
            <div className="space-y-0.5">
              <NavLink
                to="/dashboard/student"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-chassis-200 font-bold text-ink-900 dark:bg-chassis-800'
                      : 'text-ink-700 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                  }`
                }
              >
                <UserCheck size={14} className="text-blue-500" />
                <span>Student Panel</span>
              </NavLink>

              <NavLink
                to="/dashboard/instructor"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-chassis-200 font-bold text-ink-900 dark:bg-chassis-800'
                      : 'text-ink-700 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                  }`
                }
              >
                <GraduationCap size={14} className="text-emerald-500" />
                <span>Instructor Panel</span>
              </NavLink>

              <NavLink
                to="/dashboard/admin"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-chassis-200 font-bold text-ink-900 dark:bg-chassis-800'
                      : 'text-ink-700 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                  }`
                }
              >
                <ShieldAlert size={14} className="text-purple-500" />
                <span>Admin Panel</span>
              </NavLink>
            </div>
          </div>

          {/* Section B: Industry-Oriented Engineering Simulator */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-500">
              <FlaskConical size={13} />
              <span>Industry Communication Simulator</span>
            </div>
            <div className="space-y-0.5">
              {[
                { to: '/modulation-lab', label: 'Modulation Lab (Passband)', Icon: Sliders },
                { to: '/channel-simulator', label: 'Channel Simulator (4 Channels)', Icon: Waves },
                { to: '/adaptive-modulation', label: 'Adaptive Modulation Engine', Icon: Activity },
                { to: '/constellation-lab', label: 'Constellation & Phase Space', Icon: Layers },
                { to: '/ber-analysis', label: 'BER Waterfall Analysis', Icon: Activity },
                { to: '/ai-ml-lab', label: 'AI / ML Classification Lab', Icon: Cpu },
                { to: '/dataset-generator', label: 'Synthetic Dataset Generator', Icon: Database },
              ].map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-chassis-200 font-bold text-ink-900 dark:bg-chassis-800'
                        : 'text-ink-700 hover:bg-chassis-100 hover:text-ink-900 dark:text-ink-300'
                    }`
                  }
                >
                  <Icon size={14} className="text-ink-400" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>

          {/* Section C: Resources */}
          <div>
            <div className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-400">
              Resources & Persistence
            </div>
            <div className="space-y-0.5">
              <NavLink
                to="/learn"
                className="flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] text-ink-600 hover:bg-chassis-100"
              >
                <BookOpen size={14} /> Learn Documentation
              </NavLink>
              <NavLink
                to="/history"
                className="flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] text-ink-600 hover:bg-chassis-100"
              >
                <History size={14} /> Simulation History
              </NavLink>
              <NavLink
                to="/about"
                className="flex items-center gap-2.5 px-3 py-1.5 font-cond text-[13px] text-ink-600 hover:bg-chassis-100"
              >
                <Info size={14} /> About ModuLab
              </NavLink>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-chassis-300 p-3 text-center font-mono text-[10px] text-ink-400 dark:border-chassis-700">
          ModuLab · RUET ETE Dept
        </div>
      </aside>
    </div>
  )
}
