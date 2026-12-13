import { act, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { ThemeModeProvider } from './styles/themeMode'
import ThemedApp from './ThemedApp'

const listProjects = vi.hoisted(() => vi.fn())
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
