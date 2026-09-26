import { useEffect, useState } from 'react'
import { readHandoffSources, type HandoffSource } from '../../api/handoffs'
import { describeError } from '../../utils/errors'
import { useDraftState } from './draftContext'
import { buildHandoffText, sourceKey } from './handoffText'

export function useHandoff(project: string) {
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [selected, setSelected] = useState<HandoffSource[]>([])
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dirty = Boolean(title || instructions || selected.length)
  const setDirty = useDraftState()
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function toggle(source: HandoffSource) {
    setError('')
    const exists = selected.some(item => sourceKey(item) === sourceKey(source))
    if (!exists && selected.length >= 20) { setError('Select at most 20 items per handoff.'); return }
    setSelected(items => exists ? items.filter(item => sourceKey(item) !== sourceKey(source)) : [...items, source])
  }
  async function review() {
    setBusy(true); setError(''); setPreview('')
    try {
      const sources = await readHandoffSources(project, selected)
      setPreview(buildHandoffText(title, instructions, project, sources))
    } catch (failure) { setError(`Could not prepare the handoff. ${describeError(failure)} No partial handoff was created.`) }
    finally { setBusy(false) }
  }
  return { title, instructions, selected, preview, busy, error, dirty, setTitle, setInstructions, toggle, review, edit: () => setPreview('') }
}
