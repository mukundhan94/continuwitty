import { useCallback, useEffect, useState } from 'react'
import { getDefaultProject, listProjects } from '../../api/projects'
import type { ProjectRecord } from '../../api/types'
import { describeError } from '../../utils/errors'

function chooseProject(items: ProjectRecord[], current: string, defaultId: string | null) {
  if (items.some(item => item.project_id === current)) return current
  return items.find(item => item.project_id === defaultId)?.project_id || items[0]?.project_id || ''
}
export function useLibraryProjects() {
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [project, setProject] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setError(''); setLoading(true)
    try {
      const [items, defaultProject] = await Promise.all([listProjects(), getDefaultProject()])
      setProjects(items); setProject(current => chooseProject(items, current, defaultProject.default_project_id))
    } catch (failure) { setError(describeError(failure)) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  return { projects, project, loading, error, load, setProject }
}
