import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemorySharing } from './MemorySharing'
import { ProjectAccess } from './ProjectAccess'
import { canShareMemory } from './accessPolicy'
import { shareEngram, unshareEngram } from '../../api/memoryAdmin'
import { addProjectMember, listProjectMembers, removeProjectMember, updateProjectMember } from '../../api/projects'
import { listAccounts } from '../../api/users'
import type { MemoryDetail } from '../../api/memories'
import type { ProjectMemberRecord, ProjectRecord, UserProfile } from '../../api/types'
import { lightTheme } from '../../styles/theme'

vi.mock('../../api/memoryAdmin', () => ({ shareEngram: vi.fn(), unshareEngram: vi.fn() }))
vi.mock('../../api/projects', () => ({ addProjectMember: vi.fn(), listProjectMembers: vi.fn(), removeProjectMember: vi.fn(), updateProjectMember: vi.fn() }))
vi.mock('../../api/users', () => ({ listAccounts: vi.fn() }))
const owner: UserProfile = { user_id: '00000000-0000-0000-0000-000000000001', username: 'Alex', role: 'analyst' }
const memberID = '00000000-0000-0000-0000-000000000002'
const project: ProjectRecord = { project_id: 'product', name: 'Product', owner_user_id: owner.user_id, membership_role: 'owner', is_archived: false, description: '', created_at: '', updated_at: '' }
const memory: MemoryDetail = { engram_id: 'memory-1', project_id: 'product', owner_user_id: owner.user_id, title: 'Decision', compact_summary: '', detailed_summary_markdown: 'Context', context_markdown: '', visibility_scope: 'private' }
const member: ProjectMemberRecord = { project_id: 'product', user_id: memberID, role: 'viewer', added_by_user_id: null, created_at: '', updated_at: '', revoked_at: null, revoked_by_user_id: null }
function wrap(ui: React.ReactNode) { return render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>) }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(listProjectMembers).mockResolvedValue([{ ...member, user_id: owner.user_id, role: 'owner' }, member])
  vi.mocked(listAccounts).mockResolvedValue([{ ...owner, is_active: true }, { user_id: memberID, username: 'Sam', role: 'analyst', is_active: true }])
  vi.mocked(addProjectMember).mockResolvedValue(member)
  vi.mocked(updateProjectMember).mockResolvedValue({ ...member, role: 'editor' })
  vi.mocked(removeProjectMember).mockResolvedValue({ removed: true })
})
describe('memory access', () => {
  it('matches owner, editor, viewer and actual memory project boundaries', () => {
    expect(canShareMemory(memory, owner, project)).toBe(true)
    expect(canShareMemory(memory, owner, { ...project, project_id: 'elsewhere' })).toBe(false)
    const editorProject = { ...project, owner_user_id: memberID, membership_role: 'editor' as const }
    expect(canShareMemory(memory, owner, editorProject)).toBe(true)
    expect(canShareMemory({ ...memory, owner_user_id: memberID }, owner, editorProject)).toBe(false)
    expect(canShareMemory(memory, owner, { ...editorProject, membership_role: 'viewer' })).toBe(false)
  })
  it('explains the audience and requires confirmation before sharing', async () => {
    const user = userEvent.setup(); const changed = vi.fn()
    wrap(<MemorySharing memory={memory} user={owner} projects={[project]} onChanged={changed} />)
    await user.click(screen.getByRole('button', { name: 'Share with project' }))
    expect(screen.getByText(/all current and future members of Product/)).toBeVisible()
    expect(shareEngram).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(shareEngram).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Share with project' }))
    await user.click(screen.getByRole('button', { name: 'Confirm access change' }))
    expect(shareEngram).toHaveBeenCalledWith({ engram_id: 'memory-1' })
    expect(changed).toHaveBeenCalledOnce()
  })
  it('retains the current visibility when the server refuses unsharing', async () => {
    vi.mocked(unshareEngram).mockRejectedValue(new Error('Permission changed'))
    const user = userEvent.setup(); const changed = vi.fn()
    wrap(<MemorySharing memory={{ ...memory, visibility_scope: 'project' }} user={owner} projects={[project]} onChanged={changed} />)
    await user.click(screen.getByRole('button', { name: 'Make private' }))
    expect(screen.getByText(/cannot be recalled/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Confirm access change' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Permission changed')
    expect(changed).not.toHaveBeenCalled()
  })
})
describe('project membership', () => {
  it('never loads the roster or account directory for a non-manager', () => {
    wrap(<ProjectAccess project={project} user={{ ...owner, user_id: memberID }} onClose={vi.fn()} />)
    expect(screen.getByText(/Only the project owner/)).toBeVisible()
    expect(listProjectMembers).not.toHaveBeenCalled()
    expect(listAccounts).not.toHaveBeenCalled()
  })
  it('protects the owner and lets a project owner add an existing account by ID', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    wrap(<ProjectAccess project={project} user={owner} onClose={vi.fn()} />)
    await screen.findByText('Owner · manages project access')
    const ownerCard = screen.getByRole('heading', { name: 'Alex' }).closest('section')!
    expect(within(ownerCard).queryByRole('button')).not.toBeInTheDocument()
    expect(listAccounts).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('Account ID'), memberID)
    await user.click(screen.getByRole('button', { name: 'Add member' }))
    await waitFor(() => expect(addProjectMember).toHaveBeenCalledWith({ project_id: 'product', payload: { user_id: memberID, role: 'viewer' } }))
    expect(await screen.findByRole('status')).toHaveTextContent('Project access granted')
    confirm.mockRestore()
  })
  it('offers administrator account names and preserves failed role changes for retry', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(updateProjectMember).mockRejectedValueOnce(new Error('Offline'))
    const user = userEvent.setup()
    wrap(<ProjectAccess project={project} user={{ ...owner, role: 'admin' }} onClose={vi.fn()} />)
    await screen.findByRole('heading', { name: 'Sam' })
    await user.selectOptions(screen.getByLabelText('Role for Sam'), 'editor')
    await user.click(screen.getByRole('button', { name: 'Save role' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
    expect(screen.getByLabelText('Role for Sam')).toHaveValue('editor')
    await user.click(screen.getByRole('button', { name: 'Save role' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Member role updated')
    confirm.mockRestore()
  })
  it('does not remove access when confirmation is cancelled', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    wrap(<ProjectAccess project={project} user={owner} onClose={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: 'Remove member' }))
    expect(removeProjectMember).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: memberID })).toBeVisible()
    confirm.mockRestore()
  })
})
