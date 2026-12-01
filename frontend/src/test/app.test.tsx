import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { AppRoutes } from '../App'
import { ThemeProvider } from '../theme/ThemeContext'
import { AuthProvider } from '../auth/AuthContext'
import { SimulationProvider } from '../state/SimulationContext'
import { installFakeApi, PASSWORD } from './fakeApi'
import { apiFetch, refreshSession, tokenStore } from '../services/http'

const SAM = 1, INA = 2, ADA = 3
function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}</div> }

function renderApp(path: string) {
  return render(
    <ThemeProvider><MemoryRouter initialEntries={[path]}><AuthProvider><SimulationProvider>
      <AppRoutes /><Where />
    </SimulationProvider></AuthProvider></MemoryRouter></ThemeProvider>)
}
const where = () => screen.getByTestId('where').textContent
const heading = (name: string | RegExp, level = 1) => screen.findByRole('heading', { name, level }, { timeout: 4000 })

async function signIn(email: string, password = PASSWORD) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: /^log in$/i }))
}

describe('route protection', () => {
  it('guests are redirected from protected routes to /login', async () => {
    installFakeApi()
    for (const path of ['/modulation-lab', '/dashboard/admin', '/quiz/exp1', '/profile', '/history']) {
      const { unmount } = renderApp(path)
      await heading('Log in')
      expect(where()).toBe('/login')
      unmount()
    }
  })

  it('returns the user to the page they originally wanted after logging in', async () => {
    installFakeApi(); renderApp('/modulation-lab/qpsk')
    await heading('Log in')
    await signIn('sam@example.com')
    await heading('QPSK Experiment')
    expect(where()).toBe('/modulation-lab/qpsk')
  })

  it('public pages work without signing in', async () => {
    installFakeApi()
    const a = renderApp('/'); await heading(/See modulation, noise/); a.unmount()
    const b = renderApp('/how-it-works'); await heading('How ModuLab works'); b.unmount()
    const c = renderApp('/about'); await heading('About ModuLab')
  })

  it('signed-in users are sent away from /login instead of seeing the form', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/login')
    await heading(/Welcome, Sam/)
    expect(where()).toBe('/dashboard/student')
  })
})

