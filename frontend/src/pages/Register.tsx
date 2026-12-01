import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { ApiError } from '../services/http'
import { emailError, nameError, passwordProblems, passwordRules, passwordStrength } from '../auth/validation'
import { AuthHeader, Notice, PasswordChecklist, PasswordField, SubmitButton, TextField } from '../components/auth/FormBits'

export function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState(''); const [email, setEmail] = useState('')
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState(false)
  const rules = useMemo(() => passwordRules(password, email), [password, email])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs = {
      full_name: nameError(name) ?? undefined,
      email: emailError(email) ?? undefined,
      password: passwordProblems(password, email).length ? 'Choose a password that meets every requirement below.' : undefined,
      confirm_password: confirm !== password ? 'Passwords do not match.' : undefined,
    }
    setErrors(errs); setError(null)
    if (Object.values(errs).some(Boolean)) return
    setLoading(true)
    try {
      await authApi.register({ full_name: name.replace(/\s+/g, ' ').trim(), email: email.trim(), password, confirm_password: confirm })
      setCreated(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        if (err.code === 'email_taken') setErrors({ email: err.message })
        else setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v])))
      } else setError('Something went wrong. Please try again.')
    } finally { setLoading(false) }
  }

  if (created) {
    return (
      <>
        <AuthHeader title="Account created" />
        <div className="space-y-4 p-6">
          <Notice tone="success">Your student account is ready. Sign in to start using the laboratory.</Notice>
          <button type="button" onClick={() => navigate('/login', { state: { notice: 'Account created. You can sign in now.' } })}
            className="w-full border border-mark bg-mark px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft">Continue to log in</button>
        </div>
      </>
    )
  }

  return (
    <>
      <AuthHeader title="Create an account" subtitle="New accounts are student accounts. Elevated roles can only be granted by an administrator." />
      <form onSubmit={submit} noValidate className="space-y-4 p-6">
        {error && !Object.values(errors).some(Boolean) && <Notice tone="error">{error}</Notice>}
        <TextField label="Full name" autoComplete="name" value={name} onChange={setName} error={errors.full_name} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email} />
        <PasswordField label="Password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} />
        {password && <PasswordChecklist rules={rules} strength={passwordStrength(password)} />}
        <PasswordField label="Confirm password" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm_password} />
        <SubmitButton loading={loading}>{loading ? 'Creating account…' : 'Create account'}</SubmitButton>
        <p className="text-center text-[12px] text-ink-500">Already registered? <Link to="/login" className="text-mark hover:underline">Log in</Link></p>
      </form>
    </>
  )
}
