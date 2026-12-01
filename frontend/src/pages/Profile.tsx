import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader } from '../components/UI/Panel'
import { Notice, PasswordChecklist, PasswordField, SubmitButton, TextField } from '../components/auth/FormBits'
import { useAuth } from '../auth/AuthContext'
import { authApi } from '../services/api'
import { ApiError } from '../services/http'
import { nameError, passwordProblems, passwordRules, passwordStrength } from '../auth/validation'

const ROLE_LABEL = { student: 'Student', instructor: 'Instructor', admin: 'Administrator' } as const

export function Profile() {
  const { user, reloadUser, logout } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.full_name ?? '')
  const [nameErr, setNameErr] = useState<string | null>(null)
  const [nameMsg, setNameMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [savingName, setSavingName] = useState(false)

  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [conf, setConf] = useState('')
  const [pwErrors, setPwErrors] = useState<Record<string, string | undefined>>({})
  const [pwError, setPwError] = useState<string | null>(null)
  const [savingPw, setSavingPw] = useState(false)
  if (!user) return null

  async function saveName(e: React.FormEvent) {
    e.preventDefault()
    const err = nameError(name); setNameErr(err); setNameMsg(null)
    if (err) return
    setSavingName(true)
    try { await authApi.updateMe(name.replace(/\s+/g, ' ').trim()); await reloadUser(); setNameMsg({ tone: 'success', text: 'Name updated.' }) }
    catch (e2) { setNameMsg({ tone: 'error', text: e2 instanceof ApiError ? e2.message : 'Could not update your name.' }) }
    finally { setSavingName(false) }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault()
    const errs = {
      current: cur ? undefined : 'Enter your current password.',
      next: passwordProblems(next, user!.email).length ? 'Choose a password that meets every requirement below.' : undefined,
      conf: conf !== next ? 'Passwords do not match.' : undefined,
    }
    setPwErrors(errs); setPwError(null)
    if (errs.current || errs.next || errs.conf) return
    setSavingPw(true)
    try {
      await authApi.changePassword({ current_password: cur, new_password: next, confirm_password: conf })
      await logout()   // the server ended every session; sign in again with the new password
      navigate('/login', { replace: true, state: { notice: 'Password changed. Please sign in with your new password.' } })
    } catch (err) { setPwError(err instanceof ApiError ? err.message : 'Could not change your password.'); setSavingPw(false) }
  }

  const rows: [string, string][] = [['Email', user.email], ['Role', ROLE_LABEL[user.role]], ['Member since', new Date(user.created_at).toLocaleDateString()],
    ['Last sign-in', user.last_login_at ? new Date(user.last_login_at).toLocaleString() : '—']]

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Account" title="Profile" description="Your account details. Your role can only be changed by an administrator." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Panel><PanelHeader label="Details" title="Account information" />
            <PanelBody><dl className="space-y-2">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-chassis-200 pb-2 last:border-0"><dt className="silk">{k}</dt><dd className="text-right font-mono text-[12px] text-ink-900">{v}</dd></div>)}</dl></PanelBody></Panel>
          <Panel><PanelHeader label="Edit" title="Display name" />
            <form onSubmit={saveName} noValidate className="space-y-3 p-4">
              {nameMsg && <Notice tone={nameMsg.tone}>{nameMsg.text}</Notice>}
              <TextField label="Full name" autoComplete="name" value={name} onChange={setName} error={nameErr} />
              <SubmitButton loading={savingName}>Save name</SubmitButton></form></Panel>
        </div>
        <Panel><PanelHeader label="Security" title="Change password" />
          <form onSubmit={changePw} noValidate className="space-y-3 p-4">
            {pwError && <Notice tone="error">{pwError}</Notice>}
            <PasswordField label="Current password" autoComplete="current-password" value={cur} onChange={setCur} error={pwErrors.current} />
            <PasswordField label="New password" autoComplete="new-password" value={next} onChange={setNext} error={pwErrors.next} />
            {next && <PasswordChecklist rules={passwordRules(next, user.email)} strength={passwordStrength(next)} />}
            <PasswordField label="Confirm new password" autoComplete="new-password" value={conf} onChange={setConf} error={pwErrors.conf} />
            <SubmitButton loading={savingPw}>Change password</SubmitButton>
            <p className="text-[11px] text-ink-400">Changing your password signs you out of every device.</p>
          </form></Panel>
      </div>
    </div>
  )
}
