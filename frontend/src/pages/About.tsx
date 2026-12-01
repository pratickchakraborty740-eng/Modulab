import React from 'react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody } from '../components/UI/Panel'
import { SourceTag } from '../components/UI/Controls'
import { MODULATION_REGISTRY } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY } from '../simulation/channel/registry'
import { TOTAL_QUESTIONS } from '../quiz/questions'
import { EXPERIMENTS } from '../experiments/experiments'

const STACK = [
  ['React 18 + TypeScript', 'UI components and application state'],
  ['Vite 6', 'Development server and production build'],
  ['Tailwind CSS 3', 'Design tokens and styling'],
  ['Recharts', 'BER vs SNR plotting'],
  ['HTML Canvas + SVG', 'Constellation and signal displays'],
  ['lucide-react', 'Interface icons'],
  ['React Router 6', 'URL routing, nested layouts, route protection'],
  ['Python FastAPI', 'REST API, JWT authentication, role-based access control'],
  ['SQLite', 'Accounts, hashed passwords, history, quiz results, progress, audit log'],
  ['Argon2 (argon2-cffi) and PyJWT', 'Password hashing and signed access tokens'],
  ['scikit-learn (server)', 'Optional server-side decision tree and random forest'],
  ['Vitest and pytest', 'Frontend and backend automated tests'],
  ['Browser localStorage', 'Theme preference only'],
]

const COSTS = [
  ['Computer / Laptop', 'Existing'],
  ['React / Vite', 'Free'],
  ['Tailwind CSS', 'Free'],
  ['Recharts', 'Free'],
  ['Hosting (static build)', 'Free tier'],
]

