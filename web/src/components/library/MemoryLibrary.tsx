import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { EngramSummary, ProjectRecord, UserProfile } from '../../api/types'
import { MemoryArchive } from './MemoryArchive'
import { MemoryEditor } from './MemoryEditor'
import { MemoryReader } from './MemoryReader'
import { useMemoryList } from './useMemoryList'
import { Empty, ErrorMessage, Field, Heading, MemoryCard, MemoryGrid, Message, Row, Secondary } from './styles'

function MemoryCards({ memories, onOpen }: { memories: EngramSummary[]; onOpen: (id: string) => void }) {
  return <MemoryGrid>{memories.map(item => <MemoryCard key={item.engram_id} onClick={() => onOpen(item.engram_id)}>
    <h3>{item.title}</h3><p>{item.abstract || 'Open to read the full context.'}</p>
    <small>{item.visibility_scope === 'private' ? 'Private' : 'Project'} · {new Date(item.created_at).toLocaleDateString()}</small>
  </MemoryCard>)}</MemoryGrid>
}

function resultCount(state: ReturnType<typeof useMemoryList>) {
  if (state.query) return `Best matches for “${state.query}” (up to 50)`
  return `${state.memories.length} recent ${state.memories.length === 1 ? 'memory' : 'memories'}`
}

function LibraryResults({ state, onOpen, onCreate }: { state: ReturnType<typeof useMemoryList>; onOpen: (id: string) => void; onCreate: () => void }) {
  if (state.error) return <ErrorMessage>{state.error} <Secondary onClick={() => state.search(state.query)}>Try again</Secondary></ErrorMessage>
  if (state.loading && !state.memories.length) return <Message role="status">Loading memories…</Message>
  if (!state.memories.length && state.query) return <Empty><h3>No matching memories</h3><p>Try a different phrase or return to your recent memories.</p><Secondary onClick={() => state.search('')}>Show recent memories</Secondary></Empty>
  if (!state.memories.length) return <Empty><h3>A home for what matters</h3><p>Save a decision, a useful explanation, or project instructions. Your agents can find this context through MCP.</p><button onClick={onCreate}>Save your first memory</button></Empty>
  return <><Message>{resultCount(state)}</Message>
    <MemoryCards memories={state.memories} onOpen={onOpen} />
    {state.more && <Row><Secondary disabled={state.loading} onClick={state.loadMore}>{state.loading ? 'Loading…' : 'Load more memories'}</Secondary></Row>}
  </>
}

export function MemoryLibrary({ project, isAdmin = false, user, projects = [] }: { project: string; isAdmin?: boolean; user?: UserProfile; projects?: ProjectRecord[] }) {
  const navigate = useNavigate()
  const params = useParams()
  const state = useMemoryList(project)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(false)
  const [archived, setArchived] = useState(false)
  const open = (id: string) => navigate(`/app/engrams/${encodeURIComponent(id)}`)
  if (editing) return <MemoryEditor project={project} onClose={() => setEditing(false)} onSaved={id => { setEditing(false); state.search(''); open(id) }} />
  if (params.engramId) return <MemoryReader user={user} projects={projects} key={params.engramId} id={params.engramId} isAdmin={isAdmin} onChanged={() => state.search(state.query)} onBack={() => { state.search(''); navigate('/app/engrams') }} />
  if (archived) return <MemoryArchive project={project} onBack={() => { setArchived(false); state.search('') }} />
  return <>
    <Heading><div><h2>Memories</h2><p>Useful context, ready for your next agent.</p></div><Row>{isAdmin && <Secondary onClick={() => setArchived(true)}>Archived memories</Secondary>}<button onClick={() => setEditing(true)}>New memory</button></Row></Heading>
    <form onSubmit={event => { event.preventDefault(); state.search(search) }}><Row><Field style={{ flex: '1 1 280px' }}>Search memories<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a decision, topic, or instruction…" /></Field><button disabled={state.loading}>Search</button><Secondary type="button" onClick={() => { setSearch(''); state.search('') }} disabled={state.loading}>Reset</Secondary></Row></form>
    <LibraryResults state={state} onOpen={open} onCreate={() => setEditing(true)} />
  </>
}
