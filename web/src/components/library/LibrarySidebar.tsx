import { NavLink } from 'react-router-dom'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { useThemeMode } from '../../styles/useThemeMode'
import { Field, Message, Secondary, Sidebar } from './styles'

interface SidebarProps {
  user: UserProfile; path: string; project: string; projects: ProjectRecord[]; loading: boolean; dirty: boolean
  onSelect: (id: string) => void; onLogout: () => Promise<void>
}
export function LibrarySidebar({ user, path, project, projects, loading, dirty, onSelect, onLogout }: SidebarProps) {
  const { mode, toggleMode } = useThemeMode()
  return <Sidebar onClickCapture={event => {
    if (!dirty) return
    const target = event.target as HTMLElement
    if (target.closest('a') && !window.confirm('Discard unsaved changes?')) event.preventDefault()
  }}>
    <div><h1>Continuwitty</h1><Message>Your shared context</Message></div>
    <ProjectPicker project={project} projects={projects} loading={loading} onSelect={onSelect} />
    <Navigation path={path} isAdmin={user.role === 'admin'} />
    <footer><Message>{user.username}</Message><Secondary onClick={toggleMode}>{mode === 'dark' ? 'Light appearance' : 'Dark appearance'}</Secondary><Secondary onClick={() => { if (!dirty || window.confirm('Discard unsaved changes and sign out?')) void onLogout() }}>Sign out</Secondary></footer>
  </Sidebar>
}
function ProjectPicker({ project, projects, loading, onSelect }: Pick<SidebarProps, 'project' | 'projects' | 'loading' | 'onSelect'>) {
  return <Field>Project<select aria-label="Current project" value={project} disabled={loading || !projects.length} onChange={e => onSelect(e.target.value)}>{!projects.length && <option value="">No projects yet</option>}{projects.map(item => <option key={item.project_id} value={item.project_id}>{item.name}</option>)}</select></Field>
}
function Navigation({ path, isAdmin }: { path: string; isAdmin: boolean }) {
  const memoriesActive = path === '/app/workspace' || path.startsWith('/app/engrams')
  return <nav aria-label="Main navigation"><NavLink to="/app/engrams" className={() => memoriesActive ? 'active' : ''}>Memories</NavLink><NavLink to="/app/documents">Documents</NavLink><NavLink to="/app/projects" end>Projects</NavLink><NavLink to="/app/projects/transfer/export">Transfer</NavLink><NavLink to="/app/tokens">Access tokens</NavLink>{isAdmin && <><NavLink to="/app/admin/users">Users</NavLink><NavLink to="/app/admin/invitations">Invitations</NavLink><NavLink to="/app/admin/observability">System health</NavLink></>}</nav>
}
