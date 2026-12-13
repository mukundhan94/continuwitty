import { useEffect, useState } from 'react'
import { ingestFileDocument, ingestTextDocument } from '../../api/ingestion'
import { describeError } from '../../utils/errors'
import { useDraftState } from './draftContext'
import { ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

function useDocumentEditor(project: string, onSaved: (id: string) => void) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dirty = Boolean(title || text || file)
  const setDirty = useDraftState()
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    const options = { project_id: project, title: title.trim(), visibility_scope: 'private' as const, chunk_size_chars: 1800, chunk_overlap_chars: 200 }
    try {
      const record = file ? await ingestFileDocument({ ...options, file }) : await ingestTextDocument({ ...options, text: text.trim() })
      onSaved(record.document_id)
    } catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  function selectFile(value: File | null) { setFile(value); if (value && !title) setTitle(value.name) }
  return { title, text, file, busy, error, dirty, setTitle, setText, selectFile, save }
}
export function DocumentEditor({ project, onSaved, onClose }: { project: string; onSaved: (id: string) => void; onClose: () => void }) {
  const state = useDocumentEditor(project, onSaved)
  function cancel() { if (!state.dirty || window.confirm('Discard this unsaved document?')) onClose() }
  return <Panel><form onSubmit={state.save}><Stack><Heading><h2>Add a document</h2></Heading>
    <Message>Upload UTF-8 text, Markdown, CSV, JSON, or XML, or paste text below. New documents are private.</Message>
    <Field>Title<input autoFocus required value={state.title} disabled={state.busy} onChange={e => state.setTitle(e.target.value)} /></Field>
    <Field>Upload a file<input type="file" accept="text/*,.txt,.md,.csv,.json,.xml,application/json,application/xml" disabled={state.busy} onChange={e => state.selectFile(e.target.files?.[0] || null)} /></Field>
    {!state.file && <Field>Or paste text<textarea aria-label="Or paste text" required rows={12} value={state.text} disabled={state.busy} onChange={e => state.setText(e.target.value)} /></Field>}
    {state.error && <ErrorMessage>{state.error}</ErrorMessage>}
    <Row><button disabled={!canSaveDocument(state)}>{state.busy ? 'Adding…' : 'Add document'}</button><Secondary type="button" disabled={state.busy} onClick={cancel}>Cancel</Secondary></Row>
  </Stack></form></Panel>
}

function canSaveDocument(state: ReturnType<typeof useDocumentEditor>) {
  return !state.busy && Boolean(state.title.trim()) && Boolean(state.file || state.text.trim())
}
