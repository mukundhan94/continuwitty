import { useState } from 'react'
import { deleteAdminEngram, restoreAdminEngram } from '../../api/memoryAdmin'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Message, Panel, Row, Secondary } from './styles'

export function MemoryManagement({ id, onEdit, onArchived }: { id: string; onEdit: () => void; onArchived: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function archive() {
    if (!window.confirm('Archive this memory? Agents will no longer find it. You can restore it from Archived memories.')) return
    setBusy(true); setError('')
    try { await deleteAdminEngram({ engram_id: id, payload: { reason: 'Archived from memory library' } }); onArchived() }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return <><Row><Secondary disabled={busy} onClick={onEdit}>Edit memory</Secondary><Secondary disabled={busy} onClick={() => void archive()}>{busy ? 'Archiving…' : 'Archive memory'}</Secondary></Row>{error && <ErrorMessage>{error}</ErrorMessage>}</>
}

export function RestoreMemory({ id, onRestored }: { id: string; onRestored: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function restore() {
    setBusy(true); setError('')
    try { await restoreAdminEngram({ engram_id: id }); onRestored() }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return <><Secondary disabled={busy} onClick={() => void restore()}>{busy ? 'Restoring…' : 'Restore memory'}</Secondary>{error && <ErrorMessage>{error}</ErrorMessage>}</>
}

export function ArchivedMemory({ id, onRestored, onBack }: { id: string; onRestored: () => void; onBack: () => void }) {
  return <Panel><h2>Memory archived</h2><Message>It is hidden from search and agent retrieval. Restore it here or later from Archived memories.</Message><Row><RestoreMemory id={id} onRestored={onRestored} /><Secondary onClick={onBack}>All memories</Secondary></Row></Panel>
}
