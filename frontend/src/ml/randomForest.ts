import { trainDecisionTree, predict, type Sample, type TreeNode, type TrainOptions } from './decisionTree'

/**
 * Random forest: bootstrap-aggregated decision trees with majority voting.
 * Confidence is the genuine vote fraction across trees.
 */
export interface Forest {
  trees: TreeNode[]
}

function bootstrap(samples: Sample[], seed: number): Sample[] {
  let s = seed
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  return Array.from({ length: samples.length }, () => samples[Math.floor(rand() * samples.length)])
}

export function trainRandomForest(samples: Sample[], treeCount = 12, options: TrainOptions = {}): Forest {
  const trees: TreeNode[] = []
  for (let t = 0; t < treeCount; t++) {
    trees.push(trainDecisionTree(bootstrap(samples, 7919 + t * 104729), { maxDepth: 6, ...options }))
  }
  return { trees }
}

export interface ForestPrediction {
  label: string
  confidence: number
  votes: Record<string, number>
  treeCount: number
}

export function forestPredict(forest: Forest, features: number[]): ForestPrediction {
  const votes: Record<string, number> = {}
  for (const tree of forest.trees) {
    const label = predict(tree, features).label
    votes[label] = (votes[label] ?? 0) + 1
  }
  let label = ''
  let best = -1
  for (const key in votes) if (votes[key] > best) { best = votes[key]; label = key }
  return { label, confidence: best / forest.trees.length, votes, treeCount: forest.trees.length }
}

export function forestEvaluate(forest: Forest, testSet: Sample[]): number {
  if (testSet.length === 0) return 0
  let correct = 0
  for (const s of testSet) if (forestPredict(forest, s.features).label === s.label) correct++
  return correct / testSet.length
}
