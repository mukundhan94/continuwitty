import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { acceptInvitation, inspectInvitation } from '../../api/invitations'
import { lightTheme } from '../../styles/theme'
import { AcceptInvitationPage } from './AcceptInvitationPage'
vi.mock('../../api/invitations', () => ({ inspectInvitation: vi.fn(), acceptInvitation: vi.fn() }))
beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState(null, '', '/invite#secret-once')
  vi.mocked(inspectInvitation).mockResolvedValue({ invitation_id: 'invite', username: 'teammate', project_id: 'team', project_role: 'editor', expires_at: '2099-01-01T00:00:00Z', created_at: '', revoked_at: null, accepted_at: null })
})
function open() { render(<ThemeProvider theme={lightTheme}><MemoryRouter><AcceptInvitationPage /></MemoryRouter></ThemeProvider>) }
describe('invitation acceptance', () => {
  it('explains missing secrets without sending a request', async () => {
    window.history.replaceState(null, '', '/invite')
    open()
    expect(screen.getByRole('alert')).toHaveTextContent('Open the complete invitation link')
    expect(inspectInvitation).not.toHaveBeenCalled()
  })
  it('removes the secret from the address bar and requires matching passwords', async () => {
    const user = userEvent.setup(); open()
    await screen.findByRole('heading', { name: 'Set up teammate' })
    expect(window.location.hash).toBe('')
    await user.type(screen.getByLabelText('Password', { exact: true }), 'Long-password-123')
    await user.type(screen.getByLabelText('Confirm password'), 'Other-password-123')
    await user.click(screen.getByRole('button', { name: 'Create my account' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(acceptInvitation).not.toHaveBeenCalled()
  })
  it('creates the account and points to sign-in without automatically switching accounts', async () => {
    vi.mocked(acceptInvitation).mockResolvedValue({ username: 'teammate' })
    const user = userEvent.setup(); open(); await screen.findByRole('heading', { name: 'Set up teammate' })
    await user.type(screen.getByLabelText('Password', { exact: true }), 'Long-password-123')
    await user.type(screen.getByLabelText('Confirm password'), 'Long-password-123')
    await user.click(screen.getByRole('button', { name: 'Create my account' }))
    expect(await screen.findByRole('heading', { name: 'Account ready' })).toBeVisible()
    expect(acceptInvitation).toHaveBeenCalledWith('secret-once', 'Long-password-123')
    expect(screen.getByRole('link', { name: 'Continue to sign in' })).toHaveAttribute('href', '/login')
    expect(screen.queryByLabelText('Password', { exact: true })).not.toBeInTheDocument()
  })
  it('shows unavailable links without an account form', async () => {
    vi.mocked(inspectInvitation).mockRejectedValue(new Error('Invitation expired'))
    open(); await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invitation expired'))
    expect(screen.queryByRole('button', { name: 'Create my account' })).not.toBeInTheDocument()
  })
})
