import { useEffect, useState } from 'react'
import { ingestFileDocument, ingestTextDocument, listProjectDocuments } from '../../api/ingestion'
import type { DocumentRecord } from '../../api/types'
import { describeError } from '../../utils/errors'
import { Empty, ErrorMessage, Field, Heading, MemoryGrid, Message, Panel, Row, Secondary, Stack } from './styles'

function useDocuments(project: string) {
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    listProjectDocuments(project).then(value => { if (active) setDocuments(value) }).catch(failure => { if (active) setError(describeError(failure)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [project, revision])
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; setBusy(true); setError(''); setNotice('')
    const options = { project_id: project, title: title.trim(), visibility_scope: 'private' as const, chunk_size_chars: 1800, chunk_overlap_chars: 200 }
    try {
      if (file) await ingestFileDocument({ ...options, file })
      else await ingestTextDocument({ ...options, text })
      setTitle(''); setText(''); setFile(null); form.reset(); setNotice('Document added. Your agents can now retrieve it.'); setRevision(value => value + 1)
    } catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  const refresh = () => { setError(''); setLoading(true); setRevision(value => value + 1) }
  return { documents, loading, error, title, text, file, busy, notice, setTitle, setText, setFile, upload, refresh }
}
function DocumentUpload({ state }: { state: ReturnType<typeof useDocuments> }) {
  const { title, text, file, busy, setTitle, setText, setFile, upload } = state
  return <Panel><form onSubmit={upload}><Stack><h3>Add a document</h3><Field>Title<input required value={title} disabled={busy} onChange={e => setTitle(e.target.value)} /></Field><Field>Upload a file<input type="file" disabled={busy} onChange={e => setFile(e.target.files?.[0] || null)} /></Field>{!file && <Field>Or paste text<textarea rows={5} value={text} disabled={busy} onChange={e => setText(e.target.value)} /></Field>}<Message>Documents are private by default. Extraction depends on the file types supported by your server.</Message><Row><button disabled={busy || !title.trim() || (!file && !text.trim())}>{busy ? 'Adding…' : 'Add document'}</button></Row></Stack></form></Panel>
}
export function DocumentsPage({ project }: { project: string }) {
  const state = useDocuments(project)
  const { documents, loading, error, notice, refresh } = state
  return <><Heading><div><h2>Documents</h2><p>Reference material your agents can search.</p></div><Secondary disabled={loading} onClick={refresh}>Refresh</Secondary></Heading>
    {error && <ErrorMessage>{error}</ErrorMessage>}{notice && <Message role="status">{notice}</Message>}
    <DocumentUpload state={state} />
    {loading && <Message role="status">Loading documents…</Message>}
    {!loading && !error && documents.length === 0 && <Empty><h3>No documents yet</h3><p>Add a specification, guide, or reference above.</p></Empty>}
    <MemoryGrid>{documents.map(document => <Panel key={document.document_id}><Stack><h3>{document.title}</h3><Message>{document.visibility_scope === 'private' ? 'Private' : 'Project'} · {document.source_type}</Message></Stack></Panel>)}</MemoryGrid>
    {documents.length === 200 && <Message>Showing the most recent 200 documents.</Message>}
  </>
}
