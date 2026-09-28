import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useInvitationAcceptance } from './useInvitationAcceptance'
import { useInvitationDetails } from './useInvitationDetails'
import { Content, ErrorMessage, Field, Heading, Message, Panel, Stack } from './styles'

export function AcceptInvitationPage() {
  const [token, setToken] = useState(() => window.location.hash.slice(1))
  const details = useInvitationDetails(token)
  const invitation = details.invitation
  const { password, setPassword, confirmation, setConfirmation, busy, error, complete, submit } = useInvitationAcceptance(token, () => setToken(''))
  const failure = error || details.error
  if (complete) return <Content><Panel><Stack><h2>Account ready</h2><Message>Sign in as {complete} with the password you just set. Open Access tokens to connect your agents.</Message><Link to="/login">Continue to sign in</Link></Stack></Panel></Content>
  return <Content><Heading><div><h2>Join Continuwitty</h2><p>Create your account on this server.</p></div></Heading><Panel><Stack>
    {details.loading && <Message role="status">Checking invitation…</Message>}
    {failure && <ErrorMessage>{failure}</ErrorMessage>}
    {invitation && <form onSubmit={submit}><Stack><h3>Set up {invitation.username}</h3><Message>Project: {invitation.project_id} · Access: {invitation.project_role}</Message><Message>Expires {new Date(invitation.expires_at).toLocaleString()}. This link creates a new account; it cannot change an existing account.</Message>
      <Field>Password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
      <Field>Confirm password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} /></Field>
      <button disabled={busy}>{busy ? 'Creating account…' : 'Create my account'}</button>
    </Stack></form>}
    {!invitation && <Message>Ask the administrator for a new link if this one has expired or was revoked.</Message>}
  </Stack></Panel></Content>
}
