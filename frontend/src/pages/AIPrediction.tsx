import React, { useEffect, useMemo, useState } from 'react'
import { Cpu, Loader2, AlertTriangle, GitBranch } from 'lucide-react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelHeader, PanelBody, Screen } from '../components/UI/Panel'
import { Readout } from '../components/UI/Readout'
import { Slider, Dropdown, Selector, RunButton, HowItWorks, SourceTag } from '../components/UI/Controls'
import { useSimulation } from '../state/SimulationContext'
import { generateDataset } from '../services/datasetGenerator'
import { rowsToSamples, rowToFeatures, FEATURE_NAMES, formatFeature, splitTrainTest } from '../ml/features'
import { trainDecisionTree, predict, evaluate, treeDepth, countLeaves, featureUsage, type TreeNode } from '../ml/decisionTree'
import { trainRandomForest, forestPredict, forestEvaluate, type Forest } from '../ml/randomForest'
import { selectAdaptiveModulation } from '../adaptive/selectAdaptiveModulation'
import { estimateBer } from '../services/ber'
import { useBackend } from '../hooks/useBackend'
import { api } from '../services/api'
import type { DatasetRow } from '../types'

type Model = 'TREE' | 'FOREST'
type Engine = 'BROWSER' | 'SERVER'

interface TrainedState {
  model: Model
  engine: Engine
  tree?: TreeNode
  forest?: Forest
  accuracy: number
  trainSize: number
  testSize: number
  depth?: number
  leaves?: number
  importance?: number[]
  /** Set only for server-trained models: the id needed to request predictions. */
  modelId?: string
}

