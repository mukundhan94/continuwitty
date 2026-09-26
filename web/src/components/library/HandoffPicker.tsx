import { useState } from 'react'
import { HandoffChoice } from './handoffStyles'
import { sourceKey } from './handoffText'
import type { HandoffSource } from '../../api/handoffs'
import { useMemoryList } from './useMemoryList'
import { useDocumentList } from './useDocumentList'
import { ErrorMessage, Field, Message, Panel, Row, Secondary, Stack } from './styles'

interface PickerProps { project: string; selected: HandoffSource[]; onToggle: (source: HandoffSource) => void }

function Choices({ items, selected, onToggle }: { items: HandoffSource[] } & Pick<PickerProps, 'selected' | 'onToggle'>) {
  const keys = new Set(selected.map(sourceKey))
  return <Stack>{items.map(item => <HandoffChoice key={sourceKey(item)}><input type="checkbox" checked={keys.has(sourceKey(item))} onChange={() => onToggle(item)} /><span>{item.title} <Message as="span">· {item.visibility}</Message></span></HandoffChoice>)}</Stack>
}
function Search({ onSearch, loading }: { onSearch: (value: string) => void; loading: boolean }) {
  const [query, setQuery] = useState('')
  return <form onSubmit={e => { e.preventDefault(); onSearch(query) }}><Row><Field>Find context<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></Field><button disabled={loading}>Search</button><Secondary type="button" disabled={loading} onClick={() => { setQuery(''); onSearch('') }}>Reset</Secondary></Row></form>
}
function Memories(props: PickerProps) {
  const state = useMemoryList(props.project)
  const items: HandoffSource[] = state.memories.map(item => ({ id: item.engram_id, kind: 'memory', title: item.title, visibility: item.visibility_scope }))
  return <Stack><Search onSearch={state.search} loading={state.loading} />
    {state.error && <ErrorMessage>{state.error} <Secondary onClick={() => state.search(state.query)}>Retry memories</Secondary></ErrorMessage>}
    <Choices {...props} items={items} />
    {state.loading && <Message role="status">Loading memories…</Message>}
    {!state.loading && !items.length && <Message>No memories found.</Message>}
    {state.more && <Secondary disabled={state.loading || Boolean(state.error)} onClick={state.loadMore}>Load more memories</Secondary>}
  </Stack>
}
function Documents(props: PickerProps) {
  const state = useDocumentList(props.project)
  const rows = state.query ? state.passages : state.documents
  const unique = new Map(rows.map(item => [item.document_id, item]))
  const items: HandoffSource[] = [...unique.values()].map(item => ({ id: item.document_id, kind: 'document', title: item.title, visibility: item.visibility_scope }))
  return <Stack><Search onSearch={state.search} loading={state.loading} />
    {state.error && <ErrorMessage>{state.error} <Secondary onClick={state.retry}>Retry documents</Secondary></ErrorMessage>}
    <Choices {...props} items={items} />
    {state.loading && <Message role="status">Loading documents…</Message>}
    {!state.loading && !items.length && <Message>No documents found.</Message>}
    {state.more && <Secondary disabled={state.loading || Boolean(state.error)} onClick={state.next}>Load more documents</Secondary>}
  </Stack>
}
export function HandoffPicker(props: PickerProps) {
  const [kind, setKind] = useState<'memory' | 'document'>('memory')
  return <Panel><Stack><h3>Choose reference material</h3><Message>Select up to 20 items. Searches show up to 50 matching memories or document passages.</Message>
    <Row><Secondary aria-pressed={kind === 'memory'} onClick={() => setKind('memory')}>Memories</Secondary><Secondary aria-pressed={kind === 'document'} onClick={() => setKind('document')}>Documents</Secondary></Row>
    {kind === 'memory' ? <Memories {...props} /> : <Documents {...props} />}
  </Stack></Panel>
}
