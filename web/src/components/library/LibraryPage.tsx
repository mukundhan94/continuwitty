import { Navigate } from 'react-router-dom'
import type { ProjectRecord, UserProfile } from '../../api/types'
import { AdminObservabilityPage } from '../AdminObservabilityPage'
import { TransferPage } from './TransferPage'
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
  if (path === '/app/admin/tokens') return 'access'
  if (path === '/app/admin/observability') return 'health'
  if (path.startsWith('/app/admin')) return 'hidden'
  if (path.startsWith('/app/projects/transfer')) return 'transfer'
  if (path.startsWith('/app/projects')) return 'projects'
  if (path.startsWith('/app/documents')) return 'documents'
  return 'memories'
}
export function LibraryPage(props: LibraryPageProps) {
  const { user, path, project, projects, isAdmin, loading, onRefresh, onSelect, onProjectChange } = props
  const area = section(path)
  if (area === 'hidden') return <Navigate to="/app/workspace" replace />
  if (area === 'access' || area === 'health') return <AdminPage area={area} isAdmin={isAdmin} />
  if (loading) return <Message role="status">Loading projects…</Message>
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
function AdminPage({ area, isAdmin }: { area: 'access' | 'health'; isAdmin: boolean }) {
  if (!isAdmin) return <Navigate to="/app/workspace" replace />
  if (area === 'access') return <AccessPage />
  return <><Heading><h2>System health</h2></Heading><AdminObservabilityPage /></>
}
