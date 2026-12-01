import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, THEME_STORAGE_KEY } from './ThemeContext'
import { ThemeToggle } from '../components/UI/ThemeToggle'

function mockSystem(dark: boolean) {
  const listeners = new Set<() => void>()
  const mql = { matches: dark, media: '(prefers-color-scheme: dark)', addEventListener: (_: string, l: () => void) => listeners.add(l), removeEventListener: (_: string, l: () => void) => listeners.delete(l) }
  vi.stubGlobal('matchMedia', () => mql)
  window.matchMedia = (() => mql) as any
  return { set(v: boolean) { mql.matches = v; listeners.forEach((l) => l()) } }
}
const mount = () => render(<ThemeProvider><ThemeToggle withLabels /></ThemeProvider>)
const isDark = () => document.documentElement.classList.contains('dark')

describe('theme control', () => {
  it('light, dark and system each apply to the whole document', () => {
    mockSystem(false); mount()
    fireEvent.click(screen.getByRole('radio', { name: /dark theme/i })); expect(isDark()).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: /light theme/i })); expect(isDark()).toBe(false)
  })
  it('system mode follows the operating system, including live changes', () => {
    const sys = mockSystem(true); mount()
    fireEvent.click(screen.getByRole('radio', { name: /system theme/i }))
    expect(isDark()).toBe(true)
    act(() => sys.set(false)); expect(isDark()).toBe(false)
    act(() => sys.set(true)); expect(isDark()).toBe(true)
  })
  it('system mode stops following the OS once the user picks a fixed theme', () => {
    const sys = mockSystem(false); mount()
    fireEvent.click(screen.getByRole('radio', { name: /light theme/i }))
    act(() => sys.set(true)); expect(isDark()).toBe(false)
  })
  it('persists the choice and restores it after a reload', () => {
    mockSystem(false)
    const first = mount()
    fireEvent.click(screen.getByRole('radio', { name: /dark theme/i }))
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    first.unmount(); document.documentElement.classList.remove('dark')   // simulate a fresh page load
    mount()
    expect(screen.getByRole('radio', { name: /dark theme/i })).toHaveAttribute('aria-checked', 'true')
    expect(isDark()).toBe(true)
  })
  it('defaults to system when nothing (or junk) is stored, and stores nothing but the theme', () => {
    mockSystem(true); localStorage.setItem(THEME_STORAGE_KEY, 'neon'); mount()
    expect(screen.getByRole('radio', { name: /system theme/i })).toHaveAttribute('aria-checked', 'true')
    expect(Object.keys(localStorage)).toEqual([THEME_STORAGE_KEY])
  })
})
