/**
 * A small CART decision-tree classifier, implemented from scratch so the ML mode
 * is genuinely trained in the browser rather than mocked.
 *
 * It performs exhaustive binary splits on numeric features using Gini impurity,
 * which is tractable here because the generated datasets are small (hundreds to
 * a few thousand rows) and the feature count is fixed.
 */

export interface Sample {
  features: number[]
  label: string
}

export type TreeNode =
  | { kind: 'leaf'; prediction: string; counts: Record<string, number>; samples: number; confidence: number; depth: number }
  | { kind: 'split'; featureIndex: number; threshold: number; left: TreeNode; right: TreeNode; samples: number; depth: number }

export interface TrainOptions {
  maxDepth?: number
  minSamplesSplit?: number
  minSamplesLeaf?: number
}

function classCounts(samples: Sample[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const s of samples) counts[s.label] = (counts[s.label] ?? 0) + 1
  return counts
}

function gini(samples: Sample[]): number {
  if (samples.length === 0) return 0
  const counts = classCounts(samples)
  let impurity = 1
  for (const key in counts) {
    const p = counts[key] / samples.length
    impurity -= p * p
  }
  return impurity
}

function makeLeaf(samples: Sample[], depth: number): TreeNode {
  const counts = classCounts(samples)
  let prediction = ''
  let best = -1
  for (const key in counts) {
    if (counts[key] > best) { best = counts[key]; prediction = key }
  }
  return {
    kind: 'leaf',
    prediction,
    counts,
    samples: samples.length,
    // Confidence is the actual proportion of the majority class in this leaf —
    // a real quantity from training data, not an invented number.
    confidence: samples.length > 0 ? best / samples.length : 0,
    depth,
  }
}

function build(samples: Sample[], depth: number, opts: Required<TrainOptions>): TreeNode {
  const counts = classCounts(samples)
  const pure = Object.keys(counts).length <= 1

  if (pure || depth >= opts.maxDepth || samples.length < opts.minSamplesSplit) {
    return makeLeaf(samples, depth)
  }

  const featureCount = samples[0].features.length
  const parentImpurity = gini(samples)
  let bestGain = 0
  let bestFeature = -1
  let bestThreshold = 0
  let bestLeft: Sample[] = []
  let bestRight: Sample[] = []

  for (let f = 0; f < featureCount; f++) {
    // Candidate thresholds: midpoints between consecutive distinct values.
    const values = Array.from(new Set(samples.map((s) => s.features[f]))).sort((a, b) => a - b)
    if (values.length < 2) continue

    for (let v = 0; v < values.length - 1; v++) {
      const threshold = (values[v] + values[v + 1]) / 2
      const left: Sample[] = []
      const right: Sample[] = []
      for (const s of samples) (s.features[f] <= threshold ? left : right).push(s)

      if (left.length < opts.minSamplesLeaf || right.length < opts.minSamplesLeaf) continue

      const weighted =
        (left.length / samples.length) * gini(left) + (right.length / samples.length) * gini(right)
      const gain = parentImpurity - weighted

      if (gain > bestGain) {
        bestGain = gain
        bestFeature = f
        bestThreshold = threshold
        bestLeft = left
        bestRight = right
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-9) return makeLeaf(samples, depth)

  return {
    kind: 'split',
    featureIndex: bestFeature,
    threshold: bestThreshold,
    left: build(bestLeft, depth + 1, opts),
    right: build(bestRight, depth + 1, opts),
    samples: samples.length,
    depth,
  }
}

export function trainDecisionTree(samples: Sample[], options: TrainOptions = {}): TreeNode {
  const opts: Required<TrainOptions> = {
    maxDepth: options.maxDepth ?? 6,
    minSamplesSplit: options.minSamplesSplit ?? 8,
    minSamplesLeaf: options.minSamplesLeaf ?? 3,
  }
  if (samples.length === 0) throw new Error('Cannot train on an empty dataset.')
  return build(samples, 0, opts)
}

export interface PathStep {
  featureIndex: number
  threshold: number
  value: number
  wentLeft: boolean
}

export interface Prediction {
  label: string
  confidence: number
  leafSamples: number
  path: PathStep[]
  counts: Record<string, number>
}

/** Classifies a feature vector and records the exact path taken through the tree. */
export function predict(tree: TreeNode, features: number[]): Prediction {
  const path: PathStep[] = []
  let node = tree

  while (node.kind === 'split') {
    const value = features[node.featureIndex]
    const wentLeft = value <= node.threshold
    path.push({ featureIndex: node.featureIndex, threshold: node.threshold, value, wentLeft })
    node = wentLeft ? node.left : node.right
  }

  return { label: node.prediction, confidence: node.confidence, leafSamples: node.samples, path, counts: node.counts }
}

/** Counts how many times each feature is used for a split, weighted by node size. */
export function featureUsage(tree: TreeNode, featureCount: number): number[] {
  const usage = new Array(featureCount).fill(0)
  const walk = (n: TreeNode) => {
    if (n.kind === 'split') {
      usage[n.featureIndex] += n.samples
      walk(n.left)
      walk(n.right)
    }
  }
  walk(tree)
  const total = usage.reduce((a, b) => a + b, 0)
  return total > 0 ? usage.map((u) => u / total) : usage
}

export function treeDepth(tree: TreeNode): number {
  return tree.kind === 'leaf' ? tree.depth : Math.max(treeDepth(tree.left), treeDepth(tree.right))
}

export function countLeaves(tree: TreeNode): number {
  return tree.kind === 'leaf' ? 1 : countLeaves(tree.left) + countLeaves(tree.right)
}

/** Holdout accuracy on samples the tree was not trained on. */
export function evaluate(tree: TreeNode, testSet: Sample[]): number {
  if (testSet.length === 0) return 0
  let correct = 0
  for (const s of testSet) if (predict(tree, s.features).label === s.label) correct++
  return correct / testSet.length
}
