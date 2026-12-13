import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { readDocument, type DocumentDetail } from '../../api/ingestion'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

const DocumentText = styled.div`white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.8;`
function useDocumentReader(id: string) {
  const [detail, setDetail] = useState<DocumentDetail | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    readDocument(id).then(value => { if (active) setDetail(value) }).catch(failure => { if (active) setError(describeError(failure)) })
    return () => { active = false }
  }, [id, revision])
  async function copy() {
    if (!detail) return
    try { await navigator.clipboard.writeText(detail.content_text); setNotice('Document text copied.') }
    catch { setNotice('Clipboard unavailable. Select and copy the document text below.') }
  }
  return { detail, error, notice, copy, retry: () => { setError(''); setRevision(value => value + 1) } }
}
export function DocumentReader({ id, onBack }: { id: string; onBack: () => void }) {
  const state = useDocumentReader(id)
  return <Stack><Row><Secondary onClick={onBack}>← All documents</Secondary></Row>
    {state.error && <ErrorMessage>{state.error} <Secondary onClick={state.retry}>Try again</Secondary></ErrorMessage>}
    {!state.detail && !state.error && <Message role="status">Opening document…</Message>}
    {state.notice && <Message role="status">{state.notice}</Message>}
    {state.detail && <DocumentContent detail={state.detail} onCopy={() => void state.copy()} />}
  </Stack>
}
function DocumentContent({ detail, onCopy }: { detail: DocumentDetail; onCopy: () => void }) {
  const record = detail.document
  return <><Heading><div><h2>{record.title}</h2><p>{record.visibility_scope === 'private' ? 'Private document' : 'Shared with project'} · {record.project_id}</p></div><button onClick={onCopy}>Copy document text</button></Heading>
    <Message>{record.source_name || 'Pasted text'} · {record.chunk_count} indexed passages · Added {new Date(record.created_at).toLocaleDateString()}</Message>
    <Message>This is the stored text used for retrieval. File formatting may differ from the original.</Message>
    <Panel><DocumentText>{detail.content_text}</DocumentText></Panel>
  </>
}
