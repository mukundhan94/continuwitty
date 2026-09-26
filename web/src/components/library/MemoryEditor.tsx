import { useEffect, useState } from 'react'
import { useDraftState } from './draftContext'
import { saveMemory } from '../../api/memories'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

function useMemoryEditor({ project, onClose, onSaved }: { project: string; onClose: () => void; onSaved: (id: string) => void }) {
  const setDirty = useDraftState()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { setDirty(Boolean(title || body)); return () => setDirty(false) }, [title, body, setDirty])
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (title || body) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [title, body])
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { const result = await saveMemory(project, title.trim(), body.trim()); onSaved(result.engram_id) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  function cancel() { if ((!title && !body) || window.confirm('Discard this unsaved memory?')) onClose() }
  return { title, body, busy, error, setTitle, setBody, save, cancel }
}

export function MemoryEditor(props: { project: string; onClose: () => void; onSaved: (id: string) => void }) {
  const { title, body, busy, error, setTitle, setBody, save, cancel } = useMemoryEditor(props)
  return <Panel><form onSubmit={save}><Stack>
    <Heading><h2>New memory</h2></Heading>
    <Message>Save decisions, instructions, or context your agents should remember. New memories are saved privately in this project.</Message>
    <Field>Title<input autoFocus required maxLength={240} value={title} disabled={busy} onChange={e => setTitle(e.target.value)} placeholder="What should your agents remember?" /></Field>
    <Field>Content<textarea required rows={12} value={body} disabled={busy} onChange={e => setBody(e.target.value)} placeholder="Write or paste context. Markdown is supported." /></Field>
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <Row><button disabled={busy || !title.trim() || !body.trim()}>{busy ? 'Saving…' : 'Save memory'}</button><Secondary type="button" disabled={busy} onClick={cancel}>Cancel</Secondary></Row>
  </Stack></form></Panel>
}
