import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../services/api'
import { ApiError } from '../services/http'
import { emailError } from '../auth/validation'
import { AuthHeader, Notice, SubmitButton, TextField } from '../components/auth/FormBits'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const err = emailError(email); setFieldError(err); setError(null)
    if (err) return
    setLoading(true)
    try { await authApi.forgotPassword(email.trim()); setDone(true) }
    catch (e2) { setError(e2 instanceof ApiError ? e2.message : 'Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  return (
    <>
      <AuthHeader title="Forgot password" subtitle="Enter your email and we will send a reset link if an account exists." />
      <div className="space-y-4 p-6">
        {done ? (
          <Notice tone="success">If an account exists for that email, a reset link has been sent. The link expires in 30 minutes and works once.</Notice>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            {error && <Notice tone="error">{error}</Notice>}
            <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={fieldError} />
            <SubmitButton loading={loading}>{loading ? 'Sending…' : 'Send reset link'}</SubmitButton>
          </form>
        )}
        <Notice tone="info">Development note: ModuLab has no mail server configured. The reset link is printed in the backend console instead of being emailed.</Notice>
        <p className="text-center text-[12px]"><Link to="/login" className="text-mark hover:underline">Back to log in</Link></p>
      </div>
    </>
  )
}
