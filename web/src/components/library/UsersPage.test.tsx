import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { searchAccounts, updateAccount, type AccountRecord } from '../../api/users'
import { lightTheme } from '../../styles/theme'
import { UsersPage } from './UsersPage'

vi.mock('../../api/users', () => ({ searchAccounts: vi.fn(), updateAccount: vi.fn() }))
const account: AccountRecord = { user_id: 'member', username: 'Sam', role: 'viewer', is_active: true }
function open(userID = 'admin') {
  return render(<ThemeProvider theme={lightTheme}><MemoryRouter><UsersPage user={{ user_id: userID, username: 'Admin', role: 'admin' }} /></MemoryRouter></ThemeProvider>)
}
beforeEach(() => { vi.clearAllMocks(); vi.mocked(searchAccounts).mockResolvedValue([account]) })
afterEach(() => vi.restoreAllMocks())
it('protects the current account from self-service role and status changes', async () => {
  open('member')
  expect(await screen.findByLabelText('Role for Sam')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Deactivate account' })).toBeDisabled()
  expect(screen.getByRole('link', { name: 'Manage project access' })).toHaveAttribute('href', '/app/projects')
})
it('searches the full directory and resets pagination for a new filter', async () => {
  vi.mocked(searchAccounts).mockResolvedValue(Array.from({ length: 50 }, (_, index) => ({ ...account, user_id: String(index), username: `Member ${index}` })))
  const user = userEvent.setup(); open()
  await user.click(await screen.findByRole('button', { name: 'Next users' }))
  await waitFor(() => expect(searchAccounts).toHaveBeenLastCalledWith({ q: '', status: 'all', offset: 50 }))
  await user.type(screen.getByRole('searchbox'), 'Sam')
  await user.selectOptions(screen.getByLabelText('Account status'), 'inactive')
  await user.click(screen.getByRole('button', { name: 'Search users' }))
  await waitFor(() => expect(searchAccounts).toHaveBeenLastCalledWith({ q: 'Sam', status: 'inactive', offset: 0 }))
})
it('requires confirmation and preserves account status on a rejected update', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const user = userEvent.setup(); open()
  await user.click(await screen.findByRole('button', { name: 'Deactivate account' }))
  expect(updateAccount).not.toHaveBeenCalled()
  confirm.mockReturnValue(true); vi.mocked(updateAccount).mockRejectedValue(new Error('at least one active administrator must remain'))
  await user.click(screen.getByRole('button', { name: 'Deactivate account' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('at least one active administrator must remain')
  expect(screen.getByText('Active · viewer')).toBeVisible()
})
it('saves confirmed role changes and explains token access', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(updateAccount).mockResolvedValue({ ...account, role: 'analyst' })
  const user = userEvent.setup(); open()
  await user.selectOptions(await screen.findByLabelText('Role for Sam'), 'analyst')
  await user.click(screen.getByRole('button', { name: 'Save role' }))
  await waitFor(() => expect(updateAccount).toHaveBeenCalledWith('member', { role: 'analyst' }))
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Existing MCP tokens will use the new role'))
  expect(await screen.findByText('Updated Sam.')).toBeVisible()
})
