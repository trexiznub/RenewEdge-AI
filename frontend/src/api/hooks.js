import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './client'
import { useData } from './DataContext'

/** GET an endpoint and keep it fresh. Refetches when `params` change or the client's data changes. */
export function useApi(path, params, { enabled = true } = {}) {
  const { version } = useData()
  const [state, setState] = useState({ data: null, loading: enabled, error: null })
  const key = JSON.stringify(params || {})
  const tick = useRef(0)
  const [manual, setManual] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    const ctrl = new AbortController()
    const id = ++tick.current
    setState((s) => ({ data: s.data, loading: true, error: null }))
    api.get(path, params, ctrl.signal)
      .then((data) => id === tick.current && setState({ data, loading: false, error: null }))
      .catch((error) => error.name !== 'AbortError' && id === tick.current && setState((s) => ({ data: s.data, loading: false, error })))
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key, version, manual, enabled])

  const reload = useCallback(() => setManual((m) => m + 1), [])
  return { ...state, reload }
}
