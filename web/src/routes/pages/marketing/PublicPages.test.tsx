import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ThemedApp from '../../../ThemedApp'
import { ThemeModeProvider } from '../../../styles/themeMode'

beforeEach(() => { localStorage.clear(); vi.spyOn(window, 'scrollTo').mockImplementation(() => {}) })
afterEach(() => vi.restoreAllMocks())
function open(path = '/') {
  return render(<ThemeModeProvider><MemoryRouter initialEntries={[path]}><ThemedApp /></MemoryRouter></ThemeModeProvider>)
}
it('offers clear workspace and sign-in destinations without session or pricing promises', () => {
  open()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Keep what matters')
  expect(screen.getByRole('link', { name: 'Open workspace' })).toHaveAttribute('href', '/app/workspace')
  expect(screen.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/login')
  expect(screen.queryByText('Start Flowing')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Pricing' })).not.toBeInTheDocument()
})
it.each([
  ['/product', 'A home for useful context.'],
  ['/how-it-works', 'From a decision to reusable context.'],
  ['/for-enterprise', 'Shared context, clear access.'],
  ['/for-developers', 'Connect your agents with MCP.'],
  ['/pricing', 'Choose where your context lives.'],
])('keeps the public destination %s usable', (path, title) => {
  open(path)
  expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Footer navigation' })).toBeVisible()
})
it('switches themes from the public header', async () => {
  const user = userEvent.setup(); open()
  const toggle = screen.getByRole('button', { name: 'Switch to dark theme' })
  expect(toggle).toHaveAttribute('title', 'Switch to dark theme')
  expect(toggle.textContent).toBe('')
  toggle.focus()
  await user.keyboard(' ')
  expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
  expect(localStorage.getItem('engram.theme.mode')).toBe('dark')

})

it('starts a linked guide at its main content for keyboard users', async () => {
  const user = userEvent.setup(); open()
  await user.click(screen.getByRole('link', { name: 'Agent setup guide' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Connect your agents')
  expect(screen.getByRole('main')).toHaveFocus()
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
})

it('explains the memory loop and permission boundary without requiring diagrams to be seen', () => {
  open('/how-it-works')
  const loop = screen.getByRole('figure', { name: 'The memory loop' })
  expect(loop).toHaveTextContent('Capture')
  expect(loop).toHaveTextContent('connecting MCP alone does not capture every conversation')
  expect(screen.getByRole('figure', { name: 'How people and agents access shared memory' })).toHaveTextContent('MCP tokens can restrict it further')
  expect(screen.getByRole('heading', { name: 'What is an engram?' })).toBeVisible()
})
