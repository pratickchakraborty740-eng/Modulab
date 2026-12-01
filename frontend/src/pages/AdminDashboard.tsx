import React, { useCallback, useEffect, useState } from 'react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { ConfirmDialog } from '../components/UI/ConfirmDialog'
import { EmptyState, ErrorState, Loading } from '../components/UI/AsyncState'
import { Notice } from '../components/auth/FormBits'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../auth/AuthContext'
import { adminApi, dashboardApi, type Role, type User } from '../services/api'
import { ApiError } from '../services/http'

const ROLES: Role[] = ['student', 'instructor', 'admin']
const ROLE_LABEL: Record<Role, string> = { student: 'Student', instructor: 'Instructor', admin: 'Administrator' }
type Pending = { kind: 'role'; user: User; role: Role } | { kind: 'status'; user: User; active: boolean }

const ACTION_LABEL: Record<string, string> = {
  user_registered: 'Registered', role_changed: 'Role changed', user_deactivated: 'Deactivated', user_activated: 'Reactivated',
  password_changed: 'Password changed', password_reset: 'Password reset', admin_created_via_cli: 'Admin created (CLI)', role_changed_via_cli: 'Role changed (CLI)',
}

export function AdminDashboard() {
  const { user: me } = useAuth()
  const dash = useAsync(() => dashboardApi.admin(), [])
  const [search, setSearch] = useState(''); const [debounced, setDebounced] = useState('')
  const [roleFilter, setRoleFilter] = useState(''); const [page, setPage] = useState(1)
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)

  useEffect(() => { const t = setTimeout(() => { setDebounced(search.trim()); setPage(1) }, 300); return () => clearTimeout(t) }, [search])
  const users = useAsync(() => adminApi.users({ search: debounced, role: roleFilter, page, page_size: 8 }), [debounced, roleFilter, page])

  const refreshAll = useCallback(() => { dash.reload(); users.reload() }, [dash, users])

  async function confirm() {
    if (!pending) return
    setBusy(true); setActionError(null)
    try {
      if (pending.kind === 'role') { await adminApi.setRole(pending.user.id, pending.role); setFlash(`${pending.user.full_name} is now ${ROLE_LABEL[pending.role]}.`) }
      else { await adminApi.setActive(pending.user.id, pending.active); setFlash(`${pending.user.full_name} was ${pending.active ? 'reactivated' : 'deactivated'}.`) }
      setPending(null); refreshAll()
    } catch (e) { setActionError(e instanceof ApiError ? e.message : 'The action failed.'); setPending(null) }
    finally { setBusy(false) }
  }

  if (dash.loading && !dash.data) return <Loading label="Loading administration…" />
  if (dash.error && !dash.data) return <ErrorState message={dash.error} onRetry={dash.reload} />
  const d = dash.data!

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Admin Panel · System Authority"
        title="Administration"
        description="Accounts, roles and system usage. Every action is enforced and recorded by the server."
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Readout label="Total users" value={String(d.total_users)} size="lg" />
        <Readout label="Active / inactive" value={`${d.active_users} / ${d.inactive_users}`} tone="cyan" />
        <Readout label="Simulations run" value={String(d.usage.simulations_total)} />
        <Readout label="Quiz attempts" value={String(d.usage.quiz_attempts_total)} />
      </div>
      <div className="mb-4 grid grid-cols-3 gap-3">
        {ROLES.map((r) => <Readout key={r} label={`${ROLE_LABEL[r]}s`} value={String(d.users_by_role[r])} size="sm" />)}
      </div>

      {flash && <div className="mb-3"><Notice tone="success">{flash}</Notice></div>}
      {actionError && <div className="mb-3"><Notice tone="error">{actionError}</Notice></div>}

      <Panel className="mb-4">
        <PanelHeader label="Accounts" title="User management" />
        <PanelBody>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="flex-1"><label htmlFor="user-search" className="sr-only">Search users</label>
              <input id="user-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email"
                className="w-full border border-chassis-300 bg-chassis-50 px-3 py-2 font-mono text-[12px] text-ink-900 outline-none focus:border-mark" /></div>
            <div><label htmlFor="role-filter" className="sr-only">Filter by role</label>
              <select id="role-filter" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}
                className="w-full border border-chassis-300 bg-chassis-50 px-3 py-2 font-mono text-[12px] text-ink-900 sm:w-44">
                <option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
          </div>

          {users.error && <ErrorState message={users.error} onRetry={users.reload} />}
          {users.data && users.data.users.length === 0 && <EmptyState title="No users match your search" />}
          {users.data && users.data.users.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left"><caption className="sr-only">Registered users</caption>
                <thead><tr className="border-b border-chassis-300 bg-chassis-100">{['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => <th key={h} scope="col" className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{h}</th>)}</tr></thead>
                <tbody>{users.data.users.map((u) => {
                  const self = u.id === me?.id
                  return (
                    <tr key={u.id} className="border-b border-chassis-200">
                      <td className="px-3 py-2 text-[12px] font-medium text-ink-900">{u.full_name}{self && <span className="ml-1.5 font-mono text-[9px] uppercase text-mark">you</span>}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-ink-600">{u.email}</td>
                      <td className="px-3 py-2">
                        <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.full_name}</label>
                        <select id={`role-${u.id}`} value={u.role} disabled={self} title={self ? 'You cannot change your own role' : undefined}
                          onChange={(e) => setPending({ kind: 'role', user: u, role: e.target.value as Role })}
                          className="border border-chassis-300 bg-chassis-50 px-2 py-1 font-mono text-[11px] text-ink-900 disabled:opacity-60">
                          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
                      </td>
                      <td className="px-3 py-2"><span className={`border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${u.is_active ? 'border-trace-green/50 text-trace-green' : 'border-trace-red/50 text-trace-red'}`}>{u.is_active ? 'Active' : 'Disabled'}</span></td>
                      <td className="px-3 py-2 font-mono text-[10px] text-ink-400">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-3 py-2">
                        <button type="button" disabled={self} title={self ? 'You cannot deactivate your own account' : undefined} onClick={() => setPending({ kind: 'status', user: u, active: !u.is_active })}
                          className="border border-chassis-400 bg-chassis-50 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-700 hover:bg-chassis-100 disabled:cursor-not-allowed disabled:opacity-50">
                          {u.is_active ? 'Deactivate' : 'Reactivate'}</button>
                      </td>
                    </tr>)
                })}</tbody></table>
            </div>
          )}

          {users.data && (
            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-ink-500">
              <span>{users.data.total} user{users.data.total === 1 ? '' : 's'} · page {users.data.page} of {users.data.pages}</span>
              <span className="flex gap-1.5">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="border border-chassis-400 px-2.5 py-1 hover:bg-chassis-100 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= users.data.pages} onClick={() => setPage((p) => p + 1)} className="border border-chassis-400 px-2.5 py-1 hover:bg-chassis-100 disabled:opacity-40">Next</button>
              </span>
            </div>
          )}
        </PanelBody>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader label="Accounts" title="Recent registrations" dense />
          <PanelBody>{d.recent_registrations.length === 0 ? <EmptyState title="No users yet" /> : (
            <ul className="space-y-1.5">{d.recent_registrations.map((u) => <li key={u.id} className="flex items-center justify-between gap-2 text-[12px]"><span className="truncate text-ink-700">{u.full_name}</span><span className="shrink-0 font-mono text-[10px] text-ink-400">{new Date(u.created_at).toLocaleDateString()}</span></li>)}</ul>)}</PanelBody>
        </Panel>
        <Panel>
          <PanelHeader label="Security" title="Audit log" dense />
          <PanelBody>{d.audit.length === 0 ? <EmptyState title="No administrative events yet" /> : (
            <ul className="space-y-2">{d.audit.map((a) => (
              <li key={a.id} className="text-[12px] leading-snug">
                <span className="font-semibold text-ink-900">{ACTION_LABEL[a.action] ?? a.action}</span>
                <span className="text-ink-500"> · {a.target_email ?? '—'}{a.detail ? ` (${a.detail})` : ''}</span>
                <div className="font-mono text-[10px] text-ink-400">{new Date(a.created_at).toLocaleString()}{a.actor_email ? ` · by ${a.actor_email}` : ''}</div>
              </li>))}</ul>)}</PanelBody>
        </Panel>
      </div>

      <ConfirmDialog open={!!pending} busy={busy} danger={pending?.kind === 'status' ? !pending.active : pending?.kind === 'role' && pending.role === 'admin'}
        title={pending?.kind === 'role' ? 'Change role' : pending?.active ? 'Reactivate account' : 'Deactivate account'}
        confirmLabel={pending?.kind === 'role' ? 'Change role' : pending?.active ? 'Reactivate' : 'Deactivate'}
        onConfirm={confirm} onCancel={() => { setPending(null); users.reload() }}>
        {pending?.kind === 'role' && <>Change <b>{pending.user.full_name}</b> from {ROLE_LABEL[pending.user.role]} to <b>{ROLE_LABEL[pending.role]}</b>? The change takes effect immediately.{pending.role === 'admin' && ' Administrators can manage every account.'}</>}
        {pending?.kind === 'status' && (pending.active
          ? <>Reactivate <b>{pending.user.full_name}</b>? They will be able to sign in again.</>
          : <>Deactivate <b>{pending.user.full_name}</b>? They will be signed out everywhere immediately and cannot sign in until reactivated.</>)}
      </ConfirmDialog>
    </div>
  )
}