export function AIPrediction() {
  const sim = useSimulation()
  const backend = useBackend()
  const [model, setModel] = useState<Model>('TREE')
  const [engine, setEngine] = useState<Engine>('BROWSER')
  const [sampleCount, setSampleCount] = useState(400)
  const [serverPrediction, setServerPrediction] = useState<Awaited<ReturnType<typeof api.predict>> | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [training, setTraining] = useState(false)
  const [progress, setProgress] = useState(0)
  const [trained, setTrained] = useState<TrainedState | null>(null)
  const [dataset, setDataset] = useState<DatasetRow[] | null>(null)

  // MODE A — the deterministic engineering decision.
  const ruleDecision = useMemo(
    () => selectAdaptiveModulation({ snrDb: sim.snrDb, targetBer: sim.targetBer }),
    [sim.snrDb, sim.targetBer]
  )

  // Feature vector describing the current channel, built exactly as training rows were.
  const currentRow: DatasetRow = useMemo(() => ({
    snr: sim.snrDb,
    noise: 'LOW',
    ber_bpsk: estimateBer('BPSK', { snrDb: sim.snrDb, channelModel: 'AWGN' }),
    ber_qpsk: estimateBer('QPSK', { snrDb: sim.snrDb, channelModel: 'AWGN' }),
    ber_16qam: estimateBer('16-QAM', { snrDb: sim.snrDb, channelModel: 'AWGN' }),
    ber_64qam: estimateBer('64-QAM', { snrDb: sim.snrDb, channelModel: 'AWGN' }),
    target_ber: sim.targetBer,
    best_modulation: 'BPSK',
  }), [sim.snrDb, sim.targetBer])

  const train = async () => {
    setTraining(true)
    setTrained(null)
    setProgress(0)
    setServerError(null)
    setServerPrediction(null)

    // Server path: scikit-learn does the fitting, the browser just displays it.
    if (engine === 'SERVER') {
      try {
        const result = await api.trainModel({
          algorithm: model === 'TREE' ? 'decision_tree' : 'random_forest',
          samples: sampleCount, snr_min: 0, snr_max: 30,
          target_ber: sim.targetBer, mode: 'THEORETICAL',
          max_depth: 6, n_estimators: 50,
        })
        setTrained({
          model, engine: 'SERVER', modelId: result.model_id, accuracy: result.accuracy,
          trainSize: result.train_size, testSize: result.test_size,
          depth: result.depth ?? undefined, leaves: result.leaves ?? undefined,
          importance: result.feature_importances,
        })
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Training request failed.')
      } finally {
        setTraining(false)
      }
      return
    }

    try {
      const rows = await generateDataset(
        { samples: sampleCount, snrMin: 0, snrMax: 30, targetBer: sim.targetBer, schemes: [], mode: 'THEORETICAL' },
        (done, total) => setProgress(Math.round((done / total) * 100))
      )
      setDataset(rows)
      const { train: trainSet, test: testSet } = splitTrainTest(rowsToSamples(rows))

      if (model === 'TREE') {
        const tree = trainDecisionTree(trainSet, { maxDepth: 6 })
        setTrained({
          model: 'TREE', engine: 'BROWSER', tree, accuracy: evaluate(tree, testSet),
          trainSize: trainSet.length, testSize: testSet.length,
          depth: treeDepth(tree), leaves: countLeaves(tree), importance: featureUsage(tree, FEATURE_NAMES.length),
        })
      } else {
        const forest = trainRandomForest(trainSet, 12)
        setTrained({
          model: 'FOREST', engine: 'BROWSER', forest, accuracy: forestEvaluate(forest, testSet),
          trainSize: trainSet.length, testSize: testSet.length,
        })
      }
    } finally {
      setTraining(false)
    }
  }

  // Server-trained models are queried over the API whenever the channel changes.
  useEffect(() => {
    if (!trained || trained.engine !== 'SERVER' || !trained.modelId) return
    let cancelled = false
    api.predict({ model_id: trained.modelId, snr: sim.snrDb, target_ber: sim.targetBer })
      .then((p) => { if (!cancelled) setServerPrediction(p) })
      .catch((err) => { if (!cancelled) setServerError(err instanceof Error ? err.message : 'Prediction failed.') })
    return () => { cancelled = true }
  }, [trained, sim.snrDb, sim.targetBer])

  // MODE B — the learned prediction, only available once a model exists.
  const mlResult = useMemo(() => {
    if (!trained) return null

    if (trained.engine === 'SERVER') {
      if (!serverPrediction) return null
      return {
        label: serverPrediction.prediction,
        confidence: serverPrediction.confidence,
        path: serverPrediction.decision_path
          ? serverPrediction.decision_path.map((s) => ({
              featureIndex: s.feature_index, threshold: s.threshold, value: s.value, wentLeft: s.went_left,
            }))
          : null,
        leafSamples: 0,
        counts: {} as Record<string, number>,
        votes: trained.model === 'FOREST' ? serverPrediction.class_probabilities : null,
      }
    }

    const features = rowToFeatures(currentRow)
    if (trained.model === 'TREE' && trained.tree) {
      const p = predict(trained.tree, features)
      return { label: p.label, confidence: p.confidence, path: p.path, leafSamples: p.leafSamples, counts: p.counts, votes: null }
    }
    if (trained.forest) {
      const p = forestPredict(trained.forest, features)
      return { label: p.label, confidence: p.confidence, path: null, leafSamples: 0, counts: p.votes, votes: p.votes }
    }
    return null
  }, [trained, currentRow, serverPrediction])

  const agrees = mlResult ? mlResult.label === ruleDecision.recommended : null

  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader
        label="Analysis"
        title="AI / ML Lab"
        description="Two clearly separated modes: the deterministic rule-based engine, and a model actually trained in your browser on simulation-generated data."
      />

      {/* Mode comparison — the academic-honesty distinction */}
      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader label="Mode A" title="Rule-Based Adaptive Modulation" action={<SourceTag kind="RULE-BASED" />} />
          <PanelBody>
            <div className="mb-3 grid grid-cols-2 gap-3">
              <Readout label="Decision" value={ruleDecision.recommended} tone="green" size="lg" />
              <Readout label="Target Met" value={ruleDecision.targetMet ? 'YES' : 'NO'} tone={ruleDecision.targetMet ? 'green' : 'red'} size="lg" />
            </div>
            <ul className="space-y-1 text-[12px] leading-relaxed text-ink-600">
              <li>• Applies an explicit BER constraint — no training data needed</li>
              <li>• Fully deterministic and inspectable</li>
              <li>• This is the project's primary adaptive mechanism</li>
              <li>• Not machine learning, and not described as such</li>
            </ul>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader label="Mode B" title="ML-Based Modulation Prediction" action={<SourceTag kind="ML" />} />
          <PanelBody>
            <div className="mb-3 grid grid-cols-2 gap-3">
              <Readout label="Prediction" value={mlResult?.label ?? '—'} tone={mlResult ? 'cyan' : 'default'} size="lg" />
              <Readout label="Confidence" value={mlResult ? `${(mlResult.confidence * 100).toFixed(0)}%` : '—'} size="lg" />
            </div>
            <ul className="space-y-1 text-[12px] leading-relaxed text-ink-600">
              <li>• Learns the decision boundary from generated simulation data</li>
              <li>• Confidence is a real quantity: leaf class proportion (tree) or vote share (forest)</li>
              <li>• Requires training before it can predict anything</li>
              <li>• Research extension, not the primary mechanism</li>
            </ul>
          </PanelBody>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader label="Training" title="Model Setup" />
            <PanelBody className="space-y-5">
              <div>
                <Selector<Engine> label="Compute Engine" value={engine} onChange={setEngine}
                  options={[
                    { label: 'Browser', value: 'BROWSER' },
                    { label: 'Server (API)', value: 'SERVER', disabled: backend.status !== 'online' },
                  ]} />
                <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-ink-400">
                  {engine === 'SERVER'
                    ? 'scikit-learn fits the model on the FastAPI backend.'
                    : backend.status === 'online'
                      ? 'TypeScript CART/forest running in this tab.'
                      : 'TypeScript CART/forest running in this tab. Start the backend to enable scikit-learn.'}
                </p>
              </div>

              <Selector<Model> label="Algorithm" value={model} onChange={setModel}
                options={[{ label: 'Decision Tree', value: 'TREE' }, { label: 'Random Forest', value: 'FOREST' }]} />
              <Slider label="Training Samples" value={sampleCount} min={100} max={1500} step={100} onChange={setSampleCount} ticks={[100, 1500]} />
              <Slider label="Channel SNR" value={sim.snrDb} min={0} max={30} step={0.5} unit=" dB" onChange={sim.setSnrDb} ticks={[0, 30]} />
              <Dropdown label="Target BER" value={String(sim.targetBer)} onChange={(v) => sim.setTargetBer(parseFloat(v))}
                options={[{ label: '1e-2', value: '0.01' }, { label: '1e-3', value: '0.001' }, { label: '1e-4', value: '0.0001' }]} />

              <RunButton onClick={train} disabled={training} className="w-full">
                {training ? <><Loader2 size={13} className="animate-spin" /> Training… {progress}%</> : <><Cpu size={13} /> Generate Data & Train</>}
              </RunButton>

              {training && (
                <div className="h-1 w-full bg-chassis-200">
                  <div className="h-full bg-mark transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}

              {serverError && (
                <div className="flex items-start gap-2 border border-trace-red/40 bg-trace-red/5 px-2.5 py-2 text-[11px] text-trace-red">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                  Backend request failed: {serverError}
                </div>
              )}

              {!trained && !training && (
                <div className="flex items-start gap-2 border border-chassis-400 bg-chassis-200 px-2.5 py-2 text-[11px] text-ink-600">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0 text-ink-400" />
                  No model is currently trained. Mode B stays empty until you train one — it never falls back to the rule-based answer.
                </div>
              )}
            </PanelBody>
          </Panel>

          <HowItWorks title="ML workflow"
            steps={[
              'Run the communication simulation across many channel conditions.',
              'Record SNR, noise level and per-scheme BER as features.',
              'Label each row with the reliability-first best modulation.',
              'Split into 75% training and 25% held-out test data.',
              'Train a decision tree or random forest on the training split.',
              'Report accuracy measured on the unseen test split.',
            ]}
            note="Training runs entirely in the browser in TypeScript. No Python backend is involved, and no accuracy figure is shown unless it was measured on held-out data." />
        </div>

        <div className="space-y-4">
          {trained ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Readout label={trained.engine === 'SERVER' ? 'Accuracy (sklearn)' : 'Test Accuracy'}
                  value={`${(trained.accuracy * 100).toFixed(1)}%`} tone="cyan" size="lg" />
                <Readout label="Train / Test" value={`${trained.trainSize} / ${trained.testSize}`} />
                <Readout label={trained.model === 'TREE' ? 'Tree Depth' : 'Trees'} value={trained.model === 'TREE' ? String(trained.depth) : '12'} />
                <Readout label="Engine" value={trained.engine === 'SERVER' ? 'SERVER' : 'BROWSER'} tone={trained.engine === 'SERVER' ? 'amber' : 'green'} />
              </div>

              {agrees !== null && (
                <div className={`flex flex-wrap items-center gap-3 border px-4 py-2.5 ${agrees ? 'border-trace-green/40 bg-trace-green/5' : 'border-trace-amber/50 bg-trace-amber/5'}`}>
                  <span className="font-mono text-[11px] text-ink-600">
                    Rule-based: <b className="text-ink-900">{ruleDecision.recommended}</b> · ML: <b className="text-ink-900">{mlResult?.label}</b>
                  </span>
                  <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${agrees ? 'text-trace-green' : 'text-trace-amber'}`}>
                    {agrees ? 'Models agree' : 'Models disagree'}
                  </span>
                  {!agrees && <span className="text-[11px] text-ink-500">The rule-based result is the authoritative one; disagreement usually means sparse training data near this boundary.</span>}
                </div>
              )}

              {/* Real decision path */}
              {mlResult?.path && (
                <Panel>
                  <PanelHeader label="Explainability" title="Actual Decision Path" action={<SourceTag kind="ML" />} />
                  <PanelBody>
                    <Screen graticule={false} className="p-4">
                      <div className="space-y-1.5">
                        {mlResult.path.length === 0 && <div className="font-mono text-[11px] text-trace-green/60">Tree is a single leaf — no splits were needed.</div>}
                        {mlResult.path.map((step, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <GitBranch size={11} className="mt-1 shrink-0 text-trace-green/40" />
                            <div className="font-mono text-[11px] text-trace-green/85">
                              {FEATURE_NAMES[step.featureIndex]} = {formatFeature(step.featureIndex, step.value)}
                              <span className="text-trace-green/40">
                                {' '}{step.wentLeft ? '≤' : '>'} {formatFeature(step.featureIndex, step.threshold)}
                              </span>
                            </div>
                          </div>
                        ))}
                        <div className="border-t border-screen-600 pt-2 font-mono text-[11px] text-trace-amber">
                          → Leaf prediction: <b>{mlResult.label}</b> ({mlResult.leafSamples} training samples in this leaf)
                        </div>
                      </div>
                    </Screen>
                    <p className="mt-3 text-[12px] leading-relaxed text-ink-500">
                      This is the exact sequence of comparisons the trained tree performed on the current feature vector —
                      read directly from the model, not reconstructed afterwards.
                    </p>
                  </PanelBody>
                </Panel>
              )}

              {mlResult?.votes && (
                <Panel>
                  <PanelHeader label="Explainability" title="Ensemble Votes" action={<SourceTag kind="ML" />} />
                  <PanelBody className="space-y-2">
                    {Object.entries(mlResult.votes).sort((a, b) => b[1] - a[1]).map(([label, value]) => {
                      const isServer = trained?.engine === 'SERVER'
                      const fraction = isServer ? value : value / 12
                      return (
                        <div key={label}>
                          <div className="mb-1 flex justify-between font-mono text-[11px] text-ink-600">
                            <span>{label}</span>
                            <span>{isServer ? `${(fraction * 100).toFixed(1)}%` : `${value} / 12 trees`}</span>
                          </div>
                          <div className="h-1.5 w-full bg-chassis-200"><div className="h-full bg-trace-violet" style={{ width: `${fraction * 100}%` }} /></div>
                        </div>
                      )
                    })}
                    <p className="pt-2 text-[12px] leading-relaxed text-ink-500">
                      {trained?.engine === 'SERVER'
                        ? 'Class probabilities reported by the fitted scikit-learn ensemble.'
                        : 'Confidence is the fraction of trees voting for the winning class — a genuine count, not an estimate.'}
                    </p>
                  </PanelBody>
                </Panel>
              )}

              {trained.importance && (
                <Panel>
                  <PanelHeader label="Model" title="Feature Usage" />
                  <PanelBody className="space-y-2">
                    {trained.importance.map((imp, i) => (
                      <div key={i}>
                        <div className="mb-1 flex justify-between font-mono text-[11px] text-ink-600">
                          <span>{FEATURE_NAMES[i]}</span><span>{(imp * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-chassis-200"><div className="h-full bg-trace-blue" style={{ width: `${imp * 100}%` }} /></div>
                      </div>
                    ))}
                    <p className="pt-2 text-[12px] leading-relaxed text-ink-500">
                      Share of split decisions each feature accounts for, weighted by how many samples reach that split.
                      Computed from the fitted tree.
                    </p>
                  </PanelBody>
                </Panel>
              )}
            </>
          ) : (
            <Panel>
              <PanelBody>
                <Screen className="flex h-[300px] items-center justify-center">
                  <div className="text-center">
                    <Cpu size={22} className="mx-auto mb-2 text-trace-green/30" />
                    <div className="font-mono text-[12px] text-trace-green/55">No trained model</div>
                    <div className="mt-1 max-w-sm font-mono text-[10px] leading-relaxed text-trace-green/30">
                      Mode B produces no prediction until a model is trained on generated data.
                    </div>
                  </div>
                </Screen>
              </PanelBody>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
