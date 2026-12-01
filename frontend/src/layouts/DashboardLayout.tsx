import React from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import type { Role } from '../services/api'
import { GraduationCap, UserCheck, ShieldAlert, Sparkles, ArrowRight } from 'lucide-react'

const SIDEBAR: Record<Role, { to: string; label: string; end?: boolean }[]> = {
  student: [
    { to: '/dashboard/student', label: 'Student Panel Overview', end: true },
    { to: '/virtual-lab', label: 'Virtual Lab (10 Exps)' },
    { to: '/reports', label: 'Reports' },
    { to: '/modulation-lab', label: 'Modulation Lab' },
    { to: '/quiz', label: 'Sessional Quizzes' },
    { to: '/history', label: 'Simulation History' },
    { to: '/learn', label: 'Learn Materials' },
  ],
  instructor: [
    { to: '/dashboard/instructor', label: 'Instructor Cohort Overview', end: true },
    { to: '/dashboard/student', label: 'Student Panel View' },
    { to: '/virtual-lab', label: 'Curriculum Experiments' },
    { to: '/quiz', label: 'Sessional Assessments' },
    { to: '/reports', label: 'Lab Reports' },
    { to: '/modulation-lab', label: 'Modulation Lab' },
  ],
  admin: [
    { to: '/dashboard/admin', label: 'Admin Control Panel', end: true },
    { to: '/dashboard/instructor', label: 'Instructor Cohort Analytics' },
    { to: '/dashboard/student', label: 'Student Panel View' },
    { to: '/virtual-lab', label: 'Virtual Lab Stations' },
    { to: '/modulation-lab', label: 'Modulation Lab' },
    { to: '/reports', label: 'Simulation Reports' },
  ],
}

const TITLE: Record<string, string> = {
  student: 'Student Panel',
  instructor: 'Instructor Panel',
  admin: 'Administrator Panel',
}

/** Dashboard shell: panel switcher, role-specific sidebar, breadcrumbs and routed dashboard. */
export function DashboardLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const segment = pathname.split('/')[2] ?? ''
  const items = user ? SIDEBAR[user.role] : []

  return (
    <div className="grid gap-0 lg:grid-cols-[230px_1fr]">
      {/* Sidebar Navigation */}
      <aside aria-label="Dashboard navigation" className="border-b border-chassis-300 bg-chassis-50 lg:min-h-[calc(100vh-130px)] lg:border-b-0 lg:border-r">
        {/* Workspace Brand / Role Tag */}
        <div className="hidden px-4 pt-4 lg:block">
          <div className="silk mb-1 text-mark">{user ? TITLE[user.role] : 'Workspace'}</div>
          <div className="font-mono text-[10px] text-ink-500 uppercase tracking-wider">
            {user?.role === 'admin' ? 'Full System Authority' : user?.role === 'instructor' ? 'Academic Evaluator' : 'Enrolled Student'}
          </div>
        </div>

        {/* Panel Switcher Strip */}
        <div className="p-3 border-b border-chassis-300 bg-chassis-100/70 space-y-1">
          <div className="font-mono text-[9px] uppercase tracking-wider text-ink-400 px-1 mb-1 font-bold">
            Panels & Portals
          </div>
          <div className="flex flex-col gap-1 font-mono text-[11px]">
            <NavLink
              to="/dashboard/student"
              className={({ isActive }) =>
                `flex items-center justify-between px-2.5 py-1.5 rounded transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-ink-700 hover:bg-chassis-200'
                }`
              }
            >
              <span className="flex items-center gap-1.5">
                <UserCheck size={12} /> Student Panel
              </span>
              <span className="text-[9px] opacity-70">portal</span>
            </NavLink>

            <NavLink
              to="/dashboard/instructor"
              className={({ isActive }) =>
                `flex items-center justify-between px-2.5 py-1.5 rounded transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-ink-700 hover:bg-chassis-200'
                }`
              }
            >
              <span className="flex items-center gap-1.5">
                <GraduationCap size={12} /> Instructor Panel
              </span>
              <span className="text-[9px] opacity-70">cohort</span>
            </NavLink>

            <NavLink
              to="/dashboard/admin"
              className={({ isActive }) =>
                `flex items-center justify-between px-2.5 py-1.5 rounded transition-colors ${
                  isActive
                    ? 'bg-purple-600 text-white font-bold shadow-xs'
                    : 'text-ink-700 hover:bg-chassis-200'
                }`
              }
            >
              <span className="flex items-center gap-1.5">
                <ShieldAlert size={12} /> Admin Panel
              </span>
              <span className="text-[9px] opacity-70">system</span>
            </NavLink>
          </div>
        </div>

        {/* Role-Specific Navigation Links */}
        <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:p-3">
          <div className="hidden lg:block font-mono text-[9px] uppercase tracking-wider text-ink-400 px-1 mb-1 font-bold">
            Workspace Navigation
          </div>
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              className={({ isActive }) =>
                `shrink-0 whitespace-nowrap border-l-2 px-3 py-2 font-cond text-[13px] ${
                  isActive
                    ? 'border-mark bg-chassis-200 font-semibold text-ink-900'
                    : 'border-transparent text-ink-500 hover:bg-chassis-100 hover:text-ink-900'
                }`
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0">
        {/* Breadcrumb Bar with Live Panel Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-chassis-300 bg-chassis-50/70 px-5 py-2 font-mono text-[11px] text-ink-500 lg:px-7">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link to="/" className="hover:text-ink-900 hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li>
              <Link to="/dashboard" className="hover:text-ink-900 hover:underline">
                Dashboard
              </Link>
            </li>
            {segment && (
              <>
                <li aria-hidden="true">›</li>
                <li aria-current="page" className="font-bold text-ink-900">
                  {TITLE[segment] ?? segment}
                </li>
              </>
            )}
          </ol>

          {/* Quick Info Badge */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-mark/10 px-2 py-0.5 font-bold text-mark text-[10px]">
              <Sparkles size={11} /> RUET ETE 3112 Digital Lab Suite
            </span>
          </div>
        </div>

        <Outlet />
      </div>
    </div>
  )
}
