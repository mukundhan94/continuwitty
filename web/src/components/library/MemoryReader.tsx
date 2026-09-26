import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { readMemory, type MemoryDetail } from '../../api/memories'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { MemorySharing } from './MemorySharing'
import { MemoryManagement, ArchivedMemory } from './MemoryManagement'
import { MemoryRevisionEditor } from './MemoryRevisionEditor'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Heading, Message, Reading, Row, Secondary } from './styles'

function useMemoryReader(id: string) {
  const [memory, setMemory] = useState<MemoryDetail | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    readMemory(id).then(value => { if (active) setMemory(value) }).catch(failure => { if (active) setError(describeError(failure)) })
    return () => { active = false }
  }, [id, revision])
  async function copy() {
    if (!memory) return
    try { await navigator.clipboard.writeText(memory.context_markdown || memory.detailed_summary_markdown); setNotice('Context copied. Paste it into your agent.') }
    catch { setNotice('Clipboard unavailable. Select and copy the text below.') }
  }
  return { memory, error, notice, copy, retry: () => { setMemory(null); setError(''); setRevision(value => value + 1) } }
}

function ReadingContent({ memory }: { memory: MemoryDetail }) {
  const text = memory.detailed_summary_markdown || memory.context_markdown || memory.compact_summary
  return <Reading><ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown></Reading>
}
export function MemoryReader({ id, onBack, isAdmin = false, onChanged = () => {}, user, projects = [] }: { id: string; onBack: () => void; isAdmin?: boolean; onChanged?: () => void; user?: UserProfile; projects?: ProjectRecord[] }) {
  const { memory, error, notice, copy, retry } = useMemoryReader(id)
  const [mode, setMode] = useState<'read' | 'edit' | 'archived'>('read')
  function refresh() { onChanged(); setMode('read'); retry() }
  if (mode === 'edit') return <MemoryRevisionEditor id={id} onClose={() => setMode('read')} onSaved={refresh} />
  if (mode === 'archived') return <ArchivedMemory id={id} onRestored={refresh} onBack={onBack} />
  return <>
    <Row><Secondary onClick={onBack}>← All memories</Secondary></Row>
    {error ? <div><ErrorMessage>{error}</ErrorMessage><Secondary onClick={retry}>Try again</Secondary></div> : null}
    {!memory && !error && <Message role="status">Opening memory…</Message>}
    {memory && <><Heading><div><h2>{memory.title}</h2><p>{memory.visibility_scope === 'private' ? 'Private memory' : 'Shared with project'}</p></div><button onClick={() => void copy()}>Copy context</button></Heading>
      {notice && <Message role="status">{notice}</Message>}
      {isAdmin && <MemoryManagement id={id} onEdit={() => setMode('edit')} onArchived={() => { onChanged(); setMode('archived') }} />}
      <MemorySharing key={memory.visibility_scope} memory={memory} user={user} projects={projects} onChanged={refresh} />
      <ReadingContent memory={memory} /></>}
  </>
}
