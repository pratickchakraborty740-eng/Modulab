import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export const THEME_STORAGE_KEY = 'modulab.theme'

interface ThemeCtx { theme: ThemeChoice; resolved: ResolvedTheme; setTheme: (t: ThemeChoice) => void }
const ThemeContext = createContext<ThemeCtx | null>(null)

/** Only this non-sensitive preference is ever stored in localStorage. */
function readStored(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY)
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
  } catch { return 'system' }
}

const systemPrefersDark = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches

export const resolveTheme = (c: ThemeChoice): ResolvedTheme => (c === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : c)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>(readStored)
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(readStored()))

  // Changing theme only toggles a class on <html>: nothing remounts, so simulation and auth state are untouched.
  useEffect(() => {
    const next = resolveTheme(theme)
    setResolved(next)
    document.documentElement.classList.toggle('dark', next === 'dark')
  }, [theme])

  // In System mode, follow the operating system live.
  useEffect(() => {
    if (theme !== 'system' || typeof window.matchMedia !== 'function') return
    const q = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { const n = q.matches ? 'dark' : 'light'; setResolved(n); document.documentElement.classList.toggle('dark', n === 'dark') }
    q.addEventListener('change', onChange)
    return () => q.removeEventListener('change', onChange)
  }, [theme])

  const setTheme = useCallback((t: ThemeChoice) => {
    setThemeState(t)
    try { localStorage.setItem(THEME_STORAGE_KEY, t) } catch { /* storage blocked: still applies this session */ }
  }, [])

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
