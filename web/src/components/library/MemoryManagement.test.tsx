import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryReader } from './MemoryReader'
import { MemoryArchive } from './MemoryArchive'
import { readMemory } from '../../api/memories'
import { getAdminEngram, updateAdminEngram, deleteAdminEngram, restoreAdminEngram, listAdminEngrams } from '../../api/memoryAdmin'
import { ApiError } from '../../api/http'
import { lightTheme } from '../../styles/theme'
import type { AdminEngramRecord } from '../../api/types'

vi.mock('../../api/memories', () => ({ readMemory: vi.fn() }))
vi.mock('../../api/memoryAdmin', () => ({ getAdminEngram: vi.fn(), updateAdminEngram: vi.fn(), deleteAdminEngram: vi.fn(), restoreAdminEngram: vi.fn(), listAdminEngrams: vi.fn() }))
const record: AdminEngramRecord = { engram_id: 'memory-1', project_id: 'project-1', title: 'Release checklist', abstract: 'Staging first', detailed_summary_markdown: 'Original context', updated_at: '2026-09-26T10:00:00.123456Z', created_at: '', tags: [], keywords: [], owner_user_id: 'user-1', visibility_scope: 'private', thread_id: null, source_session_id: null, deleted_at: null, deleted_by_user_id: null, delete_reason: null, sources: [] }
function open(isAdmin = true, onChanged = vi.fn()) { return render(<ThemeProvider theme={lightTheme}><MemoryReader id="memory-1" isAdmin={isAdmin} onChanged={onChanged} onBack={vi.fn()} /></ThemeProvider>) }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(readMemory).mockResolvedValue({ ...record, compact_summary: record.abstract, context_markdown: record.detailed_summary_markdown })
  vi.mocked(getAdminEngram).mockResolvedValue(record)
  vi.mocked(updateAdminEngram).mockResolvedValue(record)
  vi.mocked(deleteAdminEngram).mockResolvedValue({ engram_id: record.engram_id, deleted: true })
  vi.mocked(restoreAdminEngram).mockResolvedValue({ engram_id: record.engram_id, restored: true })
})
describe('memory management', () => {
  it('keeps administrative controls hidden for non-admin readers', async () => {
    open(false); await screen.findByRole('heading', { name: record.title })
    expect(screen.queryByRole('button', { name: 'Edit memory' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Archive memory' })).not.toBeInTheDocument()
    expect(getAdminEngram).not.toHaveBeenCalled()
  })
  it('saves the loaded version and refreshes the reader', async () => {
    const onChanged = vi.fn()
    const user = userEvent.setup(); open(true, onChanged)
    await user.click(await screen.findByRole('button', { name: 'Edit memory' }))
    await user.type(await screen.findByLabelText('Content'), ' with corrections')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(updateAdminEngram).toHaveBeenCalledWith({ engram_id: record.engram_id, payload: { title: record.title, abstract: record.abstract, detailed_summary_markdown: 'Original context with corrections', expected_updated_at: record.updated_at } }))
    await waitFor(() => expect(readMemory).toHaveBeenCalledTimes(2))
    expect(onChanged).toHaveBeenCalledOnce()
  })
  it('preserves the draft on conflict and never silently retries with a new version', async () => {
    vi.mocked(updateAdminEngram).mockRejectedValue(new ApiError(409, 'stale'))
    const user = userEvent.setup(); open()
    await user.click(await screen.findByRole('button', { name: 'Edit memory' }))
    await user.type(await screen.findByLabelText('Content'), ' my changes')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Your draft is kept here')
    expect(screen.getByLabelText('Content')).toHaveValue('Original context my changes')
    expect(getAdminEngram).toHaveBeenCalledTimes(1)
    expect(updateAdminEngram).toHaveBeenCalledTimes(1)
  })
  it('cancels archive safely and supports immediate restore after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup(); open()
    await user.click(await screen.findByRole('button', { name: 'Archive memory' }))
    expect(deleteAdminEngram).not.toHaveBeenCalled()
    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Archive memory' }))
    expect(await screen.findByRole('heading', { name: 'Memory archived' })).toBeVisible()
    expect(screen.queryByText('Original context')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Restore memory' }))
    expect(await screen.findByRole('heading', { name: record.title })).toBeVisible()
    expect(restoreAdminEngram).toHaveBeenCalledWith({ engram_id: record.engram_id })
    confirm.mockRestore()
  })
  it('shows only archived records and keeps a failed restore available for retry', async () => {
    vi.mocked(listAdminEngrams).mockResolvedValue([record, { ...record, engram_id: 'archived-1', title: 'Old decision', deleted_at: record.updated_at }])
    vi.mocked(restoreAdminEngram).mockRejectedValueOnce(new Error('Server unavailable')).mockResolvedValue({ engram_id: 'archived-1', restored: true })
    const user = userEvent.setup()
    render(<ThemeProvider theme={lightTheme}><MemoryArchive project="project-1" onBack={vi.fn()} /></ThemeProvider>)
    expect(await screen.findByRole('heading', { name: 'Old decision' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: record.title })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Restore memory' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable')
    await user.click(screen.getByRole('button', { name: 'Restore memory' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Restored “Old decision”')
    expect(screen.queryByRole('heading', { name: 'Old decision' })).not.toBeInTheDocument()
  })
})
