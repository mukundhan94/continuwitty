import { useEffect, useState } from 'react'
import { listMemories, searchMemories } from '../../api/memories'
import type { EngramSummary } from '../../api/types'
import { describeError } from '../../utils/errors'

export function useMemoryList(project: string) {
  const [memories, setMemories] = useState<EngramSummary[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [offset, setOffset] = useState(0)
  const [more, setMore] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    const request = query ? searchMemories(project, query) : listMemories(project, offset)
    request.then(items => {
      if (!active) return
      setMemories(previous => offset === 0 ? items : [...previous, ...items]); setMore(!query && items.length === 48)
    }).catch(failure => { if (active) setError(describeError(failure)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [project, offset, revision, query])
  function search(value: string) {
    setLoading(true); setError(''); setMemories([]); setMore(false); setOffset(0); setQuery(value.trim()); setRevision(value => value + 1)
  }
  function loadMore() { setLoading(true); setError(''); setOffset(value => value + 48) }
  return { memories, query, loading, error, more, search, loadMore }
}
