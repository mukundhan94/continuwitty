import { useEffect, useState } from 'react'
import { listProjectDocuments, searchDocumentPassages, type DocumentPassage } from '../../api/ingestion'
import type { DocumentRecord } from '../../api/types'
import { describeError } from '../../utils/errors'

export function useDocumentList(project: string) {
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [passages, setPassages] = useState<DocumentPassage[]>([])
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    async function load() {
      try {
        if (query) {
          const rows = await searchDocumentPassages(project, query)
          if (active) setPassages(rows)
        } else {
          const rows = await listProjectDocuments(project, offset, 48)
          if (active) { setDocuments(previous => offset ? [...previous, ...rows] : rows); setMore(rows.length === 48) }
        }
      } catch (failure) { if (active) setError(describeError(failure)) }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [project, query, offset, revision])
  function search(value: string) {
    setDocuments([]); setPassages([]); setMore(false); setOffset(0); setQuery(value.trim()); setError(''); setLoading(true); setRevision(value => value + 1)
  }
  function next() { setLoading(true); setError(''); setOffset(value => value + 48) }
  function retry() { setLoading(true); setError(''); setRevision(value => value + 1) }
  return { documents, passages, query, more, loading, error, search, next, retry }
}
