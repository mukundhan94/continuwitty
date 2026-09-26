import { useState } from 'react'
import { shareEngram, unshareEngram } from '../../api/memoryAdmin'
import type { MemoryDetail } from '../../api/memories'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { canShareMemory } from './accessPolicy'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Message, Panel, Row, Secondary, Stack } from './styles'

export function MemorySharing({ memory, user, projects, onChanged }: { memory: MemoryDetail; user?: UserProfile; projects: ProjectRecord[]; onChanged: () => void }) {
  const project = projects.find(item => item.project_id === memory.project_id)
  const shared = memory.visibility_scope === 'project'
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function apply() {
    setBusy(true); setError('')
    try {
      const operation = shared ? unshareEngram : shareEngram
      await operation({ engram_id: memory.engram_id }); onChanged()
    } catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return <Panel><Stack><h3>Who can access this memory</h3>
    <Message>{shared ? `Shared with active members of ${project?.name || memory.project_id || 'this project'}. Their authorized agents can retrieve it too.` : 'Private to its owner. Project membership alone does not grant access.'} Administrators can also access this memory.</Message>
    {canShareMemory(memory, user, project) && <SharingControls shared={shared} projectName={project!.name} confirming={confirming} busy={busy} onConfirm={() => setConfirming(true)} onCancel={() => { setConfirming(false); setError('') }} onApply={() => void apply()} />}
    {error && <ErrorMessage>{error}</ErrorMessage>}
  </Stack></Panel>
}
function SharingControls({ shared, projectName, confirming, busy, onConfirm, onCancel, onApply }: { shared: boolean; projectName: string; confirming: boolean; busy: boolean; onConfirm: () => void; onCancel: () => void; onApply: () => void }) {
  if (!confirming) return <Row><Secondary onClick={onConfirm}>{shared ? 'Make private' : 'Share with project'}</Secondary></Row>
  return <><Message>{shared ? 'Members will lose future access through this project. Copies or exports they already saved cannot be recalled.' : `Share this memory with all current and future members of ${projectName}? This does not create a public link or send an invitation.`}</Message>
    <Row><button disabled={busy} onClick={onApply}>{busy ? 'Updating access…' : 'Confirm access change'}</button><Secondary disabled={busy} onClick={onCancel}>Cancel</Secondary></Row></>
}
