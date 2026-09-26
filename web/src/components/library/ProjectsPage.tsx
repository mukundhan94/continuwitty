import { useState } from 'react'
import { createProject } from '../../api/projects'
import type { ProjectRecord } from '../../api/types'
import { describeError } from '../../utils/errors'
import { Empty, ErrorMessage, Field, Heading, MemoryGrid, Message, Panel, Row, Stack } from './styles'

export function ProjectsPage({ projects, onRefresh, onSelect }: { projects: ProjectRecord[]; onRefresh: () => Promise<void>; onSelect: (id: string) => void }) {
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
  return <><Heading><div><h2>Projects</h2><p>Keep each team or area of work in its own space.</p></div></Heading>
    {!projects.length && <Empty><h3>Create your first project</h3><p>Projects keep memories and documents together. Create one below to start saving context.</p></Empty>}
    <MemoryGrid>{projects.map(project => <Panel key={project.project_id}><Stack><h3>{project.name}</h3><Message>{project.description || project.project_id}</Message><Message>{project.membership_role || 'Member'}</Message><button onClick={() => onSelect(project.project_id)}>Open memories</button></Stack></Panel>)}</MemoryGrid>
    <Panel><form onSubmit={create}><Stack><h3>New project</h3><Field>Name<input required value={name} disabled={busy} onChange={e => setName(e.target.value)} placeholder="Website redesign" /></Field><Field>Project ID<input required pattern="[a-zA-Z0-9_-]+" value={id} disabled={busy} onChange={e => setId(e.target.value)} placeholder="website-redesign" /></Field><Message>A stable name your agents use to find this project. Use letters, numbers, hyphens, or underscores.</Message>{error && <ErrorMessage>{error}</ErrorMessage>}<Row><button disabled={busy || !id.trim() || !name.trim()}>{busy ? 'Creating…' : 'Create project'}</button></Row></Stack></form></Panel>
  </>
}
