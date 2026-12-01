/**
 * Client-side validation. It mirrors the server's rules purely for fast feedback;
 * the backend re-validates everything and is the authority.
 */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function emailError(value: string): string | null {
  const v = value.trim()
  if (!v) return 'Enter your email address.'
  if (v.length > 254 || !EMAIL_RE.test(v)) return 'Enter a valid email address.'
  return null
}

export function nameError(value: string): string | null {
  const v = value.replace(/\s+/g, ' ').trim()
  if (v.length < 2) return 'Enter your full name.'
  if (v.length > 100) return 'Name is too long.'
  if (/[<>]/.test(v)) return 'Name contains invalid characters.'
  return null
}

const COMMON = new Set(['password', 'password1', 'password123', 'passw0rd', 'qwerty123', 'letmein123', 'welcome123', 'admin123',
  'admin12345', 'iloveyou123', '12345678', '123456789', '1234567890', 'qwertyuiop', 'abc12345', 'changeme123', 'modulab123', 'p@ssw0rd', 'p@ssword1', 'password1!'])

export interface PasswordRule { id: string; label: string; ok: boolean }

export function passwordRules(pw: string, email = ''): PasswordRule[] {
  const local = email.split('@')[0]?.toLowerCase() ?? ''
  return [
    { id: 'len', label: 'At least 10 characters', ok: pw.length >= 10 },
    { id: 'lower', label: 'A lowercase letter', ok: /[a-z]/.test(pw) },
    { id: 'upper', label: 'An uppercase letter', ok: /[A-Z]/.test(pw) },
    { id: 'digit', label: 'A digit', ok: /\d/.test(pw) },
    { id: 'common', label: 'Not a commonly used password', ok: !COMMON.has(pw.toLowerCase()) },
    { id: 'email', label: 'Does not contain your email name', ok: !(local.length >= 4 && pw.toLowerCase().includes(local)) },
  ]
}

export const passwordProblems = (pw: string, email = ''): string[] =>
  [...passwordRules(pw, email).filter((r) => !r.ok).map((r) => r.label), ...(pw.length > 128 ? ['At most 128 characters'] : [])]

/** 0 (empty) to 4. Only a visual hint: acceptance is decided by passwordRules. */
export function passwordStrength(pw: string): number {
  if (!pw) return 0
  const passed = passwordRules(pw).filter((r) => r.ok).length
  const bonus = pw.length >= 14 ? 1 : 0
  return Math.max(1, Math.min(4, passed - 2 + bonus))
}
