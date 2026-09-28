import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { AdminObservabilityPage } from '../AdminObservabilityPage'
import { TransferPage } from './TransferPage'
import { UsersPage } from './UsersPage'
import { InvitationsPage } from './InvitationsPage'
import { HomePage } from './HomePage'
import { AccessPage } from './AccessPage'
import { DocumentsPage } from './DocumentsPage'
import { MemoryLibrary } from './MemoryLibrary'
import { ProjectsPage } from './ProjectsPage'
import { Heading, Message } from './styles'

interface LibraryPageProps {
  user: UserProfile
  path: string; project: string; projects: ProjectRecord[]; isAdmin: boolean; loading: boolean
  onRefresh: () => Promise<void>; onSelect: (id: string) => void; onProjectChange: (id: string) => void
}
function section(path: string) {
  if (path === '/app/tokens') return 'access'
  if (path === '/app/admin/observability') return 'health'
  if (path.startsWith('/app/admin')) return 'hidden'
  if (path.startsWith('/app/projects/transfer')) return 'transfer'
  if (path.startsWith('/app/projects')) return 'projects'
  if (path.startsWith('/app/documents')) return 'documents'
  return 'memories'
}
export function LibraryPage(props: LibraryPageProps) {
  const { user, path, project, projects, isAdmin, loading } = props
  const area = section(path)
  if (path === '/app/admin/users') return <AdminOnly isAdmin={isAdmin}><UsersPage user={user} /></AdminOnly>
  if (path === '/app/admin/invitations') return <AdminOnly isAdmin={isAdmin}><InvitationsPage projects={projects} /></AdminOnly>
  if (path === '/app/admin/tokens') return <Navigate to="/app/tokens" replace />
  if (area === 'hidden') return <Navigate to="/app/workspace" replace />
  if (area === 'access') return <AccessPage projects={projects} project={project} projectsLoading={loading} />
  if (area === 'health') return <AdminPage isAdmin={isAdmin} />
  if (loading) return <Message role="status">Loading projects…</Message>
  if (path === '/app/home') return <HomePage user={user} projects={projects} project={project} />
  return <ProjectPages {...props} />
}
function ProjectPages({ user, path, project, projects, isAdmin, onRefresh, onSelect, onProjectChange }: LibraryPageProps) {
  const area = section(path) as 'projects' | 'transfer' | 'documents' | 'memories'
  const projectPage = <ProjectsPage user={user} projects={projects} onRefresh={onRefresh} onSelect={onSelect} />
  if (!project) return projectPage
  const pages = {
    projects: projectPage,
    transfer: <TransferPage key={project} project={project} onProjectChange={onProjectChange} />,
    documents: <DocumentsPage key={project} project={project} />,
    memories: <MemoryLibrary key={project} project={project} isAdmin={isAdmin} user={user} projects={projects} />,
  }
  return pages[area]
}
function AdminPage({ isAdmin }: { isAdmin: boolean }) {
  if (!isAdmin) return <Navigate to="/app/workspace" replace />
  return <><Heading><h2>System health</h2></Heading><AdminObservabilityPage /></>
}

function AdminOnly({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  return isAdmin ? children : <Navigate to="/app/workspace" replace />
}
