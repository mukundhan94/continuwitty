import { useEffect, useState } from 'react'
import { getAdminEngram, updateAdminEngram } from '../../api/memoryAdmin'
import type { AdminEngramRecord } from '../../api/types'
import { ApiError } from '../../api/http'
import { describeError } from '../../utils/errors'
import { useDraftState } from './draftContext'
import { ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

export function MemoryRevisionEditor({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) {
  const [record, setRecord] = useState<AdminEngramRecord | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    getAdminEngram({ engram_id: id, include_deleted: false }).then(value => { if (active) setRecord(value) }).catch(failure => { if (active) setError(describeError(failure)) })
    return () => { active = false }
  }, [id, revision])
  if (record) return <RevisionForm record={record} onClose={onClose} onSaved={onSaved} />
  return <Panel><Heading><h2>Edit memory</h2></Heading>{error ? <><ErrorMessage>{error}</ErrorMessage><Secondary onClick={() => { setError(''); setRevision(value => value + 1) }}>Try again</Secondary></> : <Message role="status">Loading current version…</Message>}<Secondary onClick={onClose}>Cancel</Secondary></Panel>
}

function useRevisionForm(record: AdminEngramRecord, onSaved: () => void) {
  const [title, setTitle] = useState(record.title)
  const [summary, setSummary] = useState(record.abstract)
  const [body, setBody] = useState(record.detailed_summary_markdown)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setDirty = useDraftState()
  const dirty = title !== record.title || summary !== record.abstract || body !== record.detailed_summary_markdown
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      await updateAdminEngram({ engram_id: record.engram_id, payload: { title: title.trim(), abstract: summary.trim(), detailed_summary_markdown: body.trim(), expected_updated_at: record.updated_at } })
      onSaved()
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409 ? 'This memory changed while you were editing. Your draft is kept here. Copy your changes, then cancel and reopen Edit memory to load the latest version.' : describeError(failure))
    } finally { setBusy(false) }
  }
  return { title, summary, body, busy, error, dirty, setTitle, setSummary, setBody, save }
}

function RevisionForm({ record, onClose, onSaved }: { record: AdminEngramRecord; onClose: () => void; onSaved: () => void }) {
  const state = useRevisionForm(record, onSaved)
  function cancel() { if (!state.dirty || window.confirm('Discard your unsaved changes?')) onClose() }
  return <Panel><form onSubmit={state.save}><Stack>
    <Heading><h2>Edit memory</h2></Heading><Message>Changes update the context your agents retrieve. Visibility stays the same.</Message>
    <Field>Title<input autoFocus required maxLength={240} disabled={state.busy} value={state.title} onChange={e => state.setTitle(e.target.value)} /></Field>
    <Field>Summary<textarea aria-label="Summary" rows={3} disabled={state.busy} value={state.summary} onChange={e => state.setSummary(e.target.value)} /></Field>
    <Field>Content<textarea aria-label="Content" required rows={12} disabled={state.busy} value={state.body} onChange={e => state.setBody(e.target.value)} /></Field>
    {state.error && <ErrorMessage>{state.error}</ErrorMessage>}
    <Row><button disabled={state.busy || !state.dirty || !state.title.trim() || !state.body.trim()}>{state.busy ? 'Saving…' : 'Save changes'}</button><Secondary type="button" disabled={state.busy} onClick={cancel}>Cancel</Secondary></Row>
  </Stack></form></Panel>
}
