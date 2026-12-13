import type { MemoryDetail } from '../../api/memories'
import type { ProjectRecord, UserProfile } from '../../api/types'

export function canShareMemory(memory: MemoryDetail, user: UserProfile | undefined, project: ProjectRecord | undefined) {
  if (!user || !project || memory.project_id !== project.project_id) return false
  if (user.role === 'admin' || project.owner_user_id === user.user_id) return true
  return project.membership_role === 'editor' && memory.owner_user_id === user.user_id
}

export function canManageProject(project: ProjectRecord, user: UserProfile) {
  return user.role === 'admin' || project.owner_user_id === user.user_id
}