export function About() {
  const passband = MODULATION_REGISTRY.filter((m) => m.family === 'PASSBAND')
  const pulse = MODULATION_REGISTRY.filter((m) => m.family === 'PULSE_ENCODING')

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Documentation" title="About ModuLab"
        description="Adaptive Modulation Simulation & Intelligent Digital Communication Learning Platform" />

      <div className="mx-auto max-w-3xl space-y-4">
        <Panel>
          <PanelHeader label="01" title="Problem & Motivation" />
          <PanelBody className="space-y-3 text-[13px] leading-relaxed text-ink-700">
            <p>
              Digital Communication is usually taught through equations and static diagrams. Students can derive a BER
              expression without ever seeing what a noisy constellation looks like, and lab access to RF equipment is
              limited or unavailable.
            </p>
            <p>
              A second gap is adaptive modulation. Textbooks state that a system should switch schemes as the channel
              changes, but the decision is rarely something a student can operate and inspect.
            </p>
            <p>
              ModuLab addresses both by simulating the complete chain in the browser, so parameters can be changed and
              the consequences observed immediately, with no hardware required.
            </p>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="02" title="Objectives" />
          <PanelBody>
            <ol className="space-y-1.5 text-[13px] leading-relaxed text-ink-700">
              {[
                'Implement genuine modulation, AWGN and demodulation rather than displaying precomputed results.',
                'Measure BER by counting actual bit errors in the received stream.',
                'Visualise constellations and signals from real simulation output.',
                'Build an adaptive engine that checks reliability before data rate and explains each decision.',
                `Provide ${EXPERIMENTS.length} structured experiments with ${TOTAL_QUESTIONS} assessment questions.`,
                'Demonstrate a genuine ML extension trained on simulation-generated data, kept clearly separate from the rule-based engine.',
              ].map((o, i) => (
                <li key={i} className="flex gap-2.5"><span className="shrink-0 font-mono text-[11px] text-ink-300">{String(i + 1).padStart(2, '0')}</span>{o}</li>
              ))}
            </ol>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="03" title="System Architecture" />
          <PanelBody>
            <pre className="overflow-x-auto border border-chassis-300 bg-chassis-100 p-3 font-mono text-[11px] leading-relaxed text-ink-700">{`src/
  simulation/
    modulation/registry.ts   scheme catalogue (implemented + reserved)
    channel/registry.ts      channel catalogue
    metrics/monteCarlo.ts    measured BER sweeps
    pipeline.ts              staged bits -> symbols -> channel -> BER
  simulations/
    modulator.ts             Gray-coded modulate / demodulate
    awgn.ts                  complex Gaussian channel
  adaptive/
    selectAdaptiveModulation.ts   reliability-first decision engine
  ml/
    decisionTree.ts          CART classifier written from scratch
    randomForest.ts          bagged ensemble + voting
    features.ts              shared feature encoding
  experiments/ quiz/ storage/ components/ pages/`}</pre>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-700">
              All communication mathematics lives outside the React components. Pages read from the registries, so
              adding a scheme or channel does not require editing the interface.
            </p>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="04" title="Communication Mechanism" />
          <PanelBody className="space-y-3 text-[13px] leading-relaxed text-ink-700">
            <p>
              Bits are grouped into blocks of k and mapped to a Gray-coded square constellation normalised to unit
              average symbol energy. The AWGN channel adds independent Gaussian noise to the in-phase and quadrature
              components with variance σ² = 1 / (2·10^(SNR/10)) per dimension. The receiver performs nearest-neighbour
              detection, converts symbols back to bits, and BER is the count of mismatches divided by the total.
            </p>
            <p>
              The adaptive engine evaluates every candidate at the current SNR, marks each PASS or FAIL against the
              target BER, discards failures, and selects the highest spectral efficiency among survivors. If none pass,
              it returns the most robust scheme and states explicitly that the target was not met.
            </p>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="05" title="Implemented vs Future Scope" />
          <PanelBody className="space-y-4">
            <div>
              <div className="silk mb-2">Digital Passband Modulation</div>
              <div className="flex flex-wrap gap-1.5">
                {passband.map((m) => (
                  <span key={m.id} className={`border px-2 py-0.5 font-mono text-[11px] ${m.implemented ? 'border-trace-green/50 bg-trace-green/10 text-ink-900' : 'border-chassis-400 bg-chassis-200 text-ink-400'}`}>
                    {m.label}{!m.implemented && ' ·'}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <div className="silk mb-2">Digital Encoding / Pulse Modulation</div>
              <div className="flex flex-wrap gap-1.5">
                {pulse.map((m) => (
                  <span key={m.id} className="border border-chassis-400 bg-chassis-200 px-2 py-0.5 font-mono text-[11px] text-ink-400">{m.label} ·</span>
                ))}
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-ink-500">
                These convert an analog waveform into bits and are a different signal-processing category from BPSK/QAM.
                Delta Modulation in particular is deliberately not treated as another passband scheme — it would be added
                as its own experiment (sampling, prediction, step-size update, reconstruction, quantisation error).
              </p>
            </div>
            <div>
              <div className="silk mb-2">Channel Models</div>
              <div className="flex flex-wrap gap-1.5">
                {CHANNEL_REGISTRY.map((c) => (
                  <span key={c.id} className={`border px-2 py-0.5 font-mono text-[11px] ${c.implemented ? 'border-trace-green/50 bg-trace-green/10 text-ink-900' : 'border-chassis-400 bg-chassis-200 text-ink-400'}`}>
                    {c.label}{!c.implemented && ' ·'}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-chassis-300 pt-3">
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-500">
                <span className="h-2.5 w-2.5 border border-trace-green/50 bg-trace-green/10" /> Implemented
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-500">
                <span className="h-2.5 w-2.5 border border-chassis-400 bg-chassis-200" /> Reserved slot (·) — not implemented
              </span>
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <span id="technology" />
          <PanelHeader label="06" title="Technology Stack" />
          <PanelBody>
            <table className="w-full border-collapse">
              <tbody>
                {STACK.map(([tech, use]) => (
                  <tr key={tech} className="border-b border-chassis-200">
                    <td className="py-1.5 pr-4 font-mono text-[12px] font-medium text-ink-900">{tech}</td>
                    <td className="py-1.5 text-[12px] text-ink-500">{use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[12px] leading-relaxed text-ink-500">
              The simulation engine, adaptive engine and the default decision tree and random forest run in the browser in TypeScript.
              The FastAPI backend handles accounts, sessions, role enforcement and storage, and can optionally train the same models with scikit-learn.
            </p>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="07" title="Limitations" />
          <PanelBody>
            <ul className="space-y-1.5 text-[13px] leading-relaxed text-ink-700">
              {[
                'AWGN only — fading, multipath, Doppler and interference are not modelled.',
                'Perfect synchronisation is assumed: no carrier, phase or timing recovery.',
                'No pulse shaping, filtering or inter-symbol interference.',
                'No channel coding, so no coding gain is available.',
                'Monte Carlo BER floors out where errors become too rare to count for the chosen bit budget.',
                'The development setup uses SQLite and in-memory rate limiting, which suit a single server. Production would use PostgreSQL, HTTPS and a real mail service for password reset.',
                'No RF hardware, SDR or real radio signal is involved at any point.',
              ].map((l, i) => <li key={i} className="flex gap-2.5"><span className="shrink-0 text-ink-300">—</span>{l}</li>)}
            </ul>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="08" title="Future Scope" />
          <PanelBody>
            <div className="grid gap-4 sm:grid-cols-2 text-[12px] leading-relaxed text-ink-700">
              <div>
                <div className="silk mb-1.5">Near term</div>
                <ul className="space-y-1">
                  <li>— 8-PSK and 256-QAM via the registry</li>
                  <li>— Rayleigh and Rician fading channels</li>
                  <li>— Eye diagram and FFT spectrum views</li>
                  <li>— Raised-cosine pulse shaping and ISI demo</li>
                </ul>
              </div>
              <div>
                <div className="silk mb-1.5">Longer term</div>
                <ul className="space-y-1">
                  <li>— PCM, DPCM and Delta Modulation as their own experiments</li>
                  <li>— Channel coding and coding gain</li>
                  <li>— Email delivery for password reset, and two-factor sign-in</li>
                  <li>— SDR capture replay for real-world signal analysis</li>
                </ul>
              </div>
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="09" title="Academic Scope & Cost" action={<SourceTag kind="SIMULATED" />} />
          <PanelBody>
            <p className="mb-3 text-[13px] leading-relaxed text-ink-700">
              0.75-credit Electronics &amp; Telecommunication Engineering course project. Software only — no hardware
              component. The platform is an academic simulation and decision-support prototype, not a production telecom
              controller.
            </p>
            <table className="w-full border-collapse">
              <tbody>
                {COSTS.map(([item, cost]) => (
                  <tr key={item} className="border-b border-chassis-200">
                    <td className="py-1.5 text-[12px] text-ink-700">{item}</td>
                    <td className="py-1.5 text-right font-mono text-[12px] text-ink-900">{cost}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-2.5 text-[13px] font-semibold text-ink-900">Additional Cost</td>
                  <td className="pt-2.5 text-right font-mono text-[13px] font-bold text-trace-green">≈ 0 BDT</td>
                </tr>
              </tbody>
            </table>
          </PanelBody>
        </Panel>
      </div>
    </div>
  )
}
