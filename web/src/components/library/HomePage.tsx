import { Link } from 'react-router-dom'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { Heading, MemoryGrid, Message, Panel, Row, Stack } from './styles'

export function HomePage({ user, projects, project }: { user: UserProfile; projects: ProjectRecord[]; project: string }) {
  const selected = projects.find(item => item.project_id === project)
  return <>
    <Heading><div><h2>Welcome, {user.username}</h2><p>Give your next agent a head start.</p></div></Heading>
    <Panel><Stack><h3>Context that travels with your work</h3><p>Save decisions, discoveries, and handoff notes as memories (engrams). Keep them in a project so your agents and teammates can find the context they need.</p><Message>Save → Organize in a project → Retrieve with an agent → Continue the work</Message></Stack></Panel>
    <MemoryGrid>
      <Panel><Stack><h3>1. Choose your project</h3>{selected ? <><p>You’re working in <strong>{selected.name}</strong>. Use the project picker to switch.</p><Link to="/app/engrams">Open project memories</Link></> : <><p>Ask a project owner to invite you or add your account to a project.</p><Message>Account ID: {user.user_id}</Message><Link to="/app/projects">View project options</Link></>}</Stack></Panel>
      <Panel><Stack><h3>2. Connect an agent</h3><p>Create a personal access token, choose your agent, and follow the instructions on your own computer.</p><Link to="/app/tokens?setup=1">Connect an agent</Link><Link to="/app/tokens#claude-skill">Get the Claude Code skill</Link><Message>Your agent can use a hosted server. You don’t need to run another server or database.</Message></Stack></Panel>
      <Panel><Stack><h3>3. Save useful context</h3><p>Write a memory or add a document, then ask your connected agent to retrieve it.</p><Row><Link to="/app/engrams">Browse memories</Link><Link to="/app/documents">Add documents</Link></Row><Message>Saving and sharing depend on your project permissions.</Message></Stack></Panel>
    </MemoryGrid>
    <Panel><Stack><h3>Try this with your connected agent</h3><p>“Find the previous decisions about authentication in {selected?.name || 'my project'} before changing this code.”</p><p>“Save the decisions from this conversation to {selected?.name || 'my project'}, including what we tried and what to do next.”</p><Message>Ask explicitly to save important context. Connecting an agent does not automatically copy every conversation.</Message></Stack></Panel>
    <Panel><Stack><h3>Continue your work</h3><Row><Link to="/app/engrams">Project memories</Link><Link to="/app/tokens">Manage access tokens</Link><Link to="/how-it-works">How Continuwitty works</Link></Row>{user.role === 'admin' && <Link to="/app/admin/invitations">Invite a teammate</Link>}</Stack></Panel>
  </>
}
