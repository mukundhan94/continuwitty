import { useEffect, useState } from 'react'
import { inspectInvitation, type Invitation } from '../../api/invitations'
import { describeError } from '../../utils/errors'

export function useInvitationDetails(token: string) {
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const [loading, setLoading] = useState(true), [error, setError] = useState('')
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname)
    if (!token) return
    let active = true
    void inspectInvitation(token).then(item => { if (active) setInvitation(item) }).catch(failure => { if (active) setError(describeError(failure)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [token])
  return { invitation, loading: Boolean(token) && loading, error: token ? error : 'Open the complete invitation link from your administrator.' }
}
