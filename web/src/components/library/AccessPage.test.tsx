import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from '../../styles/theme'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AccessPage } from './AccessPage'
import { createMcpToken, listMcpTokens, revokeMcpToken } from '../../api/mcpTokens'
import { verifyMcpToken } from '../../api/verifyMcpToken'

vi.mock('../../api/mcpTokens', () => ({ createMcpToken: vi.fn(), listMcpTokens: vi.fn(), revokeMcpToken: vi.fn(), listAvailableMcpTools: vi.fn().mockResolvedValue(['engram_query', 'engram_create']) }))
vi.mock('../../api/verifyMcpToken', () => ({ verifyMcpToken: vi.fn() }))
const issued = { token_id: 'one', name: 'My agent', scope: 'read' as const, allowed_tools: [], allowed_project_ids: ['p1'], token_secret_hint: 'hint', expires_at: '2099-01-01', created_at: '', token: 'secret-test-only' }
const project = { project_id: 'p1', name: 'Product', description: '', owner_user_id: 'u1', is_archived: false, created_at: '', updated_at: '' }
async function open(empty = false) { render(<ThemeProvider theme={lightTheme}><MemoryRouter initialEntries={['/app/tokens?setup=1']}><AccessPage projects={empty ? [] : [project]} project={empty ? '' : 'p1'} projectsLoading={false} /></MemoryRouter></ThemeProvider>); await waitFor(() => expect(screen.queryByText('Loading tokens…')).not.toBeInTheDocument()) }
function submitButton() { return screen.getAllByRole('button', { name: 'Create token' }).at(-1)! }
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listMcpTokens).mockResolvedValue([])
  vi.mocked(createMcpToken).mockResolvedValue(issued)
  vi.mocked(verifyMcpToken).mockResolvedValue(12)
})
describe('personal token onboarding', () => {
  it('defaults to one project and read access, then shows the secret once', async () => {
    const user = userEvent.setup(); await open()
    await user.click(submitButton())
    await screen.findByLabelText('Personal token')
    expect(screen.getByText('Active credential')).toBeVisible()
    expect(createMcpToken).toHaveBeenCalledWith({ name: 'My agent', scope: 'read', expires_in_days: 90, allowed_project_ids: ['p1'], allowed_tools: [] })
    await user.click(screen.getByRole('button', { name: 'Done — hide token' }))
    expect(screen.queryByLabelText('Personal token')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'My agent' })).toBeVisible()
  })
  it('requires explicit all-project access for a user with no projects and permits annual write tokens', async () => {
    const user = userEvent.setup(); await open(true)
    expect(submitButton()).toBeDisabled()
    await user.click(screen.getByLabelText('All projects I can access'))
    await user.selectOptions(screen.getByLabelText('Access'), 'write')
    await user.selectOptions(screen.getByLabelText('Expires after'), '365')
    await user.click(submitButton())
    await waitFor(() => expect(createMcpToken).toHaveBeenCalledWith(expect.objectContaining({ scope: 'write', expires_in_days: 365, allowed_project_ids: [] })))
  })
  it('retains a failed form for retry', async () => {
    vi.mocked(createMcpToken).mockRejectedValue(new Error('Unavailable'))
    const user = userEvent.setup(); await open(); await user.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable')
    expect(screen.getByLabelText('Name')).toHaveValue('My agent')
  })
  it('checks the credential without claiming an agent connection', async () => {
    const user = userEvent.setup(); await open(); await user.click(submitButton())
    await user.click(await screen.findByRole('button', { name: 'Check credential' }))
    expect(await screen.findByText(/Credential verified:/)).toHaveTextContent('not your agent installation')
    expect(verifyMcpToken).toHaveBeenCalledWith(issued.token)
    await user.selectOptions(screen.getByLabelText('Agent'), 'claude-desktop')
    expect(screen.getByText(/a CLI installed only on the host/)).toBeVisible()
  })
  it('clears the one-time secret when its token is revoked', async () => {
    vi.mocked(revokeMcpToken).mockResolvedValue({ ...issued, last_used_at: null, revoked_at: '2026-09-28', is_active: false })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup(); await open(); await user.click(submitButton())
    await user.click(await screen.findByRole('button', { name: 'Revoke My agent' }))
    await waitFor(() => expect(screen.queryByLabelText('Personal token')).not.toBeInTheDocument())
    expect(screen.getByText('Revoked')).toBeVisible(); confirm.mockRestore()
  })
})