describe('role-based dashboards', () => {
  it.each([['sam@example.com', '/dashboard/student', /Welcome, Sam/], ['ina@example.com', '/dashboard/instructor', 'Cohort overview'], ['ada@example.com', '/dashboard/admin', 'Administration']] as const)(
    '%s lands on %s after login', async (email, path, title) => {
      installFakeApi(); renderApp('/login'); await signIn(email)
      await heading(title); expect(where()).toBe(path)
    })

  it.each([[SAM, '/dashboard/student'], [INA, '/dashboard/instructor'], [ADA, '/dashboard/admin']])('/dashboard redirects user %i to %s', async (id, path) => {
    installFakeApi({ signedInAs: id }); renderApp('/dashboard')
    await waitFor(() => expect(where()).toBe(path), { timeout: 4000 })
  })

  it('a student visiting the admin or instructor dashboard is denied (no redirect loop)', async () => {
    installFakeApi({ signedInAs: SAM })
    for (const path of ['/dashboard/admin', '/dashboard/instructor']) {
      const { unmount } = renderApp(path)
      await heading('Access denied'); expect(where()).toBe(path)
      expect(screen.queryByText('Administration')).not.toBeInTheDocument()
      unmount()
    }
  })

  it('an instructor is denied the admin dashboard and the student dashboard', async () => {
    installFakeApi({ signedInAs: INA })
    for (const path of ['/dashboard/admin', '/dashboard/student']) { const { unmount } = renderApp(path); await heading('Access denied'); unmount() }
  })

  it('an administrator can open the admin dashboard and sees real user rows', async () => {
    installFakeApi({ signedInAs: ADA }); renderApp('/dashboard/admin')
    await heading('Administration')
    const table = await screen.findByRole('table', { name: /registered users/i })
    expect(within(table).getByText('Sam Student')).toBeInTheDocument()
    expect(within(table).getByLabelText('Role for Ada Admin')).toBeDisabled()   // no self role change
  })

  it('role changes require explicit confirmation', async () => {
    const api = installFakeApi({ signedInAs: ADA }); renderApp('/dashboard/admin')
    const select = await screen.findByLabelText('Role for Sam Student')
    fireEvent.change(select, { target: { value: 'admin' } })
    const dialog = await screen.findByRole('dialog'); expect(within(dialog).getByRole('heading', { name: 'Change role' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.log.some((l) => l.includes('PATCH'))).toBe(false)    // nothing was sent without confirming
  })
})

describe('session handling', () => {
  it('restores the session on page refresh, on a nested protected route', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab/16-qam')
    await heading('16-QAM Experiment'); expect(where()).toBe('/modulation-lab/16-qam')
  })

  it('shows a loading state, not the login page, while the session is being restored', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/profile')
    expect(screen.getByRole('status')).toHaveTextContent(/restoring session/i)
    await heading('Profile')
  })

  it('a refresh with no valid session lands on login', async () => {
    const api = installFakeApi(); api.failRefresh = true; renderApp('/dashboard/student')
    await heading('Log in'); expect(where()).toBe('/login')
  })

  it('shows an error when the server cannot be reached', async () => {
    const api = installFakeApi(); api.spy.mockImplementation(async () => { throw new TypeError('network') })
    renderApp('/modulation-lab'); await heading('Log in')
    expect(await screen.findByText(/cannot reach the modulab server/i)).toBeInTheDocument()
  })

  it('logout ends the session and protected pages are no longer reachable', async () => {
    const api = installFakeApi({ signedInAs: SAM }); renderApp('/profile'); await heading('Profile')
    await userEvent.click(screen.getByRole('button', { name: /account menu for sam student/i }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /sign out/i }))
    await waitFor(() => expect(where()).toBe('/'))
    expect(api.sessionUserId).toBeNull()
    expect(tokenStore.get()).toBeNull()
    expect(api.log).toContain('POST /api/auth/logout')
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()
    // and a fresh visit to a protected page now goes to login
    const { unmount } = renderApp('/dashboard/student'); await waitFor(() => expect(screen.getAllByTestId('where').some((n) => n.textContent === '/login')).toBe(true)); unmount()
  })

  it('invalid credentials show an error and do not sign in', async () => {
    installFakeApi(); renderApp('/login'); await signIn('sam@example.com', 'WrongPassw0rd!')
    expect(await screen.findByRole('alert')).toHaveTextContent(/incorrect email or password/i)
    expect(where()).toBe('/login')
  })

  it('login validates the form before calling the server', async () => {
    const api = installFakeApi(); renderApp('/login')
    await userEvent.click(await screen.findByRole('button', { name: /^log in$/i }))
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument()
    expect(api.log.filter((l) => l.includes('/api/auth/login'))).toHaveLength(0)
  })
})

describe('token expiry (HTTP client)', () => {
  it('an expired access token is silently refreshed and the request retried', async () => {
    const api = installFakeApi({ signedInAs: SAM })
    const first = await refreshSession(); expect(first).toBeTruthy()
    api.expired.add(first!)
    const me = await apiFetch<{ user: { email: string } }>('/api/auth/me')
    expect(me.user.email).toBe('sam@example.com')
    expect(tokenStore.get()).not.toBe(first)
    expect(api.refreshCalls).toBe(2)
  })

  it('concurrent refreshes share one request (rotation would otherwise look like token theft)', async () => {
    const api = installFakeApi({ signedInAs: SAM })
    await Promise.all([refreshSession(), refreshSession(), refreshSession()])
    expect(api.refreshCalls).toBe(1)
  })

  it('a failed refresh mid-session ends the session and tells the user', async () => {
    const api = installFakeApi({ signedInAs: SAM }); renderApp('/profile'); await heading('Profile')
    api.expired.add(tokenStore.get()!); api.failRefresh = true
    await userEvent.type(screen.getByLabelText('Full name'), 'x')
    await userEvent.click(screen.getByRole('button', { name: /save name/i }))
    await heading('Log in')
    expect(await screen.findByText(/your session ended/i)).toBeInTheDocument()
  })

  it('the access token is never written to browser storage or the URL', async () => {
    installFakeApi(); renderApp('/login'); await signIn('sam@example.com'); await heading(/Welcome, Sam/)
    expect(tokenStore.get()).toMatch(/^tok-/)
    expect(JSON.stringify({ ...localStorage })).not.toContain('tok-')
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('tok-')
    expect(Object.keys(localStorage).filter((k) => k !== 'modulab.theme')).toEqual([])
    expect(where()).not.toContain('tok-')
  })
})

