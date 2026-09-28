import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { getSessionProfile, logoutCurrentUser } from '../../api/auth'
import { getDefaultProject, listProjects } from '../../api/projects'
import { listMemories, readMemory, saveMemory, searchMemories } from '../../api/memories'
import { listMcpTokens } from '../../api/mcpTokens'
import { ApiError } from '../../api/http'
import { lightTheme } from '../../styles/theme'
import { ThemeModeProvider } from '../../styles/themeMode'

vi.mock('../../api/auth', () => ({ getSessionProfile: vi.fn(), logoutCurrentUser: vi.fn(), loginWithPassword: vi.fn() }))
vi.mock('../../api/projects', async importOriginal => ({ ...await importOriginal<typeof import('../../api/projects')>(), listProjects: vi.fn(), getDefaultProject: vi.fn() }))
vi.mock('../../api/memories', () => ({ listMemories: vi.fn(), readMemory: vi.fn(), saveMemory: vi.fn(), searchMemories: vi.fn() }))
vi.mock('../../api/mcpTokens', () => ({ listMcpTokens: vi.fn(), listAvailableMcpTools: vi.fn().mockResolvedValue([]), listAvailableMcpProjects: vi.fn().mockResolvedValue([]) }))
const record = { engram_id: 'memory-1', project_id: 'project-1', title: 'Release checklist', abstract: 'Use the staging environment.', tags: [], keywords: [], visibility_scope: 'private' as const, owner_user_id: 'user-1', created_at: '2026-09-26T10:00:00Z', thread_id: null }
function open(path = '/app/workspace') {
  return render(<ThemeModeProvider><ThemeProvider theme={lightTheme}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></ThemeProvider></ThemeModeProvider>)
}
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listMcpTokens).mockResolvedValue([])
  vi.mocked(getSessionProfile).mockResolvedValue({ user_id: 'user-1', username: 'Alex', role: 'analyst' })
  vi.mocked(listProjects).mockResolvedValue([{ project_id: 'project-1', name: 'Product', description: '', owner_user_id: 'user-1', is_archived: false, created_at: '', updated_at: '' }])
  vi.mocked(getDefaultProject).mockResolvedValue({ default_project_id: 'project-1' })
  vi.mocked(listMemories).mockResolvedValue([record])
  vi.mocked(searchMemories).mockResolvedValue([])
  vi.mocked(logoutCurrentUser).mockResolvedValue()
  vi.mocked(readMemory).mockResolvedValue({ engram_id: 'memory-1', title: 'Release checklist', compact_summary: '', detailed_summary_markdown: 'Full context to preserve.', context_markdown: '# Complete agent context', visibility_scope: 'private' })
})
describe('memory-first workspace', () => {
  it('hides Users and redirects non-administrators away from account management', async () => {
    open('/app/admin/users')
    expect(await screen.findByRole('heading', { name: 'Memories' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Users' })).not.toBeInTheDocument()
  })
  it.each(['/app/tokens', '/app/admin/tokens'])('opens personal access at %s without a project or admin role', async path => {
    vi.mocked(listProjects).mockResolvedValue([])
    open(path)
    expect(await screen.findByRole('heading', { name: 'Access tokens' })).toBeVisible()
    await waitFor(() => expect(listMcpTokens).toHaveBeenCalled())
    expect(screen.getByLabelText('Expiry Days')).toHaveAttribute('max', '365')
    expect(screen.queryByRole('link', { name: 'System health' })).not.toBeInTheDocument()
  })
  it('shows real memories without session UI or chat requests', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    open()
    expect(await screen.findByRole('heading', { name: 'Release checklist' })).toBeVisible()
    expect(screen.queryByRole('link', { name: /sessions/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /create session/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Access tokens' })).toHaveAttribute('href', '/app/tokens')
    expect(screen.queryByRole('link', { name: 'System health' })).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
    fetch.mockRestore()
  })
  it('redirects a saved session URL to memories', async () => {
    open('/app/sessions/old-id/chat')
    expect(await screen.findByRole('heading', { name: 'Memories' })).toBeVisible()
    expect(screen.queryByText(/Continue Session/)).not.toBeInTheDocument()
  })
  it('searches the project on the server, not just loaded cards', async () => {
    const user = userEvent.setup(); open()
    await screen.findByRole('heading', { name: 'Memories' })
    await user.type(screen.getByRole('searchbox'), 'deployment')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('No matching memories')).toBeVisible()
    expect(searchMemories).toHaveBeenCalledWith('project-1', 'deployment')
  })
  it('keeps a failed save draft and confirms before navigating away', async () => {
    vi.mocked(saveMemory).mockRejectedValue(new Error('Server offline'))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup(); open(); await screen.findByRole('heading', { name: 'Memories' })
    await user.click(screen.getByRole('button', { name: 'New memory' }))
    await user.type(screen.getByLabelText('Title'), 'My decision')
    await user.type(screen.getByLabelText('Content'), 'Use local storage')
    await user.click(screen.getByRole('button', { name: 'Save memory' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server offline')
    expect(screen.getByLabelText('Content')).toHaveValue('Use local storage')
    await user.click(screen.getByRole('link', { name: 'Projects' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByLabelText('Content')).toHaveValue('Use local storage')
    confirm.mockRestore()
  })
  it('copies full context from the reader', async () => {
    const user = userEvent.setup(); const clipboard = vi.spyOn(navigator.clipboard, 'writeText')
    open('/app/engrams/memory-1')
    await user.click(await screen.findByRole('button', { name: 'Copy context' }))
    expect(clipboard).toHaveBeenCalledWith('# Complete agent context')
  })
  it('distinguishes unavailable server from an empty library', async () => {
    vi.mocked(getSessionProfile).mockRejectedValue(new ApiError(503, 'Offline'))
    open(); expect(await screen.findByRole('heading', { name: 'Workspace unavailable' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'A home for what matters' })).not.toBeInTheDocument()
  })
  it('does not sign out locally when the server rejects logout', async () => {
    vi.mocked(logoutCurrentUser).mockRejectedValue(new Error('Please retry'))
    const user = userEvent.setup(); open(); await screen.findByRole('heading', { name: 'Memories' })
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Please retry'))
    expect(screen.getByRole('heading', { name: 'Memories' })).toBeVisible()
  })
})
