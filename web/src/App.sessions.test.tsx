import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { ThemeModeProvider } from './styles/themeMode'
import ThemedApp from './ThemedApp'

const listProjects = vi.hoisted(() => vi.fn())
const listProjectMembers = vi.hoisted(() => vi.fn())
const listProjectAuditEvents = vi.hoisted(() => vi.fn())
const listSessionMessages = vi.hoisted(() => vi.fn())

vi.mock('./config', async (importOriginal) => {
  const config = await importOriginal<typeof import('./config')>()
  return { ...config, WEB_CONFIG: { ...config.WEB_CONFIG, sessionsEnabled: true } }
})
vi.mock('./api/auth', () => ({
  getSessionProfile: async () => ({ user_id: 'user', username: 'user', role: 'user' }),
}))
vi.mock('./api/projects', () => ({
  getDefaultProject: async () => ({ default_project_id: null }),
  listProjects,
  listProjectMembers,
  listProjectAuditEvents,
  setDefaultProject: async () => { throw new Error('Cannot save this default') },
}))
vi.mock('./api/chat', () => ({ listChatSessions: async () => [], listSessionMessages }))
vi.mock('./api/ingestion', () => ({ listProjectDocuments: async () => [] }))

function openWorkspace(path: string) {
  const router = createMemoryRouter([{ path: '*', element: <ThemedApp /> }], { initialEntries: [path] })
  render(
    <ThemeModeProvider>
      <RouterProvider router={router} />
    </ThemeModeProvider>,
  )
  return router
}

it('pins both chat docks and releases them together with Focus Chat', async () => {
  openWorkspace('/app/sessions')
  const sessions = await screen.findByTestId('dock-toggle-sessions')
  const actions = screen.getByTestId('dock-toggle-actions')
  fireEvent.click(sessions)
  fireEvent.click(actions)
  expect(sessions).toHaveAttribute('aria-pressed', 'true')
  expect(actions).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: 'Focus Chat' }))
  expect(sessions).toHaveAttribute('aria-pressed', 'false')
  expect(actions).toHaveAttribute('aria-pressed', 'false')
})

it('replaces a stale session route after an empty list loads without fetching that chat', async () => {
  const router = openWorkspace('/app/sessions/stale/chat')
  await waitFor(() => expect(router.state.location.pathname).toBe('/app/sessions'))
  expect(listSessionMessages).not.toHaveBeenCalled()
})

it('does not show the previous project directory while a new visit is loading', async () => {
  listProjects
    .mockResolvedValueOnce([{ project_id: 'previous-project', name: 'Previous' }])
    .mockReturnValueOnce(new Promise(() => {}))
  const router = openWorkspace('/app/projects')
  await screen.findByText('previous-project')
  await act(() => router.navigate('/app/workspace'))
  await act(() => router.navigate('/app/projects'))
  await screen.findByText('Loading projects...')
  expect(screen.queryByText('previous-project')).not.toBeInTheDocument()
})

it('searches later pages and opens project-specific members and activity', async () => {
  const project = { project_id: 'target', name: 'Target project', owner_user_id: 'user' }
  listProjects
    .mockResolvedValueOnce(Array.from({ length: 500 }, (_, i) => ({ project_id: `first-${i}` })))
    .mockResolvedValue([project])
  listProjectMembers.mockResolvedValue([])
  listProjectAuditEvents.mockResolvedValue([])
  const router = openWorkspace('/app/projects')
  const search = await screen.findByPlaceholderText('Search by id, name, or description')
  await waitFor(() => expect(listProjects).toHaveBeenCalledWith(false, 500))
  fireEvent.change(search, { target: { value: 'target' } })
  fireEvent.click(await screen.findByRole('button', { name: 'Members' }))
  await screen.findByText('Project access')
  expect(listProjectMembers).toHaveBeenCalledWith(expect.objectContaining({ project_id: 'target' }))
  await act(() => router.navigate('/app/projects'))
  fireEvent.click(await screen.findByRole('button', { name: 'Audit' }))
  await screen.findByText('No activity yet.')
  expect(listProjectAuditEvents).toHaveBeenCalledWith({ project_id: 'target' })
})

it('shows default project save failures on the projects page', async () => {
  listProjects.mockResolvedValue([])
  openWorkspace('/app/projects')
  fireEvent.click(await screen.findByRole('button', { name: 'Set as Default' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot save this default')
})