describe('registration', () => {
  async function fill(name: string, email: string, pw: string, confirm: string) {
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Full name'), name); await user.type(screen.getByLabelText('Email'), email)
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), pw); await user.type(screen.getByLabelText('Confirm password'), confirm)
    await user.click(screen.getByRole('button', { name: /create account/i }))
  }
  it('creates a student account and offers to log in', async () => {
    const api = installFakeApi(); renderApp('/register'); await fill('New Person', 'new@example.com', PASSWORD, PASSWORD)
    await heading('Account created'); expect(api.registered).toEqual(['new@example.com'])
    await userEvent.click(screen.getByRole('button', { name: /continue to log in/i }))
    expect(await screen.findByText(/account created. you can sign in now/i)).toBeInTheDocument()
  })
  it('rejects weak and mismatched passwords before contacting the server', async () => {
    const api = installFakeApi(); renderApp('/register'); await fill('New Person', 'new@example.com', 'weak', 'different')
    expect(await screen.findByText(/meets every requirement/i)).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(api.registered).toEqual([])
  })
  it('shows the server error for a duplicate email', async () => {
    installFakeApi(); renderApp('/register'); await fill('Another Sam', 'sam@example.com', PASSWORD, PASSWORD)
    expect(await screen.findByText('An account with this email already exists.')).toBeInTheDocument()
  })
  it('offers no way to choose a role', async () => {
    installFakeApi(); renderApp('/register'); await screen.findByLabelText('Full name')
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument()
    expect(screen.getByText(/new accounts are student accounts/i)).toBeInTheDocument()
  })
})

describe('Modulation Lab nested routes', () => {
  it('the overview lists every module with a run link', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab')
    await heading('Choose an experiment')
    for (const s of ['bpsk', 'qpsk', '16-qam', '64-qam']) expect(document.querySelector(`a[href="/modulation-lab/${s}"]`)).not.toBeNull()
  })
  it.each([['bpsk', 'BPSK Experiment'], ['qpsk', 'QPSK Experiment'], ['16-qam', '16-QAM Experiment'], ['64-qam', '64-QAM Experiment']])(
    '/modulation-lab/%s loads the correct experiment', async (slug, title) => {
      installFakeApi({ signedInAs: SAM }); renderApp(`/modulation-lab/${slug}`); await heading(title)
    })
  it('an unknown scheme shows a clear not-found message', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab/qam-1024'); await heading('Unknown modulation')
  })
  it('switching experiment tabs changes the experiment without a page reload', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab/bpsk'); await heading('BPSK Experiment')
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Modulation experiments' })).getByRole('link', { name: '64-QAM' }))
    await heading('64-QAM Experiment'); expect(where()).toBe('/modulation-lab/64-qam')
  })
  it('each experiment links to its virtual experiment and quiz', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab/16-qam'); await heading('16-QAM Experiment')
    expect(screen.getByRole('link', { name: 'Take quiz' })).toHaveAttribute('href', '/quiz/exp3')
    expect(screen.getByRole('link', { name: 'Virtual experiment' })).toHaveAttribute('href', '/virtual-lab/exp3')
  })
})

