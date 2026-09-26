import { useEffect, useState } from 'react'
import { listAdminEngrams } from '../../api/memoryAdmin'
import type { AdminEngramRecord } from '../../api/types'
import { describeError } from '../../utils/errors'
import { RestoreMemory } from './MemoryManagement'
import { Empty, ErrorMessage, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

function useArchivedMemories(project: string) {
  const [records, setRecords] = useState<AdminEngramRecord[]>([])
  const [offset, setOffset] = useState(0)
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    listAdminEngrams({ project_id: project, include_deleted: true, limit: 100, offset }).then(page => {
      if (!active) return
      setRecords(previous => offset ? [...previous, ...page.filter(item => item.deleted_at)] : page.filter(item => item.deleted_at))
      setMore(page.length === 100)
    }).catch(failure => { if (active) setError(describeError(failure)) }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [project, offset, revision])
  return { records, more, busy, error, remove: (id: string) => setRecords(items => items.filter(item => item.engram_id !== id)), next: () => { setBusy(true); setError(''); setOffset(value => value + 100) }, retry: () => { setBusy(true); setError(''); setRevision(value => value + 1) } }
}

export function MemoryArchive({ project, onBack }: { project: string; onBack: () => void }) {
  const state = useArchivedMemories(project)
  const [notice, setNotice] = useState('')
  return <Stack><Row><Secondary onClick={onBack}>← All memories</Secondary></Row>
    <Heading><div><h2>Archived memories</h2><p>Hidden from agents and search. Restore a memory to make it available again.</p></div></Heading>
    {notice && <Message role="status">{notice}</Message>}
    {state.records.map(item => <Panel key={item.engram_id}><h3>{item.title}</h3><p>{item.abstract}</p><RestoreMemory id={item.engram_id} onRestored={() => { state.remove(item.engram_id); setNotice(`Restored “${item.title}”.`) }} /></Panel>)}
    <ArchiveStatus state={state} />
  </Stack>
}
function ArchiveStatus({ state }: { state: ReturnType<typeof useArchivedMemories> }) {
  if (state.error) return <ErrorMessage>{state.error} <Secondary onClick={state.retry}>Try again</Secondary></ErrorMessage>
  if (state.busy) return <Message role="status">Checking archived memories…</Message>
  return <>{!state.records.length && <Empty><h3>No archived memories found</h3>{state.more && <p>Continue checking older memories below.</p>}</Empty>}{state.more && <Secondary onClick={state.next}>Check older memories</Secondary>}</>
}
