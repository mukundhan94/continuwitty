import { useCallback, useEffect, useState } from 'react'
import { addProjectMember, listProjectMembers, removeProjectMember, updateProjectMember } from '../../api/projects'
import { useAccountDirectory } from './useAccountDirectory'
import type { ProjectMemberRecord } from '../../api/types'
import { describeError } from '../../utils/errors'

export type AccessRole = 'viewer' | 'editor'
export function useProjectAccess(project: string, isAdmin: boolean) {
  const [members, setMembers] = useState<ProjectMemberRecord[]>([])
  const directory = useAccountDirectory(isAdmin)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [more, setMore] = useState(false)
  const [offset, setOffset] = useState(0)
  const load = useCallback(async (nextOffset = 0) => {
    setLoading(true); setError('')
    try {
      const page = await listProjectMembers({ project_id: project, params: { limit: 100, offset: nextOffset } })
      setMembers(previous => nextOffset ? [...previous, ...page] : page); setOffset(nextOffset); setMore(page.length === 100)
    } catch (failure) { setError(describeError(failure)) }
    finally { setLoading(false) }
  }, [project])
  useEffect(() => { void load() }, [load])
  async function change(userID: string, role: AccessRole, adding: boolean) {
    setBusy(true); setError(''); setNotice('')
    try {
      await (adding ? addProjectMember({ project_id: project, payload: { user_id: userID, role } }) : updateProjectMember({ project_id: project, user_id: userID, payload: { role } }))
      await load(); setNotice(adding ? 'Project access granted.' : 'Member role updated.')
      return true
    } catch (failure) { setError(describeError(failure)); return false }
    finally { setBusy(false) }
  }
  async function remove(userID: string) {
    if (!window.confirm('Remove this member? They will lose project access. Copies they already saved cannot be recalled.')) return
    setBusy(true); setError(''); setNotice('')
    try {
      await removeProjectMember({ project_id: project, user_id: userID })
      // Refresh pagination because removing a row shifts subsequent offsets.
      await load(); setNotice('Project access removed.')
    } catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return { members, ...directory, error, notice, loading, busy, more, load, change, remove, loadMore: () => load(offset + 100) }
}
