import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DocumentsPage } from './DocumentsPage'
import { ingestFileDocument, ingestTextDocument, listProjectDocuments, readDocument, searchDocumentPassages } from '../../api/ingestion'
import { lightTheme } from '../../styles/theme'
import type { DocumentRecord } from '../../api/types'

vi.mock('../../api/ingestion', () => ({ ingestFileDocument: vi.fn(), ingestTextDocument: vi.fn(), listProjectDocuments: vi.fn(), readDocument: vi.fn(), searchDocumentPassages: vi.fn() }))
const record: DocumentRecord = { document_id: 'doc-1', owner_user_id: 'user-1', project_id: 'product', title: 'Release guide', source_type: 'text', source_name: null, mime_type: null, visibility_scope: 'private', content_hash: 'hash', chunk_count: 2, created_at: '2026-09-26T10:00:00Z', updated_at: '' }
function open(path = '/app/documents') { return render(<ThemeProvider theme={lightTheme}><MemoryRouter initialEntries={[path]}><DocumentsPage project="product" /></MemoryRouter></ThemeProvider>) }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(listProjectDocuments).mockResolvedValue([record])
  vi.mocked(readDocument).mockResolvedValue({ document: record, content_text: 'First passage.\nLast passage. <script>untrusted</script>' })
  vi.mocked(searchDocumentPassages).mockResolvedValue([])
  vi.mocked(ingestTextDocument).mockResolvedValue(record)
})
describe('document library', () => {
  it('opens a document and copies the full stored text without rendering HTML', async () => {
    const user = userEvent.setup(); const clipboard = vi.spyOn(navigator.clipboard, 'writeText')
    open()
    await user.click(await screen.findByRole('button', { name: /Release guide/ }))
    await user.click(await screen.findByRole('button', { name: 'Copy document text' }))
    expect(clipboard).toHaveBeenCalledWith('First passage.\nLast passage. <script>untrusted</script>')
    expect(screen.getByText(/<script>untrusted<\/script>/)).toBeVisible()
    expect(document.querySelector('script')).toBeNull()
  })
  it('searches content on the server and opens the full source from a passage', async () => {
    vi.mocked(searchDocumentPassages).mockResolvedValue([{ chunk_id: 'chunk-1', document_id: 'doc-2', title: 'Another guide', snippet: 'Rollback details', chunk_index: 3, project_id: 'product', visibility_scope: 'private' }])
    const user = userEvent.setup(); open(); await screen.findByRole('button', { name: /Release guide/ })
    await user.type(screen.getByRole('searchbox'), 'rollback')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(await screen.findByRole('button', { name: /Another guide/ }))
    expect(searchDocumentPassages).toHaveBeenCalledWith('product', 'rollback')
    expect(readDocument).toHaveBeenCalledWith('doc-2')
  })
  it('retries a failed page without skipping documents', async () => {
    const firstPage = Array.from({ length: 48 }, (_, index) => ({ ...record, document_id: `doc-${index}`, title: `Guide ${index}` }))
    vi.mocked(listProjectDocuments).mockResolvedValueOnce(firstPage).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([{ ...record, document_id: 'doc-49', title: 'Last guide' }])
    const user = userEvent.setup(); open()
    await user.click(await screen.findByRole('button', { name: 'Load more documents' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByRole('heading', { name: 'Last guide' })
    expect(vi.mocked(listProjectDocuments).mock.calls.map(call => call[1])).toEqual([0, 48, 48])
    expect(screen.getByRole('heading', { name: 'Guide 0' })).toBeVisible()
  })
  it('keeps a failed upload draft and confirms cancellation', async () => {
    vi.mocked(ingestTextDocument).mockRejectedValue(new Error('Too large'))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup(); open()
    await user.click(screen.getByRole('button', { name: 'Add a document' }))
    await user.type(screen.getByLabelText('Title'), 'Draft guide')
    await user.type(screen.getByLabelText('Or paste text'), 'Important context')
    await user.click(screen.getByRole('button', { name: 'Add document' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Too large')
    expect(screen.getByLabelText('Or paste text')).toHaveValue('Important context')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByLabelText('Title')).toHaveValue('Draft guide')
    confirm.mockRestore()
  })
  it('uploads selected text files privately and opens the reader after success', async () => {
    vi.mocked(ingestFileDocument).mockResolvedValue(record)
    const user = userEvent.setup(); open()
    await user.click(screen.getByRole('button', { name: 'Add a document' }))
    const file = new File(['reference'], 'reference.txt', { type: 'text/plain' })
    await user.upload(screen.getByLabelText('Upload a file'), file)
    expect(screen.getByLabelText('Title')).toHaveValue('reference.txt')
    await user.click(screen.getByRole('button', { name: 'Add document' }))
    expect(await screen.findByRole('button', { name: 'Copy document text' })).toBeVisible()
    expect(ingestFileDocument).toHaveBeenCalledWith(expect.objectContaining({ project_id: 'product', visibility_scope: 'private', file }))
  })
  it('does not show source text when a bookmarked document cannot be read', async () => {
    vi.mocked(readDocument).mockRejectedValue(new Error('Document not found'))
    open('/app/documents?document=hidden')
    expect(await screen.findByRole('alert')).toHaveTextContent('Document not found')
    expect(screen.queryByRole('button', { name: 'Copy document text' })).not.toBeInTheDocument()
    await waitFor(() => expect(readDocument).toHaveBeenCalledWith('hidden'))
  })
})
