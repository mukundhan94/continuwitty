import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { AccountRecord, AccountUpdate, DirectoryFilter } from '../../api/users'
import type { UserProfile } from '../../api/types'
import { useUsers } from './useUsers'
import { Empty, ErrorMessage, Field, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

export function UsersPage({ user }: { user: UserProfile }) {
  const state = useUsers()
  const disabled = state.loading || state.busy
  return <><Heading><div><h2>Users</h2><p>Manage who can access this server.</p></div><Link to="/app/admin/invitations">Invite a teammate</Link></Heading>
    <Message>Account roles control server privileges. Project viewer/editor membership controls shared context. <Link to="/app/projects">Manage project access</Link> to grant or remove membership.</Message>
    <DirectorySearch disabled={disabled} onSearch={(q, status) => state.setFilter({ q, status, offset: 0 })} />
    <Row><Secondary disabled={disabled} onClick={() => void state.load()}>Refresh users</Secondary><Message>Showing up to 50 accounts per page.</Message></Row>
    {state.error && <ErrorMessage>{state.error}</ErrorMessage>}
    {state.notice && <Message role="status">{state.notice}</Message>}
    {state.loading && <Message role="status">Loading users…</Message>}
    {!state.loading && !state.accounts.length && <Empty><h3>No matching users</h3><p>Try a different username or account status.</p></Empty>}
    {state.accounts.map(account => <UserAccount key={`${account.user_id}:${account.role}:${account.is_active}`} account={account} self={account.user_id === user.user_id} disabled={disabled} onUpdate={state.update} />)}
    <DirectoryPager filter={state.filter} count={state.accounts.length} disabled={disabled} onChange={state.setFilter} />
  </>
}
function DirectorySearch({ disabled, onSearch }: { disabled: boolean; onSearch: (q: string, status: DirectoryFilter['status']) => void }) {
  const [query, setQuery] = useState(''), [status, setStatus] = useState<DirectoryFilter['status']>('all')
  return <Panel><form onSubmit={event => { event.preventDefault(); onSearch(query.trim(), status) }}><Row>
    <Field>Username<input type="search" maxLength={64} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search all accounts" /></Field>
    <Field>Account status<select aria-label="Account status" value={status} onChange={e => setStatus(e.target.value as DirectoryFilter['status'])}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
    <button disabled={disabled}>Search users</button>
  </Row></form></Panel>
}
function DirectoryPager({ filter, count, disabled, onChange }: { filter: DirectoryFilter; count: number; disabled: boolean; onChange: (filter: DirectoryFilter) => void }) {
  return <Row><Secondary disabled={disabled || !filter.offset} onClick={() => onChange({ ...filter, offset: Math.max(0, filter.offset - 50) })}>Previous users</Secondary><Secondary disabled={disabled || count < 50} onClick={() => onChange({ ...filter, offset: filter.offset + 50 })}>Next users</Secondary></Row>
}
interface UserAccountProps { account: AccountRecord; self: boolean; disabled: boolean; onUpdate: (account: AccountRecord, changes: AccountUpdate) => Promise<boolean> }
function UserAccount({ account, self, disabled, onUpdate }: UserAccountProps) {
  const blocked = disabled || self
  const [role, setRole] = useState(account.role)
  const [copyError, setCopyError] = useState(''), [copied, setCopied] = useState(false)
  async function copy() {
    try { await navigator.clipboard.writeText(account.user_id); setCopied(true) }
    catch { setCopyError('Clipboard unavailable. Select and copy the account ID above.') }
  }
  function saveRole() {
    if (window.confirm(`Change ${account.username} to ${role}? ${roleDescription(role)} Existing MCP tokens will use the new role.`)) void onUpdate(account, { role })
  }
  function changeStatus() {
    const action = account.is_active ? 'Deactivate' : 'Reactivate'
    const effect = account.is_active ? 'This blocks sign-in and subsequent MCP requests. Existing memberships and credentials are retained.' : 'This restores sign-in and access through existing unexpired, unrevoked MCP tokens and memberships.'
    if (window.confirm(`${action} ${account.username}? ${effect}`)) void onUpdate(account, { is_active: !account.is_active })
  }
  return <Panel><Stack><AccountSummary account={account} self={self} />
    {self && <Message>Another administrator can change your account. At least one active administrator must remain.</Message>}
    <Field>Account role<select aria-label={`Role for ${account.username}`} value={role} disabled={blocked} onChange={e => setRole(e.target.value as AccountRecord['role'])}><option value="viewer">Member — existing projects only</option><option value="analyst">Creator — can create projects</option><option value="admin">Administrator — full server access</option></select></Field>
    <Message>{roleDescription(role)}</Message>
    <Row><Secondary disabled={blocked || role === account.role} onClick={saveRole}>Save role</Secondary><Secondary disabled={blocked} onClick={changeStatus}>{account.is_active ? 'Deactivate account' : 'Reactivate account'}</Secondary><Secondary onClick={() => void copy()}>Copy account ID</Secondary></Row>
    {copied && <Message role="status">Account ID copied.</Message>}{copyError && <ErrorMessage>{copyError}</ErrorMessage>}
  </Stack></Panel>
}
function roleDescription(role: AccountRecord['role']) {
  if (role === 'admin') return 'Administrators can access all data and manage users, invitations, and projects.'
  if (role === 'analyst') return 'Creators can create projects; access to other projects still requires membership.'
  return 'Members use existing projects; project membership determines whether they can read or contribute.'
}

function AccountSummary({ account, self }: { account: AccountRecord; self: boolean }) {
  return <><h3>{account.username}{self ? ' (you)' : ''}</h3><Message>{account.is_active ? 'Active' : 'Inactive'} · {account.role}</Message><Message>Account ID: {account.user_id}</Message></>
}
