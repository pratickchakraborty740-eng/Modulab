import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ModulationScheme } from './types'
import type { ExperimentPreset } from './experiments/experiments'

/** Logical page ids used by Learn / Virtual Lab call-to-actions. The URL for each lives in ROUTES. */
export type PageId =
  | 'home' | 'dashboard' | 'learn' | 'modlab' | 'simulator' | 'constellation' | 'ber' | 'adaptive'
  | 'virtuallab' | 'ai' | 'dataset' | 'quiz' | 'history' | 'reports' | 'about'

export const ROUTES: Record<PageId, string> = {
  home: '/', dashboard: '/dashboard', learn: '/learn', modlab: '/modulation-lab', simulator: '/channel-simulator',
  constellation: '/constellation-lab', ber: '/ber-analysis', adaptive: '/adaptive-modulation', virtuallab: '/virtual-lab',
  ai: '/ai-ml-lab', dataset: '/dataset-generator', quiz: '/quiz', history: '/history', reports: '/reports', about: '/about',
}

// ---- modulation scheme <-> URL slug ------------------------------------------------------------
const SLUGS: Record<ModulationScheme, string> = { BPSK: 'bpsk', QPSK: 'qpsk', '16-QAM': '16-qam', '64-QAM': '64-qam' }
export const schemeToSlug = (s: ModulationScheme): string => SLUGS[s]
export function slugToScheme(slug: string | undefined): ModulationScheme | null {
  const hit = (Object.entries(SLUGS) as [ModulationScheme, string][]).find(([, v]) => v === (slug ?? '').toLowerCase())
  return hit ? hit[0] : null
}
/** Virtual-lab experiment that corresponds to each scheme's lab page (exp1..exp4). */
export const SCHEME_EXPERIMENT: Record<ModulationScheme, string> = { BPSK: 'exp1', QPSK: 'exp2', '16-QAM': 'exp3', '64-QAM': 'exp4' }

/** Resolves a page id (+ optional preset) to a URL; a preset with a scheme deep-links to that scheme's lab route. */
export function pathFor(target: PageId, preset?: ExperimentPreset): string {
  if (target === 'modlab' && preset?.scheme) return `${ROUTES.modlab}/${schemeToSlug(preset.scheme)}`
  return ROUTES[target]
}

export function usePageNavigate() {
  const navigate = useNavigate()
  return useCallback((target: PageId, preset?: ExperimentPreset) => navigate(pathFor(target, preset)), [navigate])
}

export interface NavLinkItem {
  to: string
  label: string
  end?: boolean
  auth?: boolean
  category?: 'academic' | 'engineering' | 'general'
}

export const MAIN_NAV: NavLinkItem[] = [
  { to: '/', label: 'Home', end: true, category: 'general' },
  { to: '/how-it-works', label: 'How It Works', category: 'general' },
  { to: '/modulation-lab', label: 'Modulation Lab', auth: true, category: 'engineering' },
  { to: '/adaptive-modulation', label: 'Adaptive Modulation', auth: true, category: 'engineering' },
  { to: '/virtual-lab', label: 'Virtual Lab', auth: true, category: 'academic' },
]

export const MORE_NAV: NavLinkItem[] = [
  { to: '/quiz', label: 'Quiz', auth: true, category: 'academic' },
  { to: '/reports', label: 'Reports', auth: true, category: 'academic' },
  { to: '/channel-simulator', label: 'Channel Simulator', auth: true, category: 'engineering' },
  { to: '/constellation-lab', label: 'Constellation Lab', auth: true, category: 'engineering' },
  { to: '/ber-analysis', label: 'BER Analysis', auth: true, category: 'engineering' },
  { to: '/ai-ml-lab', label: 'AI / ML Lab', auth: true, category: 'engineering' },
  { to: '/dataset-generator', label: 'Dataset Generator', auth: true, category: 'engineering' },
  { to: '/learn', label: 'Learn', auth: true, category: 'general' },
  { to: '/history', label: 'Simulation History', auth: true, category: 'general' },
  { to: '/about', label: 'About', category: 'general' },
]
