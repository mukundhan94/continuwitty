import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { beforeEach, expect, it, vi } from 'vitest'
import { HandoffPage } from './HandoffPage'
import { listMemories, readMemory, searchMemories } from '../../api/memories'
import { listProjectDocuments, readDocument, searchDocumentPassages } from '../../api/ingestion'
import { lightTheme } from '../../styles/theme'
import type { DocumentRecord, EngramSummary } from '../../api/types'

vi.mock('../../api/memories', () => ({ listMemories: vi.fn(), readMemory: vi.fn(), searchMemories: vi.fn() }))
vi.mock('../../api/ingestion', () => ({ listProjectDocuments: vi.fn(), readDocument: vi.fn(), searchDocumentPassages: vi.fn() }))
const memory = { engram_id: 'm1', project_id: 'product', title: 'Release decision', visibility_scope: 'private' } as EngramSummary
const doc = { document_id: 'd1', project_id: 'product', title: 'Release guide', visibility_scope: 'private' } as DocumentRecord
function open() { return render(<ThemeProvider theme={lightTheme}><HandoffPage project="product" onBack={vi.fn()} /></ThemeProvider>) }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(listMemories).mockResolvedValue([memory])
  vi.mocked(searchMemories).mockResolvedValue([])
  vi.mocked(listProjectDocuments).mockResolvedValue([doc])
  vi.mocked(searchDocumentPassages).mockResolvedValue([])
  vi.mocked(readMemory).mockResolvedValue({ ...memory, compact_summary: 'short', detailed_summary_markdown: 'Full decision', context_markdown: 'Context' })
  vi.mocked(readDocument).mockResolvedValue({ document: doc, content_text: 'Full guide <script>alert(1)</script>\n```text\nsource fence\n```' })
})
async function selectMemory(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Handoff title'), 'Release handoff')
  await user.click(await screen.findByRole('checkbox', { name: /Release decision/ }))
}
it('reviews exact mixed-source text and gates copying on explicit review', async () => {
  const user = userEvent.setup(); const clipboard = vi.spyOn(navigator.clipboard, 'writeText'); open()
  await selectMemory(user)
  await user.type(screen.getByLabelText('Instructions for the recipient'), 'Verify rollback first.')
  await user.click(screen.getByRole('button', { name: 'Documents' }))
  await user.click(await screen.findByRole('checkbox', { name: /Release guide/ }))
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  const preview = await screen.findByLabelText('Handoff preview')
  const text = (preview as HTMLTextAreaElement).value
  expect(text).toContain('Full decision'); expect(text).toContain('Full guide <script>'); expect(text).toContain('````text')
  expect(text).toContain('Verify rollback first.'); expect(document.querySelector('script')).toBeNull()
  expect(screen.getByRole('button', { name: 'Copy handoff' })).toBeDisabled()
  await user.click(screen.getByRole('checkbox', { name: /I reviewed/ }))
  await user.click(screen.getByRole('button', { name: 'Copy handoff' }))
  expect(clipboard).toHaveBeenCalledWith(text)
  await user.click(screen.getByRole('button', { name: 'Edit selection' }))
  expect(screen.getByLabelText('Handoff title')).toHaveValue('Release handoff')
  await user.click(screen.getByRole('button', { name: 'Remove Release guide' }))
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  expect((await screen.findByLabelText('Handoff preview') as HTMLTextAreaElement).value).not.toContain('Full guide')
  expect(screen.getByRole('button', { name: 'Copy handoff' })).toBeDisabled()
})
it('retains selections and instructions after a revoked source blocks preparation', async () => {
  vi.mocked(readMemory).mockRejectedValueOnce(new Error('Not found'))
  const user = userEvent.setup(); open(); await selectMemory(user)
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No partial handoff was created')
  expect(screen.queryByLabelText('Handoff preview')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Handoff title')).toHaveValue('Release handoff')
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  expect(await screen.findByLabelText('Handoff preview')).toBeVisible()
})
it('blocks a source moved to another project', async () => {
  vi.mocked(readDocument).mockResolvedValue({ document: { ...doc, project_id: 'other' }, content_text: 'Moved content' })
  const user = userEvent.setup(); open(); await selectMemory(user)
  await user.click(screen.getByRole('button', { name: 'Documents' }))
  await user.click(await screen.findByRole('checkbox', { name: /Release guide/ }))
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('changed project')
  expect(screen.queryByLabelText('Handoff preview')).not.toBeInTheDocument()
})
it('keeps a selection across search and asks before discarding a draft', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const user = userEvent.setup(); open(); await selectMemory(user)
  await user.type(screen.getByRole('searchbox'), 'missing')
  await user.click(screen.getByRole('button', { name: 'Search' }))
  await screen.findByText('No memories found.')
  expect(screen.getByRole('button', { name: 'Remove Release decision' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Back to transfer' }))
  expect(confirm).toHaveBeenCalled(); expect(screen.getByLabelText('Handoff title')).toHaveValue('Release handoff')
  confirm.mockRestore()
})
it('limits selection without dropping already selected items', async () => {
  vi.mocked(listMemories).mockResolvedValue(Array.from({ length: 21 }, (_, index) => ({ ...memory, engram_id: `m${index}`, title: `Decision ${index}` })))
  const user = userEvent.setup(); open()
  await screen.findByRole('checkbox', { name: /Decision 20/ })
  const boxes = screen.getAllByRole('checkbox')
  for (const box of boxes) await user.click(box)
  expect(await screen.findByRole('alert')).toHaveTextContent('at most 20')
  expect(boxes[20]).not.toBeChecked()
  expect(screen.getByRole('heading', { name: 'Selected context (20/20)' })).toBeVisible()
})
it('offers a download fallback when clipboard access fails', async () => {
  const user = userEvent.setup(); vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Denied'))
  open(); await selectMemory(user)
  await user.click(screen.getByRole('button', { name: 'Review handoff' }))
  await user.click(await screen.findByRole('checkbox', { name: /I reviewed/ }))
  await user.click(screen.getByRole('button', { name: 'Copy handoff' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Download the handoff instead')
})
