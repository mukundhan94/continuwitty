import type { AccountRecord } from '../../api/users'
import { canManageProject } from './accessPolicy'
import { useState } from 'react'
import type { ProjectMemberRecord, ProjectRecord, UserProfile } from '../../api/types'
import { ProjectMemberForm, RoleField } from './ProjectMemberForm'
import { useProjectAccess, type AccessRole } from './useProjectAccess'
import { ErrorMessage, Heading, Message, Panel, Row, Secondary, Stack } from './styles'

export function ProjectAccess({ project, user, onClose }: { project: ProjectRecord; user: UserProfile; onClose: () => void }) {
  if (!canManageProject(project, user)) return <Message>Only the project owner or an administrator can manage access.</Message>
  return <AccessPanel key={project.project_id} project={project} user={user} onClose={onClose} />
}
function AccessPanel({ project, user, onClose }: { project: ProjectRecord; user: UserProfile; onClose: () => void }) {
  const state = useProjectAccess(project.project_id, user.role === 'admin')
  const disabled = state.busy || state.loading || state.directoryLoading
  return <Stack><Row><Secondary disabled={state.busy} onClick={onClose}>← All projects</Secondary></Row>
    <Heading><div><h2>Project access</h2><p>{project.name}</p></div></Heading>
    <Message>Members can access context shared with this project. Administrators also have access. Private memories are not shared by adding members.</Message>
    {state.notice && <Message role="status">{state.notice}</Message>}
    {state.error && <ErrorMessage>{state.error} <Secondary disabled={disabled} onClick={() => void state.load()}>Refresh members</Secondary></ErrorMessage>}
    {state.loading && <Message role="status">Loading members…</Message>}
    {state.members.map(member => <MemberRow key={`${member.user_id}:${member.role}`} member={member} name={accountName(member.user_id, state.accounts, user)} owner={member.user_id === project.owner_user_id} busy={disabled} onChange={state.change} onRemove={state.remove} />)}
    {state.more && <Row><Secondary disabled={disabled} onClick={() => void state.loadMore()}>Load more members</Secondary></Row>}
    {state.directoryError && <Message>{state.directoryError}</Message>}
    <Panel><ProjectMemberForm accounts={state.accounts.filter(account => account.user_id !== project.owner_user_id)} busy={disabled} onAdd={state.change} /></Panel>
  </Stack>
}
function MemberRow({ member, name, owner, busy, onChange, onRemove }: { member: ProjectMemberRecord; name: string; owner: boolean; busy: boolean; onChange: (id: string, role: AccessRole, adding: boolean) => Promise<boolean>; onRemove: (id: string) => Promise<void> }) {
  const [role, setRole] = useState<AccessRole>(member.role === 'editor' ? 'editor' : 'viewer')
  async function save() {
    if (!window.confirm(`Change ${name} to ${role}? This changes their project permissions.`)) return
    await onChange(member.user_id, role, false)
  }
  return <Panel><Stack><h3>{name}</h3><Message>Account ID: {member.user_id}</Message>
    {owner || member.role === 'owner' ? <Message>Owner · manages project access</Message> : <Row><RoleField role={role} busy={busy} onChange={setRole} label={`Role for ${name}`} /><button disabled={busy || role === member.role} onClick={() => void save()}>Save role</button><Secondary disabled={busy} onClick={() => void onRemove(member.user_id)}>Remove member</Secondary></Row>}
  </Stack></Panel>
}

function accountName(id: string, accounts: AccountRecord[], user: UserProfile) {
  return accounts.find(item => item.user_id === id)?.username || (id === user.user_id ? user.username : id)
}
