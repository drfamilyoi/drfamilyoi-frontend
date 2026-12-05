import { useEffect, useReducer, useState } from 'react'

const LOADING = { loading: true }

export default function useOperationsResource(load, query, refresh) {
  const [attempt, retry] = useReducer((value) => value + 1, 0)
  const params = JSON.stringify(query.params)
  const key = `${params}|${query.version ?? 0}|${refresh}|${attempt}`
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    load(JSON.parse(params), controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, data, loadedAt: new Date() })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ key, error })
      },
    )
    return () => controller.abort()
  }, [load, params, key])

  return { ...(result?.key === key ? result : LOADING), retry }
}
