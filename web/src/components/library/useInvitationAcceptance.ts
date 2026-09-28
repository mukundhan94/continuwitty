import { useState } from 'react'
import { acceptInvitation } from '../../api/invitations'
import { describeError } from '../../utils/errors'

export function useInvitationAcceptance(token: string, clearToken: () => void) {
  const [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [complete, setComplete] = useState('')
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (password !== confirmation) { setError('Passwords do not match.'); return }
    setBusy(true); setError('')
    try { const user = await acceptInvitation(token, password); setComplete(user.username); setPassword(''); setConfirmation(''); clearToken() }
    catch (failure) { setError(describeError(failure)) }
    finally { setBusy(false) }
  }
  return { password, setPassword, confirmation, setConfirmation, busy, error, complete, submit }
}
