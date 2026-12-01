import { useEffect, useState } from 'react'
import { api, API_BASE_URL, type BackendHealth } from '../services/api'

export type BackendStatus = 'checking' | 'online' | 'offline'

/**
 * Probes the optional backend once on mount.
 *
 * The app never blocks on this: while the status is 'checking' or 'offline',
 * every feature still runs on the in-browser engine.
 */
export function useBackend() {
  const [status, setStatus] = useState<BackendStatus>('checking')
  const [health, setHealth] = useState<BackendHealth | null>(null)

  useEffect(() => {
    let cancelled = false
    api.health().then((result) => {
      if (cancelled) return
      setHealth(result)
      setStatus(result ? 'online' : 'offline')
    })
    return () => { cancelled = true }
  }, [])

  const recheck = async () => {
    setStatus('checking')
    const result = await api.health()
    setHealth(result)
    setStatus(result ? 'online' : 'offline')
  }

  return { status, health, recheck, baseUrl: API_BASE_URL }
}
