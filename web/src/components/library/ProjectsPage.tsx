import { useState } from 'react'
import { createProject } from '../../api/projects'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { ProjectAccess } from './ProjectAccess'
import { canManageProject } from './accessPolicy'
import { describeError } from '../../utils/errors'
import { Empty, ErrorMessage, Field, Heading, MemoryGrid, Message, Panel, Row, Secondary, Stack } from './styles'

export function ProjectsPage({ projects, onRefresh, onSelect, user }: { user: UserProfile; projects: ProjectRecord[]; onRefresh: () => Promise<void>; onSelect: (id: string) => void }) {
  const [access, setAccess] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [name, setName] = useState('')
  const [id, setId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { const project = await createProject({ project_id: id.trim(), name: name.trim() }); await onRefresh(); setId(''); setName(''); onSelect(project.project_id) }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  const selected = projects.find(item => item.project_id === access)
  if (selected) return <ProjectAccess project={selected} user={user} onClose={() => setAccess(null)} />
  async function copyID() {
    try { await navigator.clipboard.writeText(user.user_id); setCopied(true) }
    catch { setError('Clipboard unavailable. Select and copy your account ID below.') }
  }
  return <><Heading><div><h2>Projects</h2><p>Keep each team or area of work in its own space.</p></div></Heading>
    {!projects.length && <Empty><h3>Create your first project</h3><p>Projects keep memories and documents together. Create one below to start saving context.</p></Empty>}
    <MemoryGrid>{projects.map(project => <Panel key={project.project_id}><Stack><h3>{project.name}</h3><Message>{project.description || project.project_id}</Message><Message>{project.owner_user_id === user.user_id ? 'Owner' : project.membership_role || 'Administrator'}</Message><button onClick={() => onSelect(project.project_id)}>Open memories</button>{canManageProject(project, user) && <Secondary onClick={() => setAccess(project.project_id)}>Manage access</Secondary>}</Stack></Panel>)}</MemoryGrid>
    <Panel><Stack><h3>Your account</h3><Message>{user.username} · Account ID: {user.user_id}</Message><Message>Share this ID with a project owner to be added to a project on this server.</Message><Row><Secondary onClick={() => void copyID()}>Copy account ID</Secondary>{copied && <Message role="status">Account ID copied.</Message>}</Row></Stack></Panel>
    <Panel><form onSubmit={create}><Stack><h3>New project</h3><Field>Name<input required value={name} disabled={busy} onChange={e => setName(e.target.value)} placeholder="Website redesign" /></Field><Field>Project ID<input required pattern="[a-zA-Z0-9_-]+" value={id} disabled={busy} onChange={e => setId(e.target.value)} placeholder="website-redesign" /></Field><Message>A stable name your agents use to find this project. Use letters, numbers, hyphens, or underscores.</Message>{error && <ErrorMessage>{error}</ErrorMessage>}<Row><button disabled={busy || !id.trim() || !name.trim()}>{busy ? 'Creating…' : 'Create project'}</button></Row></Stack></form></Panel>
  </>
}
