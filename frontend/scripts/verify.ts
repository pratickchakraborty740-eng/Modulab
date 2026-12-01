import { runPipeline } from '../src/simulation/pipeline'
import { measureBerAtSnr } from '../src/simulation/metrics/monteCarlo'
import { generateRandomBits } from '../src/simulations/simulationRunner'
import { selectAdaptiveModulation, buildAdaptationTimeline } from '../src/adaptive/selectAdaptiveModulation'
import { trainDecisionTree, predict, evaluate } from '../src/ml/decisionTree'
import { trainRandomForest, forestEvaluate } from '../src/ml/randomForest'
import { rowsToSamples, splitTrainTest, rowToFeatures } from '../src/ml/features'
import { generateDataset, datasetToCsv, datasetStats } from '../src/services/datasetGenerator'
import { ACTIVE_SCHEMES } from '../src/simulation/modulation/registry'
import type { ModulationScheme } from '../src/types'

const log = (...a: unknown[]) => console.log(...a)

async function main() {
  log('\n=== 1. PIPELINE: measured BER vs SNR ===')
  for (const scheme of ACTIVE_SCHEMES) {
    const row: string[] = []
    for (const snr of [5, 12, 20, 28]) {
      const r = runPipeline(generateRandomBits(60000, 42), scheme, snr, 7)
      row.push(`${snr}dB:${r.ber.toExponential(2)}`)
    }
    log(scheme.padEnd(7), row.join('  '))
  }

  log('\n=== 2. MONOTONICITY: BER must fall as SNR rises ===')
  for (const scheme of ACTIVE_SCHEMES) {
    const bers = [4, 8, 12, 16, 20].map((s) => measureBerAtSnr(scheme, s, 40000, 99).ber)
    const ok = bers.every((b, i) => i === 0 || b <= bers[i - 1] + 1e-9)
    log(scheme.padEnd(7), bers.map((b) => b.toExponential(1)).join(' > '), ok ? 'OK' : 'FAIL')
  }

  log('\n=== 3. ORDERING: higher order needs more SNR at fixed BER ===')
  const target = 1e-3
  for (const scheme of ACTIVE_SCHEMES) {
    let threshold = -1
    for (let snr = 0; snr <= 40; snr += 0.5) {
      const d = selectAdaptiveModulation({ snrDb: snr, targetBer: target })
      const c = d.candidates.find((x) => x.scheme === scheme)!
      if (c.pass) { threshold = snr; break }
    }
    log(scheme.padEnd(7), `meets 1e-3 at >= ${threshold} dB`)
  }

  log('\n=== 4. ADAPTIVE ENGINE: reliability before efficiency ===')
  for (const snr of [30, 24, 18, 12, 6, 2]) {
    const d = selectAdaptiveModulation({ snrDb: snr, targetBer: 1e-3 })
    const passing = d.candidates.filter((c) => c.pass).map((c) => c.scheme).join(',') || 'none'
    // Invariant: recommendation must be a passing scheme whenever any pass.
    const valid = d.candidates.filter((c) => c.pass)
    const invariantOk = valid.length === 0
      ? !d.targetMet
      : d.recommended === valid.reduce((a, b) => (b.spectralEfficiency > a.spectralEfficiency ? b : a)).scheme
    log(`${String(snr).padStart(2)}dB -> ${d.recommended.padEnd(7)} met=${d.targetMet ? 'Y' : 'N'} passing=[${passing}] invariant=${invariantOk ? 'OK' : 'FAIL'}`)
  }

  log('\n=== 5. EXPLANATION is generated, not hard-coded ===')
  const e1 = selectAdaptiveModulation({ snrDb: 22, targetBer: 1e-3 }).explanation
  const e2 = selectAdaptiveModulation({ snrDb: 9, targetBer: 1e-2 }).explanation
  log('A:', e1.slice(0, 110) + '…')
  log('B:', e2.slice(0, 110) + '…')
  log('distinct:', e1 !== e2 ? 'OK' : 'FAIL')

  log('\n=== 6. TIMELINE ===')
  for (const r of buildAdaptationTimeline([25, 20, 15, 10, 5], 1e-3)) {
    log(`${String(r.snrDb).padStart(2)}dB -> ${r.selected.padEnd(7)} BER=${r.ber.toExponential(1)} met=${r.targetMet ? 'Y' : 'N'} | ${r.reason}`)
  }

  log('\n=== 7. DATASET + CSV ===')
  const rows = await generateDataset({ samples: 400, snrMin: 0, snrMax: 30, targetBer: 1e-3, schemes: [], mode: 'THEORETICAL' })
  const stats = datasetStats(rows, 'THEORETICAL')
  log('rows:', stats.rows, 'labels:', JSON.stringify(stats.labelCounts))
  const csv = datasetToCsv(rows)
  log('csv header:', csv.split('\n')[0])
  log('csv line 1:', csv.split('\n')[1])

  log('\n=== 8. ML: real training + held-out accuracy ===')
  const { train, test } = splitTrainTest(rowsToSamples(rows))
  const tree = trainDecisionTree(train, { maxDepth: 6 })
  log('decision tree  train=', train.length, 'test=', test.length, 'accuracy=', (evaluate(tree, test) * 100).toFixed(1) + '%')
  const forest = trainRandomForest(train, 12)
  log('random forest  accuracy=', (forestEvaluate(forest, test) * 100).toFixed(1) + '%')

  log('\n=== 9. ML decision path is real ===')
  const probe = rows[0]
  const p = predict(tree, rowToFeatures(probe))
  log('probe snr=', probe.snr.toFixed(1), 'true label=', probe.best_modulation, 'predicted=', p.label, 'conf=', (p.confidence * 100).toFixed(0) + '%')
  log('path length:', p.path.length, 'steps (leaf samples:', p.leafSamples + ')')

  log('\n=== 10. SIMULATED vs THEORETICAL adaptive agreement ===')
  for (const snr of [10, 16, 22]) {
    const a = selectAdaptiveModulation({ snrDb: snr, targetBer: 1e-2, berSource: 'THEORETICAL' })
    const b = selectAdaptiveModulation({ snrDb: snr, targetBer: 1e-2, berSource: 'SIMULATED', bitsPerCandidate: 40000 })
    log(`${snr}dB theory=${a.recommended.padEnd(7)} sim=${b.recommended.padEnd(7)} ${a.recommended === b.recommended ? 'AGREE' : 'differ'}`)
  }
}
main()
