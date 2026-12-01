import React, { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, Screen } from '../components/UI/Panel'
import { useSimulation } from '../state/SimulationContext'
import { usePageNavigate, type PageId } from '../navigation'
import type { ExperimentPreset } from '../experiments/experiments'

interface Topic {
  n: number
  id: string
  title: string
  body: string[]
  formula?: string
  visual?: React.ReactNode
  cta: { label: string; target: PageId; preset?: ExperimentPreset }
}

const Points = ({ points, caption }: { points: [number, number][]; caption: string }) => (
  <Screen graticule={false} className="p-3">
    <svg viewBox="-1.6 -1.6 3.2 3.2" className="h-28 w-full">
      <line x1="-1.5" y1="0" x2="1.5" y2="0" stroke="#3FD98B" strokeWidth="0.02" opacity="0.35" />
      <line x1="0" y1="-1.5" x2="0" y2="1.5" stroke="#3FD98B" strokeWidth="0.02" opacity="0.35" />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={-y} r="0.09" fill="#E0A03C" />)}
    </svg>
    <div className="mt-1 text-center font-mono text-[9px] uppercase tracking-[0.12em] text-trace-green/45">{caption}</div>
  </Screen>
)

const grid = (levels: number[]): [number, number][] => levels.flatMap((i) => levels.map((q) => [i, q] as [number, number]))

const TOPICS: Topic[] = [
  { n: 1, id: 'basics', title: 'Digital Communication Basics',
    body: ['A digital communication system sends information as discrete bits rather than a continuous waveform.',
      'Three blocks matter: the transmitter prepares and sends the signal, the channel carries it and adds impairments, and the receiver recovers the original bits. Everything in this platform simulates those three blocks in software.'],
    cta: { label: 'Open Modulation Lab', target: 'modlab' } },
  { n: 2, id: 'binary', title: 'Binary Data',
    body: ['All information here starts as a sequence of 0s and 1s.', 'The Modulation Lab lets you use a random sequence or type your own, so you can trace a short known pattern through the whole chain and see exactly which bits survive.'],
    cta: { label: 'Try a custom bit sequence', target: 'modlab' } },
  { n: 3, id: 'symbols', title: 'Symbols and Bit Grouping',
    body: ['A symbol is one transmitted signal state. Modulation groups bits into blocks and assigns each block to a symbol.',
      'With k bits per symbol, a stream of N bits becomes N/k symbols. This is why higher-order schemes finish sending the same data in fewer symbols.'],
    formula: 'Number of symbols = N bits / k bits-per-symbol',
    cta: { label: 'See the grouping trace', target: 'modlab' } },
  { n: 4, id: 'bpsk', title: 'BPSK',
    body: ['Binary phase shift keying puts one bit on each symbol using two opposite points: 0 maps to -1, 1 maps to +1.',
      'The two points are as far apart as the power budget allows, making BPSK the most noise-tolerant scheme here — and the slowest.'],
    visual: <Points points={[[-1, 0], [1, 0]]} caption="BPSK — 2 points, 1 bit/symbol" />,
    cta: { label: 'Open BPSK experiment', target: 'modlab', preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000 } } },
  { n: 5, id: 'qpsk', title: 'QPSK',
    body: ['QPSK carries two bits per symbol using four points, one per quadrant.',
      'Gray coding is used so neighbouring points differ by a single bit. A symbol mistaken for its neighbour then corrupts only one bit instead of two.'],
    visual: <Points points={[[0.7, 0.7], [-0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]]} caption="QPSK — 4 points, 2 bits/symbol" />,
    cta: { label: 'Open QPSK experiment', target: 'modlab', preset: { scheme: 'QPSK', snrDb: 10, bitCount: 1000 } } },
  { n: 6, id: 'qam', title: 'QAM — 16 and 64 Points',
    body: ['Quadrature amplitude modulation uses both amplitude and phase, placing points on a square grid.',
      '16-QAM carries four bits per symbol on a 4x4 grid; 64-QAM carries six on an 8x8 grid. Each step up packs points closer together at the same average power, so each step demands a cleaner channel.'],
    visual: <Points points={grid([-0.9, -0.3, 0.3, 0.9])} caption="16-QAM — 16 points, 4 bits/symbol" />,
    cta: { label: 'Open 16-QAM experiment', target: 'modlab', preset: { scheme: '16-QAM', snrDb: 18, bitCount: 4000 } } },
  { n: 7, id: 'snr', title: 'SNR — Signal-to-Noise Ratio',
    body: ['SNR compares signal power with noise power, expressed in decibels.',
      'An SNR of 20 dB means the signal is 100 times stronger than the noise. Every 10 dB is another factor of ten, which is why small dB changes move the error rate so sharply.'],
    formula: 'SNR (dB) = 10 · log₁₀(Signal Power / Noise Power)',
    cta: { label: 'Open Channel Simulator', target: 'simulator' } },
  { n: 8, id: 'awgn', title: 'AWGN',
    body: ['Additive white Gaussian noise is the standard baseline channel model. A random Gaussian value is added to every received sample.',
      '"White" means its power is spread evenly across frequency; "Gaussian" describes the bell-curve distribution of its amplitude. Because it is added, ideal symbol positions never move — only the received samples scatter.'],
    formula: 'r = s + n,  σ² = 1 / (2 · 10^(SNR/10))',
    cta: { label: 'Watch AWGN in action', target: 'simulator' } },
  { n: 9, id: 'ber', title: 'BER — Bit Error Rate',
    body: ['BER is the fraction of received bits that are wrong, and it is the headline reliability measure throughout this platform.',
      'Example: transmit 10,000 bits, receive 18 wrong, and the BER is 18/10,000 = 1.8 x 10⁻³. In this lab it is always counted from real transmitted and received bits, never assumed.'],
    formula: 'BER = Error Bits / Total Transmitted Bits',
    cta: { label: 'Measure BER', target: 'modlab' } },
  { n: 10, id: 'constellation', title: 'Constellation Diagrams',
    body: ['The horizontal axis shows the in-phase component and the vertical axis the quadrature component of each symbol.',
      'The receiver picks whichever ideal point is nearest, which divides the plane into decision regions. An error happens only when noise carries a sample across a boundary into a neighbouring region.'],
    cta: { label: 'Open Constellation Lab', target: 'constellation', preset: { scheme: '16-QAM', snrDb: 24 } } },
  { n: 11, id: 'efficiency', title: 'Spectral Efficiency',
    body: ['Spectral efficiency measures how many bits each symbol carries — 1 for BPSK, 2 for QPSK, 4 for 16-QAM, 6 for 64-QAM.',
      'Higher efficiency means more throughput in the same bandwidth, but it always costs noise margin. That tension is the entire reason adaptive modulation exists.'],
    cta: { label: 'Compare schemes', target: 'ber' } },
  { n: 12, id: 'adaptive', title: 'Adaptive Modulation',
    body: ['A fixed scheme is rarely the right choice: on a clean channel it wastes capacity, and on a poor channel it produces too many errors.',
      'Adaptive modulation measures the channel, checks every candidate against a target BER, discards the ones that fail, and picks the fastest of what remains. Reliability is the constraint; speed is optimised inside it.'],
    cta: { label: 'Open Adaptive Modulation', target: 'adaptive', preset: { targetBer: 1e-3, snrDb: 25 } } },
  { n: 13, id: 'ml', title: 'ML Extension',
    body: ['The adaptive engine is rule-based: it applies an explicit BER condition, which makes it deterministic and easy to defend.',
      'A machine-learning model can instead learn that decision boundary from simulation data. In the AI/ML Lab a decision tree or random forest is trained in the browser on generated rows, and its accuracy is reported on data it has not seen. The two modes are kept separate deliberately — a threshold rule is not machine learning.'],
    cta: { label: 'Open AI / ML Lab', target: 'ai' } },
]

