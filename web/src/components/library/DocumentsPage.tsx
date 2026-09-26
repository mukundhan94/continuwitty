import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DocumentEditor } from './DocumentEditor'
import { DocumentReader } from './DocumentReader'
import { useDocumentList } from './useDocumentList'
import { Empty, ErrorMessage, Field, Heading, MemoryCard, MemoryGrid, Message, Row, Secondary, Stack } from './styles'

export function DocumentsPage({ project }: { project: string }) {
  const state = useDocumentList(project)
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const documentID = params.get('document')
  const open = (id: string) => setParams({ document: id })
  if (editing) return <DocumentEditor project={project} onClose={() => setEditing(false)} onSaved={id => { setEditing(false); state.search(''); open(id) }} />
  if (documentID) return <DocumentReader key={documentID} id={documentID} onBack={() => setParams({})} />
  return <><Heading><div><h2>Documents</h2><p>Reference material your agents can search.</p></div><button onClick={() => setEditing(true)}>Add a document</button></Heading>
    <form onSubmit={event => { event.preventDefault(); state.search(search) }}><Row><Field style={{ flex: '1 1 280px' }}>Search document content<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Find an instruction or reference…" /></Field><button disabled={state.loading}>Search</button><Secondary type="button" disabled={state.loading} onClick={() => { setSearch(''); state.search('') }}>Reset</Secondary></Row></form>
    <DocumentResults state={state} onOpen={open} />
  </>
}
function DocumentResults({ state, onOpen }: { state: ReturnType<typeof useDocumentList>; onOpen: (id: string) => void }) {
  if (state.error) return <ErrorMessage>{state.error} <Secondary onClick={state.retry}>Try again</Secondary></ErrorMessage>
  if (state.loading && !state.documents.length) return <Message role="status">Loading documents…</Message>
  if (state.query) return <PassageResults state={state} onOpen={onOpen} />
  if (!state.documents.length) return <Empty><h3>No documents yet</h3><p>Add a specification, guide, or reference to start building your library.</p></Empty>
  return <><Message>{state.documents.length} documents loaded</Message><MemoryGrid>{state.documents.map(record => <MemoryCard key={record.document_id} onClick={() => onOpen(record.document_id)}><h3>{record.title}</h3><p>{record.source_name || 'Pasted text'}</p><small>{record.visibility_scope === 'private' ? 'Private' : 'Project'} · {record.chunk_count} indexed passages</small></MemoryCard>)}</MemoryGrid>
    {state.more && <Row><Secondary disabled={state.loading} onClick={state.next}>{state.loading ? 'Loading…' : 'Load more documents'}</Secondary></Row>}
  </>
}
function PassageResults({ state, onOpen }: { state: ReturnType<typeof useDocumentList>; onOpen: (id: string) => void }) {
  if (!state.passages.length) return <Empty><h3>No matching passages</h3><p>Try another phrase or reset to browse your documents.</p></Empty>
  return <Stack><Message>Most relevant passages for “{state.query}” (up to 50). Open a result to read the full document.</Message><MemoryGrid>{state.passages.map(passage => <MemoryCard key={passage.chunk_id} onClick={() => onOpen(passage.document_id)}><h3>{passage.title}</h3><p>{passage.snippet}</p><small>Passage {passage.chunk_index + 1}</small></MemoryCard>)}</MemoryGrid></Stack>
}
