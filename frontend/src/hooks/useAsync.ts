import { useCallback, useEffect, useRef, useState } from 'react'

/** Runs an async loader on mount and whenever `deps` change; exposes loading / error / reload. */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)

  const run = useCallback(() => {
    const id = ++seq.current
    setLoading(true)
    loader()
      .then((d) => { if (id === seq.current) { setData(d); setError(null) } })
      .catch((e) => { if (id === seq.current) setError(e instanceof Error ? e.message : 'Request failed.') })
      .finally(() => { if (id === seq.current) setLoading(false) })
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { run(); return () => { seq.current++ } }, [run])
  return { data, error, loading, reload: run }
}
