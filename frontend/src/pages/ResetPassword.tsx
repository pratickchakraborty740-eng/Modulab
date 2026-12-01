import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { ApiError } from '../services/http'
import { passwordProblems, passwordRules, passwordStrength } from '../auth/validation'
import { AuthHeader, Notice, PasswordChecklist, PasswordField, SubmitButton } from '../components/auth/FormBits'

export function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  // Keep the token in memory and remove it from the address bar so it does not linger in history or screenshots.
  const token = useRef(params.get('token') ?? '')
  useEffect(() => { if (params.get('token')) navigate(location.pathname, { replace: true }) }, []) // eslint-disable-line

  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const rules = useMemo(() => passwordRules(password), [password])

  if (!token.current) {
    return (<><AuthHeader title="Reset password" /><div className="space-y-4 p-6">
      <Notice tone="error">This reset link is missing its token. Request a new one.</Notice>
      <Link to="/forgot-password" className="block text-center text-[12px] text-mark hover:underline">Request a reset link</Link></div></>)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs = {
      password: passwordProblems(password).length ? 'Choose a password that meets every requirement below.' : undefined,
      confirm_password: confirm !== password ? 'Passwords do not match.' : undefined,
    }
    setErrors(errs); setError(null)
    if (errs.password || errs.confirm_password) return
    setLoading(true)
    try {
      await authApi.resetPassword({ token: token.current, new_password: password, confirm_password: confirm })
      navigate('/login', { replace: true, state: { notice: 'Password updated. You can now sign in.' } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <>
      <AuthHeader title="Choose a new password" />
      <form onSubmit={submit} noValidate className="space-y-4 p-6">
        {error && <Notice tone="error">{error}</Notice>}
        <PasswordField label="New password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} />
        {password && <PasswordChecklist rules={rules} strength={passwordStrength(password)} />}
        <PasswordField label="Confirm new password" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm_password} />
        <SubmitButton loading={loading}>{loading ? 'Saving…' : 'Update password'}</SubmitButton>
      </form>
    </>
  )
}
