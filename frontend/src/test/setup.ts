import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.className = '' })

// jsdom lacks these browser APIs.
if (!window.matchMedia) {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
}
;(globalThis as any).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
HTMLCanvasElement.prototype.getContext = (() => null) as any

import { vi } from 'vitest'
import { tokenStore } from '../services/http'
afterEach(() => { tokenStore.set(null); vi.unstubAllGlobals() })
