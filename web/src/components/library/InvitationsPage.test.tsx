import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { beforeEach, expect, it, vi } from 'vitest'
import { createInvitation, listInvitations } from '../../api/invitations'
import { lightTheme } from '../../styles/theme'
import { InvitationsPage } from './InvitationsPage'
vi.mock('../../api/invitations', () => ({ createInvitation: vi.fn(), listInvitations: vi.fn(), revokeInvitation: vi.fn(), invitationStatus: vi.fn() }))
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); vi.mocked(listInvitations).mockResolvedValue([]) })
function open() {
  render(<ThemeProvider theme={lightTheme}><InvitationsPage projects={[{ project_id: 'team', name: 'Team', description: '', owner_user_id: 'admin', is_archived: false, created_at: '', updated_at: '' }]} /></ThemeProvider>)
}
it('creates the shareable link with the chosen host instead of the browser origin', async () => {
  vi.mocked(createInvitation).mockResolvedValue({ invitation: { invitation_id: 'id', username: 'sam', project_id: 'team', project_role: 'viewer', expires_at: '', created_at: '', revoked_at: null, accepted_at: null }, token: 'single-use-secret' })
  const user = userEvent.setup(); open()
  await user.type(screen.getByLabelText('New username'), 'sam')
  await user.clear(screen.getByLabelText('Server address'))
  await user.type(screen.getByLabelText('Server address'), 'https://context.example.com/')
  await user.click(screen.getByRole('button', { name: 'Create invitation' }))
  expect(await screen.findByLabelText('Invitation link')).toHaveValue('https://context.example.com/invite#single-use-secret')
  expect(localStorage.getItem('continuwitty.invitation-server-address')).toBe('https://context.example.com')
  expect(createInvitation).toHaveBeenCalledWith({ username: 'sam', project_id: 'team', project_role: 'viewer', expires_in_days: 7 })
})
it('rejects a listen address before creating an invitation', async () => {
  const user = userEvent.setup(); open()
  await user.type(screen.getByLabelText('New username'), 'sam')
  await user.clear(screen.getByLabelText('Server address'))
  await user.type(screen.getByLabelText('Server address'), 'http://0.0.0.0:8000')
  await user.click(screen.getByRole('button', { name: 'Create invitation' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('reachable hostname or LAN IP')
  expect(createInvitation).not.toHaveBeenCalled()
})
