import { useCallback, useEffect, useState } from 'react'
import { createInvitation, invitationStatus, listInvitations, revokeInvitation, type Invitation } from '../../api/invitations'
import type { ProjectRecord } from '../../api/types'
import { invitationOrigin, savedInvitationAddress, rememberInvitationAddress } from './invitationAddress'
import { describeError } from '../../utils/errors'
import { ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

export function InvitationsPage({ projects }: { projects: ProjectRecord[] }) {
  const [items, setItems] = useState<Invitation[]>([])
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [latest, setLatest] = useState<{ id: string; url: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const load = useCallback(async () => {
    setBusy(true); setError('')
    try { setItems(await listInvitations(offset)) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }, [offset])
  useEffect(() => { void load() }, [load])
  async function revoke(item: Invitation) {
    if (!window.confirm(`Revoke the invitation for ${item.username}?`)) return
    setBusy(true); setError('')
    try { await revokeInvitation(item.invitation_id); if (latest?.id === item.invitation_id) setLatest(null); await load() }
    catch (failure) { setError(describeError(failure)); setBusy(false) }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(latest!.url); setCopied(true) }
    catch { setError('Clipboard unavailable. Copy the link from the field below.') }
  }
  return <><Heading><div><h2>Invitations</h2><p>Give a new teammate access to one project.</p></div><Secondary disabled={busy} onClick={() => void load()}>Refresh invitations</Secondary></Heading>
    <Message>Anyone with a link can set up the invited account. Send it privately to the intended teammate. Links work once and expire within seven days. Existing accounts can be added through Projects → Manage access.</Message>
    <InviteForm projects={projects} onCreated={async (id, url) => { setLatest({ id, url }); setCopied(false); setOffset(0); if (offset === 0) await load() }} />
    {error && <ErrorMessage>{error}</ErrorMessage>}
    {latest && <Panel><Stack><h3>Invitation ready</h3><Message>Copy this link now. It cannot be retrieved after leaving this page. The recipient must be able to reach this server.</Message><Field>Invitation link<input readOnly value={latest.url} onFocus={e => e.target.select()} /></Field><Row><button onClick={() => void copy()}>Copy invitation link</button><Secondary onClick={() => setLatest(null)}>Hide link</Secondary>{copied && <Message role="status">Invitation link copied.</Message>}</Row></Stack></Panel>}
    <InvitationList items={items} busy={busy} onRevoke={revoke} />
    <InvitationPagination busy={busy} offset={offset} count={items.length} setOffset={setOffset} />
  </>
}
function InviteForm({ projects, onCreated }: { projects: ProjectRecord[]; onCreated: (id: string, url: string) => Promise<void> }) {
  const [address, setAddress] = useState(savedInvitationAddress)
  const available = projects.filter(item => !item.is_archived)
  const [username, setUsername] = useState(''), [project, setProject] = useState('')
  const [role, setRole] = useState<'viewer' | 'editor'>('viewer'), [days, setDays] = useState(7)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const selected = project || available[0]?.project_id || ''
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { const origin = invitationOrigin(address); const result = await createInvitation({ username, project_id: selected, project_role: role, expires_in_days: days }); rememberInvitationAddress(origin); await onCreated(result.invitation.invitation_id, `${origin}/invite#${result.token}`); setUsername('') }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return <Panel><form onSubmit={submit}><Stack><h3>Invite a teammate</h3>
    <Field>Server address<input required type="url" value={address} onChange={e => setAddress(e.target.value)} placeholder="https://context.example.com" /></Field>
    <Message>Use an address your teammate can reach, such as https://context.example.com or http://your-mac.local:8000. Localhost and 127.0.0.1 only work on this machine. Saved in this browser for future invitations.</Message>
    <Message>For LAN access, start the server with <code>continuwitty serve --host 0.0.0.0</code> and use your Mac’s hostname or LAN IP above. The address must point to this same server; this field does not configure networking. Use HTTPS for connections outside a trusted local network.</Message>
    <Field>New username<input required pattern="[a-zA-Z0-9_.-]{3,64}" minLength={3} maxLength={64} value={username} onChange={e => setUsername(e.target.value)} autoComplete="off" /></Field>
    <Field>Project<select value={selected} onChange={e => setProject(e.target.value)}>{!available.length && <option value="">Create a project first</option>}{available.map(item => <option key={item.project_id} value={item.project_id}>{item.name}</option>)}</select></Field>
    <Field>Project access<select value={role} onChange={e => setRole(e.target.value as 'viewer' | 'editor')}><option value="viewer">Viewer — read shared context</option><option value="editor">Editor — read and add context</option></select></Field>
    <Field>Link expiry (days)<input type="number" required min={1} max={7} value={days} onChange={e => setDays(Number(e.target.value))} /></Field>
    <Message>The account can access this project and create personal MCP tokens. It will not have administrator privileges or permission to create projects.</Message>
    {error && <ErrorMessage>{error}</ErrorMessage>}<Row><button disabled={busy || !selected}>{busy ? 'Creating…' : 'Create invitation'}</button></Row>
  </Stack></form></Panel>
}

function InvitationList({ items, busy, onRevoke }: { items: Invitation[]; busy: boolean; onRevoke: (item: Invitation) => Promise<void> }) {
  return <>
    {busy && <Message role="status">Loading invitations…</Message>}
    {!busy && !items.length && <Message>No invitations on this page.</Message>}
    {items.map(item => <Panel key={item.invitation_id}><Stack><h3>{item.username}</h3><Message>{item.project_id} · {item.project_role} · {invitationStatus(item)}</Message><Message>Expires {new Date(item.expires_at).toLocaleString()}</Message>{invitationStatus(item) === 'Pending' && <Secondary disabled={busy} onClick={() => void onRevoke(item)}>Revoke invitation</Secondary>}</Stack></Panel>)}
  </>
}

function InvitationPagination({ busy, offset, count, setOffset }: { busy: boolean; offset: number; count: number; setOffset: (value: number) => void }) {
  return <Row><Secondary disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - 100))}>Previous invitations</Secondary><Secondary disabled={busy || count < 100} onClick={() => setOffset(offset + 100)}>Next invitations</Secondary></Row>
}
