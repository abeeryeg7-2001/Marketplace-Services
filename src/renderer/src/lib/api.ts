import { useCallback, useEffect, useRef, useState } from 'react'
import type { Api } from '@shared/types'

export const api: Api = window.api

/** Loads data, keeps the previous value while reloading (no flash), reloads when the main process says data changed. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], opts: { live?: boolean } = { live: true }) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const reload = useCallback(() => {
    const id = ++seq.current
    setLoading(true)
    fnRef
      .current()
      .then((d) => {
        if (id === seq.current) {
          setData(d)
          setError(null)
        }
      })
      .catch((e: unknown) => {
        if (id === seq.current) setError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (id === seq.current) setLoading(false)
      })
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reload, deps)
  useEffect(() => (opts.live === false ? undefined : api.on('data:changed', () => reload())), [reload, opts.live])
  return { data, error, loading, reload, setData }
}

export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}
