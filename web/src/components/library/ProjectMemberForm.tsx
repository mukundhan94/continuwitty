import { useState } from 'react'
import type { AccountRecord } from '../../api/users'
import type { AccessRole } from './useProjectAccess'
import { Field, Message, Row, Secondary, Stack } from './styles'

export function ProjectMemberForm({ accounts, busy, onAdd }: { accounts: AccountRecord[]; busy: boolean; onAdd: (id: string, role: AccessRole, adding: boolean) => Promise<boolean> }) {
  const [account, setAccount] = useState('')
  const [manual, setManual] = useState(false)
  const [role, setRole] = useState<AccessRole>('viewer')
  const active = accounts.filter(item => item.is_active)
  const useID = manual || !active.length
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!window.confirm(`Grant ${role} access to this project? This account will be able to read all current and future project-shared context. Existing membership will be updated.`)) return
    if (await onAdd(account.trim(), role, true)) { setAccount(''); setRole('viewer') }
  }
  return <form onSubmit={submit}><Stack><h3>Add a member</h3>
    <Message>Choose an existing account on this Continuwitty server. This grants project access; it does not send an invitation.</Message>
    {useID ? <Field>Account ID<input aria-label="Account ID" required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}" disabled={busy} value={account} onChange={event => setAccount(event.target.value)} placeholder="Paste the user’s account ID" /></Field> : <Field>Account<select aria-label="Account" required disabled={busy} value={account} onChange={event => setAccount(event.target.value)}><option value="">Choose an account…</option>{active.map(item => <option key={item.user_id} value={item.user_id}>{item.username}</option>)}</select></Field>}
    {active.length > 0 && <Row><Secondary type="button" disabled={busy} onClick={() => { setManual(value => !value); setAccount('') }}>{manual ? 'Choose from accounts' : 'Use an account ID instead'}</Secondary></Row>}
    <RoleField role={role} busy={busy} onChange={setRole} label="Access level" />
    <Message>Viewer: read shared context. Editor: also create context and share their own memories. Private memories stay private.</Message>
    <Row><button disabled={busy || !account.trim()}>Add member</button></Row>
  </Stack></form>
}
export function RoleField({ role, busy, onChange, label }: { role: AccessRole; busy: boolean; onChange: (role: AccessRole) => void; label: string }) {
  return <Field>{label}<select aria-label={label} value={role} disabled={busy} onChange={event => onChange(event.target.value as AccessRole)}><option value="viewer">Viewer — read shared context</option><option value="editor">Editor — contribute context</option></select></Field>
}
