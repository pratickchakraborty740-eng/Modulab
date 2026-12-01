import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { SimulationProvider } from '../state/SimulationContext'
import { installFakeApi } from '../test/fakeApi'
import { ModulationLab } from './ModulationLab'

// Mounted exactly as the app does: signed in, inside the router, at /modulation-lab/:scheme.
async function mount() {
  installFakeApi({ signedInAs: 1 })
  const view = render(
    <MemoryRouter initialEntries={['/modulation-lab/qpsk']}><AuthProvider><SimulationProvider>
      <Routes><Route path="/modulation-lab/:scheme" element={<ModulationLab />} /></Routes>
    </SimulationProvider></AuthProvider></MemoryRouter>)
  await screen.findByRole('heading', { name: 'QPSK Experiment' })
  return view
}
const freqInputs = () => screen.getAllByLabelText(/Carrier \d.*kHz/i) as HTMLInputElement[]
const setFreq = (el: HTMLElement, v: string) => fireEvent.change(el, { target: { value: v } })
const run = () => fireEvent.click(screen.getByRole('button', { name: /run simulation/i }))

describe('Modulation Lab — carrier frequency', () => {
  it('starts with one customisable primary carrier', async () => {
    await mount()
    expect(freqInputs()).toHaveLength(1)
    expect(freqInputs()[0].value).toBe('10')
    setFreq(freqInputs()[0], '25')
    expect(freqInputs()[0].value).toBe('25')
    expect(screen.getByText(/25\.0 cycles\/symbol/)).toBeInTheDocument()
  })

  it('adds extra carriers at clear default frequencies, up to the limit, and can remove them', async () => {
    await mount()
    const add = screen.getByRole('button', { name: /add carrier/i })
    fireEvent.click(add)
    expect(freqInputs().map((i) => i.value)).toEqual(['10', '14'])
    fireEvent.click(add); fireEvent.click(add)
    expect(freqInputs()).toHaveLength(4)
    expect(add).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /remove carrier 4/i }))
    expect(freqInputs()).toHaveLength(3)
    expect(add).not.toBeDisabled()
  })

  it('flags invalid frequencies and blocks the run', async () => {
    await mount()
    setFreq(freqInputs()[0], '0.5')
    expect(screen.getByText(/at least the symbol rate/i)).toBeInTheDocument()
    expect(freqInputs()[0]).toHaveAttribute('aria-invalid', 'true')
    run()
    expect(screen.getByText(/fix the carrier settings/i)).toBeInTheDocument()
    expect(screen.queryByText('Passband Signal')).not.toBeInTheDocument()
  })

  it('rejects duplicate carriers and warns about overlapping ones', async () => {
    await mount()
    fireEvent.click(screen.getByRole('button', { name: /add carrier/i }))
    setFreq(freqInputs()[1], '10')
    expect(screen.getByText(/same frequency/i)).toBeInTheDocument()
    setFreq(freqInputs()[1], '11')
    expect(screen.getByText(/spectra overlap/i)).toBeInTheDocument()
    expect(freqInputs()[1]).toHaveAttribute('aria-invalid', 'false') // a warning must not block the run
  })

  it('runs one simulation per carrier and reports each configured frequency', async () => {
    await mount()
    setFreq(freqInputs()[0], '12')
    fireEvent.click(screen.getByRole('button', { name: /add carrier/i }))
    setFreq(freqInputs()[1], '30')
    run()
    const table = await screen.findByRole('table', { name: /per-carrier results/i }, { timeout: 5000 })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('12 kHz')
    expect(rows[0]).toHaveTextContent('(primary)')
    expect(rows[1]).toHaveTextContent('30 kHz')
    expect(screen.getByRole('img', { name: /composite passband waveform/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /spectrum with carrier markers/i })).toBeInTheDocument()
  })
})

describe('Modulation Lab — route-driven scheme', () => {
  it('uses the scheme from the URL and keeps the carrier panel for every scheme', async () => {
    installFakeApi({ signedInAs: 1 })
    render(<MemoryRouter initialEntries={['/modulation-lab/64-qam']}><AuthProvider><SimulationProvider>
      <Routes><Route path="/modulation-lab/:scheme" element={<ModulationLab />} /></Routes></SimulationProvider></AuthProvider></MemoryRouter>)
    await screen.findByRole('heading', { name: '64-QAM Experiment' })
    expect(screen.getByText(/6 bits\/symbol/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Carrier 1/)).toBeInTheDocument()
  })
})
