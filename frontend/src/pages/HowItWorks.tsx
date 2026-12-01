import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader, Screen } from '../components/UI/Panel'
import { PassFail, Readout } from '../components/UI/Readout'
import { Selector, Slider, SourceTag } from '../components/UI/Controls'
import { ConstellationScope } from '../components/Charts/ConstellationScope'
import { runPipeline } from '../simulation/pipeline'
import { generateRandomBits } from '../simulations/simulationRunner'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import { ACTIVE_SCHEMES, MODULATION_REGISTRY, getSpec } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY } from '../simulation/channel/registry'
import type { ModulationScheme } from '../types'

const STEPS = ['Input generation', 'Modulation', 'Channel simulation', 'Demodulation', 'BER calculation', 'Signal visualization', 'Adaptive modulation', 'Learning and assessment']
const f = (v: number) => v.toFixed(3)

export function HowItWorks() {
  const [step, setStep] = useState(0)
  const [scheme, setScheme] = useState<ModulationScheme>('QPSK')
  const [snr, setSnr] = useState(10)
  const k = getSpec(scheme).bitsPerSymbol

  // Two real runs: a short one whose individual symbols can be shown, and a long one for statistics.
  const small = useMemo(() => runPipeline(generateRandomBits(k * 8, 21), scheme, snr, 5, 8), [scheme, snr, k])
  const big = useMemo(() => runPipeline(generateRandomBits(4000, 33), scheme, snr, 9), [scheme, snr])
  const decision = useMemo(() => selectAdaptiveModulation({ snrDb: snr, targetBer: 1e-3 }), [snr])
  const bits = small.txBits.join('')
  const rxBits = small.rxBits.join('')

  const content: Record<number, React.ReactNode> = {
    0: (<><p>You provide a binary sequence, either random or typed by hand. This is the information to be transmitted.</p>
      <Screen graticule={false} className="p-3"><div className="break-all font-mono text-[13px] tracking-widest text-trace-green">{bits}</div></Screen>
      <p className="text-[12px] text-ink-500">{small.totalBits} bits generated for {scheme}.</p></>),
    1: (<><p>The bits are grouped into blocks of {k} and each block is mapped to a point on the {scheme} constellation (Gray coded, so neighbours differ by one bit).</p>
      <MiniTable head={['Symbol', 'Bits', 'I', 'Q']} rows={small.traces.map((t) => [String(t.index), t.bits.join(''), f(t.tx.i), f(t.tx.q)])} />
      <p className="text-[12px] text-ink-500">Mapping: {small.totalBits} bits ÷ {k} = {small.symbolCount} symbols.</p></>),
    2: (<><p>The channel adds Gaussian noise to every symbol: <code className="font-mono">r = s + n</code>, with noise variance set by the SNR ({snr} dB gives σ² = {small.noiseVariance.toExponential(2)} per dimension). The transmitted points do not move; the received points scatter.</p>
      <MiniTable head={['Symbol', 'TX I', 'TX Q', 'RX I', 'RX Q']} rows={small.traces.map((t) => [String(t.index), f(t.tx.i), f(t.tx.q), f(t.rx.i), f(t.rx.q)])} />
      <p className="text-[12px] text-ink-500">Implemented channel: AWGN only. Others are marked as future work below.</p></>),
    3: (<><p>The receiver picks, for each received point, the nearest ideal constellation point, then converts those symbols back to bits.</p>
      <MiniTable head={['Symbol', 'Sent', 'Decoded', '']} rows={small.traces.map((t) => [String(t.index), t.bits.join(''), t.decodedBits.join(''), t.hasError ? 'ERROR' : 'ok'])} />
      <Screen graticule={false} className="space-y-1 p-3 font-mono text-[13px]"><div><span className="text-trace-green/50">TX </span><span className="tracking-widest text-trace-green">{bits}</span></div>
        <div><span className="text-trace-green/50">RX </span><span className="tracking-widest">{rxBits.split('').map((b, i) => <span key={i} className={b !== bits[i] ? 'bg-trace-red/30 text-trace-red' : 'text-trace-green'}>{b}</span>)}</span></div></Screen></>),
    4: (<><p>The transmitted and recovered bits are compared. The Bit Error Rate is the fraction that differ.</p>
      <div className="border-l-2 border-mark bg-chassis-100 px-4 py-3 font-mono text-[13px] text-ink-900">BER = erroneous bits ÷ total transmitted bits = {big.errorBits} ÷ {big.totalBits.toLocaleString()} = {big.ber === 0 ? `0 (below ${(1 / big.totalBits).toExponential(1)})` : big.ber.toExponential(3)}</div>
      <p className="text-[12px] text-ink-500">Measured over 4,000 bits. A run with no errors only shows BER is below 1/N, so ModuLab reports it as a bound rather than as zero.</p></>),
    5: (<><p>The constellation shows where received symbols landed relative to the ideal points. Lower the SNR and the clouds spread until they cross decision boundaries.</p>
      <Screen label={`${scheme} · ${snr} dB`}><ConstellationScope scheme={scheme} received={big.rxSymbols} height={260} maxPoints={1500} showErrors={false} /></Screen>
      <p className="text-[12px] text-ink-500">The lab also shows waveforms, carrier-frequency passband signals with spectra, and BER versus SNR curves.</p></>),
    6: (<><p>Every candidate scheme is tested against a target BER (here 1e-3). Schemes that fail are discarded <b>first</b>; only then is the fastest survivor chosen. If none pass, the most robust scheme is returned and the shortfall is stated.</p>
      <ul className="space-y-1.5">{decision.candidates.map((c) => <li key={c.scheme} className="flex items-center justify-between border border-chassis-300 px-3 py-1.5"><span className="font-mono text-[12px] font-semibold">{c.scheme} <span className="font-normal text-ink-400">· {c.spectralEfficiency} b/sym</span></span><span className="flex items-center gap-3"><span className="readout font-mono text-[11px] text-ink-500">{c.ber.toExponential(1)}</span><PassFail pass={c.pass} /></span></li>)}</ul>
      <p className="border-l-2 border-mark bg-chassis-100 px-3 py-2 text-[12px] leading-relaxed text-ink-700">{decision.explanation}</p></>),
    7: (<><p>Eight guided experiments walk through these steps, and each has its own ten-question quiz. Your simulations, progress and scores are saved to your account.</p>
      <div className="flex flex-wrap gap-2"><Link to="/virtual-lab" className="border border-mark bg-mark px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-chassis-50 hover:bg-mark-soft">Virtual Laboratory</Link>
        <Link to="/quiz" className="border border-chassis-400 bg-chassis-50 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-700 hover:bg-chassis-100">Quizzes</Link></div></>),
  }

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Guide" title="How ModuLab works" description="Follow one transmission from bits to BER. Every number below is produced by the real simulation engine, using the modulation and SNR you choose." />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <Selector<ModulationScheme> label="Modulation" value={scheme} onChange={setScheme} columns={4} options={ACTIVE_SCHEMES.map((s) => ({ label: s.replace('-QAM', 'Q'), value: s }))} />
        <Slider label="SNR" value={snr} min={0} max={30} step={1} unit=" dB" onChange={setSnr} ticks={[0, 10, 20, 30]} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Steps"><ol className="space-y-px border border-chassis-300 bg-chassis-300">
          {STEPS.map((s, i) => (
            <li key={s}><button type="button" onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left ${i === step ? 'bg-ink-900 text-chassis-50' : 'bg-chassis-50 text-ink-600 hover:bg-chassis-100'}`}>
              <span className="font-mono text-[10px] opacity-70">{String(i + 1).padStart(2, '0')}</span><span className="font-cond text-[13px] font-medium">{s}</span></button></li>))}
        </ol></nav>

        <Panel>
          <PanelHeader label={`Step ${step + 1} of ${STEPS.length}`} title={STEPS[step]} action={step <= 6 ? <SourceTag kind={step === 6 ? 'RULE-BASED' : 'SIMULATED'} /> : undefined} />
          <PanelBody className="space-y-3 text-[13px] leading-relaxed text-ink-700">
            {content[step]}
            <div className="flex justify-between border-t border-chassis-300 pt-3">
              <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="border border-chassis-400 px-3 py-1.5 font-mono text-[11px] hover:bg-chassis-100 disabled:opacity-40">← Previous</button>
              <button type="button" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)} className="border border-chassis-400 px-3 py-1.5 font-mono text-[11px] hover:bg-chassis-100 disabled:opacity-40">Next →</button>
            </div>
          </PanelBody>
        </Panel>
      </div>

      <Panel className="mt-6">
        <PanelHeader label="Honesty" title="Implemented today versus planned" />
        <PanelBody className="grid gap-5 md:grid-cols-3">
          <div><div className="silk mb-2">Modulation (passband)</div><ul className="space-y-1">{MODULATION_REGISTRY.filter((m) => m.family === 'PASSBAND').map((m) => <Status key={m.id} label={m.label} ok={m.implemented} />)}</ul></div>
          <div><div className="silk mb-2">Pulse / encoding (separate family)</div><ul className="space-y-1">{MODULATION_REGISTRY.filter((m) => m.family === 'PULSE_ENCODING').map((m) => <Status key={m.id} label={m.label} ok={m.implemented} />)}</ul></div>
          <div><div className="silk mb-2">Channel models</div><ul className="space-y-1">{CHANNEL_REGISTRY.map((c) => <Status key={c.id} label={c.label} ok={c.implemented} />)}</ul></div>
        </PanelBody>
        <div className="border-t border-chassis-300 px-4 py-3 text-[12px] leading-relaxed text-ink-500">“Planned” means reserved in the architecture and shown disabled. It is not implemented, and ModuLab never fakes results for it. Delta Modulation, PCM and DPCM turn an analog waveform into bits, which is a different job from mapping bits onto a carrier, so they are a separate family.</div>
      </Panel>
    </div>
  )
}

function Status({ label, ok }: { label: string; ok: boolean }) {
  return <li className="flex items-center justify-between text-[12px]"><span className={ok ? 'text-ink-900' : 'text-ink-400'}>{label}</span>
    <span className={`font-mono text-[9px] uppercase tracking-[0.1em] ${ok ? 'text-trace-green' : 'text-ink-400'}`}>{ok ? 'Implemented' : 'Planned'}</span></li>
}

function MiniTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto"><table className="w-full border-collapse text-left">
      <thead><tr className="border-b border-chassis-300 bg-chassis-100">{head.map((h, i) => <th key={i} scope="col" className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-400">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-chassis-200">{r.map((c, j) => <td key={j} className={`readout px-3 py-1.5 font-mono text-[11px] ${c === 'ERROR' ? 'font-semibold text-trace-red' : 'text-ink-700'}`}>{c}</td>)}</tr>)}</tbody></table></div>
  )
}
