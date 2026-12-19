import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function Loading() {
  return <div className="loading">Loading…</div>
}

export function ErrorState({ text }) {
  return <div className="error-state">{text}</div>
}

export function Empty({ text, compact = false }) {
  return <div className={compact ? 'empty compact' : 'empty'}>{text}</div>
}

export function useQuery(query) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    let active = true
    Promise.resolve(query(supabase))
      .then(({ data: rows, error: requestError }) => {
        if (!active) return
        setError(requestError?.message || '')
        setData(rows || [])
        setLoading(false)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message)
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [])

  return { data, loading, error }
}
