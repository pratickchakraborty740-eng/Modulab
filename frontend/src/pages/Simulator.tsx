import React, { useEffect, useMemo, useState } from 'react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout, PassFail } from '../components/UI/Readout'
import { Slider, Selector, Dropdown, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { ConstellationScope, ConstellationLegend } from '../components/Charts/ConstellationScope'
import { SignalTrace } from '../components/Charts/SignalTrace'
import { PassbandScope, SpectrumScope } from '../components/Charts/PassbandScope'
import { buildPassband, validateCarriers, type Carrier } from '../simulation/passband'
import { useSimulation } from '../state/SimulationContext'
import { runPipeline } from '../simulation/pipeline'
import { generateRandomBits } from '../simulations/simulationRunner'
import { ACTIVE_SCHEMES } from '../simulation/modulation/registry'
import { CHANNEL_REGISTRY, type ChannelId } from '../simulation/channel/registry'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import type { ModulationScheme } from '../types'

const SIM_BITS = 4000
const CARRIER_PRESETS = [5, 10, 25, 50]

export function Simulator() {
  const sim = useSimulation()

  // Carrier configuration
  const [carrierFreqKHz, setCarrierFreqKHz] = useState<number>(10)
  const [symbolRateKBd, setSymbolRateKBd] = useState<number>(1)
  const [showPassband, setShowPassband] = useState<boolean>(true)

  // Re-runs the chain whenever a control changes, so the displays always show
  // real output for the current settings rather than a cached picture.
  const result = useMemo(
    () => runPipeline(generateRandomBits(SIM_BITS, 24680), sim.scheme, sim.snrDb, 13579, 64, sim.channel),
    [sim.scheme, sim.snrDb, sim.channel]
  )

  const decision = useMemo(
    () => selectAdaptiveModulation({ snrDb: sim.snrDb, targetBer: sim.targetBer, channel: sim.channel }),
    [sim.snrDb, sim.targetBer, sim.channel]
  )

  useEffect(() => { sim.setLastRun(result) }, [result])

  const errorFlags = useMemo(() => {
    const k = result.txBits.length / result.symbolCount
    return Array.from({ length: result.symbolCount }, (_, s) => {
      for (let b = 0; b < k; b++) if (result.txBits[s * k + b] !== result.rxBits[s * k + b]) return true
      return false
    })
  }, [result])

  // Passband synthesis for configured carrier frequency
  const passband = useMemo(() => {
    if (!Number.isFinite(carrierFreqKHz) || carrierFreqKHz <= 0 || carrierFreqKHz < symbolRateKBd) return null
    const carriers: Carrier[] = [{ id: 'c1', frequencyKHz: carrierFreqKHz }]
    try {
      return {
        tx: buildPassband([result.txSymbols], carriers, symbolRateKBd),
        rx: buildPassband([result.rxSymbols], carriers, symbolRateKBd),
      }
    } catch {
      return null
    }
  }, [result.txSymbols, result.rxSymbols, carrierFreqKHz, symbolRateKBd])

  const channelInfo = useMemo(() => {
    switch (sim.channel) {
      case 'RAYLEIGH':
        return {
          title: 'How the Rayleigh fading channel works',
          steps: [
            'Flat Rayleigh fading envelope h = (x + jy)/√2 represents dense multipath scattering.',
            'Amplitude |h| fluctuates according to a Rayleigh distribution with random phase rotation.',
            'Received symbol is r = h·s + n, where n is complex Gaussian noise from SNR.',
            'Coherent MMSE equalization compensates channel fading: ŝ = h* / (|h|² + σ²) · r.',
            'Deep fades (|h| ≈ 0) amplify noise, causing characteristic error bursts and constellation dispersion.',
          ],
        }
      case 'RICIAN':
        return {
          title: 'How the Rician fading channel works',
          steps: [
            'Combines a strong Line-Of-Sight (LOS) path with scattered multipath components (K = 4).',
            'Channel coefficient: h = √(K/(K+1)) + √(1/(K+1))·(x + jy)/√2.',
            'Received symbol is r = h·s + n; channel is equalized using coherent MMSE detection.',
            'Less severe fading than Rayleigh due to the dominant stationary LOS component.',
            'Ideal for modeling microcellular, satellite, and open-air communications.',
          ],
        }
      case 'MULTIPATH':
        return {
          title: 'How the Multipath ISI channel works',
          steps: [
            '2-tap discrete multipath channel: direct path h0 = √0.8, delayed path h1 = √0.2·e^(jπ/4).',
            'Current symbol suffers Inter-Symbol Interference (ISI) from previous symbol: r[n] = h0·s[n] + h1·s[n-1] + n.',
            'Causes visible constellation point splitting into sub-clusters.',
            'Equalization reduces ISI, but residual distortion elevates the error rate.',
            'Demonstrates the physical need for equalization and pulse shaping in dispersive channels.',
          ],
        }
      case 'AWGN':
      default:
        return {
          title: 'How the AWGN channel works',
          steps: [
            'Each symbol is a complex value s = I + jQ.',
            'Noise power is set from SNR: σ² = 1 / (2 · 10^(SNR/10)) per dimension.',
            'An independent Gaussian sample is drawn for I and for Q.',
            'The received symbol is r = s + n.',
            'Ideal point positions never move — only received samples scatter.',
          ],
        }
    }
  }, [sim.channel])

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Instrument 02"
        title="Channel Simulator"
        description="Adjust the channel and watch its effect on real transmitted symbols. Noise power is derived from the SNR setting and applied sample by sample."
      />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Channel" title="Parameters" />
            <PanelBody className="space-y-5">
              <Slider label="SNR" value={sim.snrDb} min={0} max={30} step={0.5} unit=" dB" onChange={sim.setSnrDb} ticks={[0, 10, 20, 30]} />
              
              <Selector<ModulationScheme> label="Modulation" value={sim.scheme} onChange={sim.setScheme} columns={4}
                options={ACTIVE_SCHEMES.map((s) => ({ label: s.replace('-QAM', 'Q'), value: s }))} />
              
              <div>
                <Selector<ChannelId> label="Channel Model" value={sim.channel} onChange={sim.setChannel} columns={2}
                  options={CHANNEL_REGISTRY.map((c) => ({ label: c.label, value: c.id as ChannelId }))} />
                <div className="mt-2 border border-chassis-300 bg-chassis-100 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-500">
                  {CHANNEL_REGISTRY.find((c) => c.id === sim.channel)?.description}
                </div>
              </div>

              <Dropdown label="Target BER" value={String(sim.targetBer)} onChange={(v) => sim.setTargetBer(parseFloat(v))}
                options={[{ label: '1e-2', value: '0.01' }, { label: '1e-3', value: '0.001' }, { label: '1e-4', value: '0.0001' }]} />
              
              <RunButton variant="secondary" className="w-full" onClick={() =>
                sim.recordRun({
                  source: 'Channel Simulator', modulation: sim.scheme, snrDb: sim.snrDb, channel: sim.channel,
                  ber: result.ber, bitCount: result.totalBits, errorCount: result.errorBits,
                  targetBer: sim.targetBer, recommendation: decision.recommended, recommendationMet: decision.targetMet,
                })}>
                Log Snapshot to History
              </RunButton>
            </PanelBody>
          </Panel>

          {/* Carrier Frequency Configuration Panel */}
          <Panel>
            <PanelHeader label="Setup" title="Carrier Frequency"
              action={<span className="font-mono text-[10px] text-mark font-semibold">{carrierFreqKHz} kHz</span>} />
            <PanelBody className="space-y-4">
              <div>
                <label htmlFor="sim-carrier-freq" className="silk mb-1.5 block">Custom Carrier Frequency (kHz)</label>
                <div className="flex gap-2">
                  <input
                    id="sim-carrier-freq"
                    type="number"
                    min={1}
                    max={500}
                    step={0.5}
                    value={Number.isFinite(carrierFreqKHz) ? carrierFreqKHz : ''}
                    onChange={(e) => setCarrierFreqKHz(parseFloat(e.target.value) || 1)}
                    className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none focus:border-mark"
                  />
                  <span className="flex items-center font-mono text-[11px] text-ink-500 px-1">kHz</span>
                </div>
              </div>

              <div>
                <div className="silk mb-1.5">Carrier Presets</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {CARRIER_PRESETS.map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setCarrierFreqKHz(freq)}
                      className={`border px-2 py-1 font-mono text-[11px] transition-colors ${
                        carrierFreqKHz === freq
                          ? 'border-mark bg-mark/10 font-bold text-mark'
                          : 'border-chassis-300 bg-chassis-50 text-ink-600 hover:bg-chassis-100'
                      }`}
                    >
                      {freq}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="sim-symbol-rate" className="silk mb-1.5 block">Symbol Rate (kBd)</label>
                <input
                  id="sim-symbol-rate"
                  type="number"
                  min={0.1}
                  max={50}
                  step={0.1}
                  value={Number.isFinite(symbolRateKBd) ? symbolRateKBd : ''}
                  onChange={(e) => setSymbolRateKBd(parseFloat(e.target.value) || 0.1)}
                  className="w-full border border-chassis-300 bg-chassis-50 px-2.5 py-1.5 font-mono text-[12px] text-ink-900 outline-none focus:border-mark"
                />
              </div>

              <div className="flex items-center justify-between border-t border-chassis-300 pt-3">
                <span className="font-mono text-[11px] text-ink-500">
                  {carrierFreqKHz > 0 && symbolRateKBd > 0
                    ? `${(carrierFreqKHz / symbolRateKBd).toFixed(1)} cycles/symbol`
                    : 'Invalid settings'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassband(!showPassband)}
                  className="font-mono text-[11px] font-semibold text-mark hover:underline"
                >
                  {showPassband ? 'Hide Passband' : 'Show Passband'}
                </button>
              </div>
            </PanelBody>
          </Panel>

          <HowItWorks title={channelInfo.title} steps={channelInfo.steps} />
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Readout label="SNR" value={sim.snrDb.toFixed(1)} unit="dB" tone="cyan" size="lg" />
            <Readout label="Noise Variance" value={result.noiseVariance.toExponential(3)} />
            <Readout label="Measured BER" value={result.ber === 0 ? `< ${(1 / result.totalBits).toExponential(1)}` : result.ber.toExponential(3)} tone={result.ber <= sim.targetBer ? 'green' : 'red'} />
            <Readout label="Bit Errors" value={`${result.errorBits} / ${result.totalBits.toLocaleString()}`} tone={result.errorBits > 0 ? 'amber' : 'green'} />
          </div>

          <div className="flex flex-wrap items-center gap-3 border border-chassis-300 bg-chassis-50 px-4 py-2.5">
            <SourceTag kind="SIMULATED" />
            <span className="border border-mark/40 bg-mark/10 px-2 py-0.5 font-mono text-[10px] font-bold text-mark uppercase">{sim.channel}</span>
            <span className="font-mono text-[11px] text-ink-500">{SIM_BITS.toLocaleString()} bits per update · target {sim.targetBer.toExponential(0)}</span>
            <PassFail pass={result.ber <= sim.targetBer} />
            <span className="ml-auto font-mono text-[11px] text-ink-500">Adaptive suggests <b className="text-mark">{decision.recommended}</b></span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader label="Display" title={`Constellation Scattering (${sim.channel})`} />
              <PanelBody>
                <Screen label={`${sim.scheme} · ${sim.snrDb.toFixed(1)} dB · ${sim.channel}`}>
                  <ConstellationScope scheme={sim.scheme} received={result.rxSymbols} errorFlags={errorFlags} height={290} />
                </Screen>
                <div className="mt-2.5"><ConstellationLegend symbolCount={result.symbolCount} errorCount={errorFlags.filter(Boolean).length} /></div>
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader label="Display" title="Transmitted vs Received Signal" />
              <PanelBody>
                <Screen label="In-phase component">
                  <SignalTrace tx={result.txSymbols} rx={result.rxSymbols} height={290} windowSize={40} />
                </Screen>
                <div className="mt-2.5 flex gap-4 font-mono text-[10px] text-ink-500">
                  <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-green" /> Transmitted</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-amber" /> Received</span>
                </div>
              </PanelBody>
            </Panel>
          </div>

          {/* Passband Waveform and Spectrum Panel */}
          {showPassband && passband && (
            <Panel>
              <PanelHeader
                label="Passband Analysis"
                title={`Modulated Carrier Waveform & Spectrum (fc = ${carrierFreqKHz} kHz)`}
                action={<SourceTag kind="SIMULATED" />}
              />
              <PanelBody>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <div className="silk mb-1.5">Composite waveform · x(t) = I·cos(2πfct) − Q·sin(2πfct)</div>
                    <Screen label={`x(t) TX vs RX (${carrierFreqKHz} kHz)`}>
                      <PassbandScope tx={passband.tx} rx={passband.rx} />
                    </Screen>
                    <div className="mt-2 flex gap-4 font-mono text-[10px] text-ink-500">
                      <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-green" /> Transmitted carrier</span>
                      <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 bg-trace-amber" /> Received noisy carrier</span>
                    </div>
                  </div>
                  <div>
                    <div className="silk mb-1.5">Transmitted Spectrum</div>
                    <Screen label="|X(f)|">
                      <SpectrumScope tx={passband.tx} symbolRateKBd={symbolRateKBd} />
                    </Screen>
                    <div className="mt-2 font-mono text-[10px] text-ink-500">
                      Carrier center frequency at {carrierFreqKHz} kHz · {(carrierFreqKHz / symbolRateKBd).toFixed(1)} cycles/symbol
                    </div>
                  </div>
                </div>
              </PanelBody>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