describe('other routes', () => {
  it('unknown URLs show the 404 page', async () => {
    installFakeApi(); renderApp('/definitely/not/a/page'); await heading('Page not found')
  })
  it('unknown experiment and quiz ids are 404s, known ones render', async () => {
    installFakeApi({ signedInAs: SAM })
    const a = renderApp('/virtual-lab/exp99'); await heading('Experiment not found'); a.unmount()
    const b = renderApp('/quiz/exp99'); await heading('Quiz not found'); b.unmount()
    const c = renderApp('/virtual-lab/exp3'); await heading('Experiment 3'); c.unmount()
    renderApp('/quiz/exp3'); await heading('Line Coding Techniques')
  })
  it('every secondary module opens at its own URL', async () => {
    installFakeApi({ signedInAs: SAM })
    const cases: [string, string | RegExp][] = [['/learn', 'Learn'], ['/channel-simulator', 'Channel Simulator'], ['/constellation-lab', 'Constellation Lab'],
      ['/adaptive-modulation', 'Adaptive Modulation'], ['/virtual-lab', 'Virtual Laboratory'], ['/ai-ml-lab', 'AI / ML Lab'], ['/dataset-generator', 'Dataset Generator'],
      ['/quiz', 'Quiz'], ['/history', 'Simulation History'], ['/reports', 'Reports'], ['/settings', 'Settings']]
    for (const [path, title] of cases) { const { unmount } = renderApp(path); await heading(title); expect(where()).toBe(path); unmount() }
  })
})

describe('navigation bar', () => {
  it('guests see Log in / Register; signed-in users see their name, role and a dashboard link', async () => {
    installFakeApi(); const a = renderApp('/'); await screen.findByRole('link', { name: 'Register' }); a.unmount()
    installFakeApi({ signedInAs: INA }); renderApp('/')
    const menu = await screen.findByRole('button', { name: /account menu for ina instructor/i })
    await userEvent.click(menu)
    expect(screen.getByText('Instructor', { selector: 'div' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /dashboard/i })).toHaveAttribute('href', '/dashboard/instructor')
  })
  it('the active page is marked with aria-current', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/how-it-works'); await heading('How ModuLab works')
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /how it works/i })).toHaveAttribute('aria-current', 'page')
  })
  it('the More menu opens with the secondary modules and closes on Escape', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/')
    const btn = await screen.findByRole('button', { name: /more/i }); await userEvent.click(btn)
    const menu = screen.getByRole('menu', { name: /more modules/i })
    for (const label of ['Learn', 'Channel Simulator', 'Constellation Lab', 'BER Analysis', 'AI / ML Lab', 'Dataset Generator', 'Quiz', 'Simulation History', 'Reports', 'About'])
      expect(within(menu).getByRole('menuitem', { name: new RegExp(label, 'i') })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}'); expect(screen.queryByRole('menu', { name: /more modules/i })).not.toBeInTheDocument()
  })
  it('the mobile menu opens, lists the modules, and closes after navigating', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/')
    const toggle = await screen.findByRole('button', { name: /open menu/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    const mobile = screen.getByRole('navigation', { name: 'Mobile' })
    await userEvent.click(within(mobile).getByRole('link', { name: 'Reports' }))
    await heading('Reports'); expect(screen.queryByRole('navigation', { name: 'Mobile' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /open menu/i })).toHaveAttribute('aria-expanded', 'false')
  })
  it('the footer links to internal pages and the theme control sits in the navbar', async () => {
    installFakeApi(); renderApp('/')
    const footer = (await screen.findAllByRole('contentinfo'))[0]
    for (const label of ['Home', 'How It Works', 'Modulation Lab', 'Adaptive Modulation', 'Virtual Lab', 'Learn', 'Quiz', 'BER Analysis', 'About', 'Technology Stack'])
      expect(within(footer).getByRole('link', { name: label })).toBeInTheDocument()
    expect(within(document.querySelector('header.sticky') as HTMLElement).getByRole('radiogroup', { name: /colour theme/i })).toBeInTheDocument()
  })
  it('changing the theme does not sign the user out or reset the page', async () => {
    installFakeApi({ signedInAs: SAM }); renderApp('/modulation-lab/qpsk'); await heading('QPSK Experiment')
    await userEvent.click(within(document.querySelector('header.sticky') as HTMLElement).getByRole('radio', { name: /dark theme/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(screen.getByRole('heading', { name: 'QPSK Experiment' })).toBeInTheDocument(); expect(where()).toBe('/modulation-lab/qpsk')
  })
})