export function Learn() {
  const sim = useSimulation()
  const onNavigate = usePageNavigate()
  const [open, setOpen] = useState<string | null>('basics')

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Coursework" title="Learn"
        description="A short course through the concepts this platform simulates. Each topic links straight to the instrument where you can try it." />

      <div className="mx-auto max-w-3xl space-y-2.5">
        {TOPICS.map((t) => {
          const isOpen = open === t.id
          return (
            <Panel key={t.id}>
              <button onClick={() => setOpen(isOpen ? null : t.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-chassis-400 bg-chassis-100 font-mono text-[10px] font-semibold text-ink-600">
                    {String(t.n).padStart(2, '0')}
                  </span>
                  <span className="font-cond text-[15px] font-semibold text-ink-900">{t.title}</span>
                </div>
                <ChevronDown size={15} className={`shrink-0 text-ink-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <PanelBody className="border-t border-chassis-300">
                  <div className="grid gap-4 md:grid-cols-[1fr_200px]">
                    <div className="space-y-2.5">
                      {t.body.map((p, i) => <p key={i} className="text-[13px] leading-relaxed text-ink-700">{p}</p>)}
                      {t.formula && (
                        <div className="border-l-2 border-mark bg-chassis-100 px-3 py-2 font-mono text-[12px] text-ink-900">{t.formula}</div>
                      )}
                      <button onClick={() => { if (t.cta.preset) sim.applyPreset(t.cta.preset); onNavigate(t.cta.target, t.cta.preset) }}
                        className="flex items-center gap-1.5 pt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-mark hover:underline">
                        {t.cta.label} <ArrowRight size={12} />
                      </button>
                    </div>
                    {t.visual && <div>{t.visual}</div>}
                  </div>
                </PanelBody>
              )}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
