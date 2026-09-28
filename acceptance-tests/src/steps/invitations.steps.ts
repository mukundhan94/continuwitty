import { type Page } from '@playwright/test'
import { acceptanceEnv } from '../support/env'
import { When, Then, expect, signInWithCredentials, waitForAppShell } from '../support/fixtures'

let link = '', username = '', project = ''
const password = 'Invited-teammate-password-123'
When('I create a single-use teammate invitation', async ({ page }) => {
  const suffix = Date.now(); username = `invited-${suffix}`; project = `invite-team-${suffix}`
  const created = await page.request.post('/api/v1/projects', { data: { project_id: project, name: project } })
  expect(created.ok()).toBe(true)
  await page.goto('/app/admin/invitations')
  await page.getByLabel('Server address').fill(acceptanceEnv.webBaseUrl)
  await page.getByLabel('New username').fill(username)
  await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption(project)
  await page.getByRole('combobox', { name: 'Project access', exact: true }).selectOption('editor')
  await page.getByRole('button', { name: 'Create invitation', exact: true }).click()
  link = await page.getByLabel('Invitation link').inputValue()
  expect(link).toContain(`${new URL(acceptanceEnv.webBaseUrl).origin}/invite#`)
  const listed = await page.request.get('/api/v1/invitations')
  expect(await listed.text()).not.toContain(link.split('#')[1])
})
async function verifyPersonalConnection(page: Page) {
  await signInWithCredentials(page, username, password); await waitForAppShell(page)
  const me = await (await page.request.get('/api/v1/me')).json()
  expect(me.username).toBe(username); expect(me.role).toBe('viewer')
  const projects = await (await page.request.get('/api/v1/projects')).json()
  expect(projects.map((item: { project_id: string }) => item.project_id)).toEqual([project])
  expect((await page.request.post('/api/v1/invitations', { data: {} })).status()).toBe(403)
  const created = await page.request.post('/api/v1/mcp/tokens', { data: { name: 'Invited agent', scope: 'write', expires_in_days: 365, allowed_project_ids: [project] } })
  expect(created.ok()).toBe(true)
  const token = await created.json()
  const call = await page.request.post('/api/v1/mcp/stream', { headers: { Authorization: `Bearer ${token.token}`, Accept: 'application/json' }, data: { jsonrpc: '2.0', id: 'invite', method: 'engram.create', params: { project_id: project, title: 'Invited agent context', detailed_summary_markdown: 'Editor membership from invitation' } } })
  expect(call.ok()).toBe(true); expect((await call.json()).error).toBeUndefined()
}
Then('the teammate can accept once and connect with their own MCP token', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  const page = await context.newPage()
  try {
    await page.goto(link)
    await expect(page.getByRole('heading', { name: `Set up ${username}` })).toBeVisible()
    expect(new URL(page.url()).hash).toBe('')
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create my account', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Account ready' })).toBeVisible()
    const replay = await page.request.post('/api/v1/invitations/accept', { data: { token: link.split('#')[1], password } })
    expect(replay.status()).toBe(404)
    await page.getByRole('link', { name: 'Continue to sign in' }).click()
    await verifyPersonalConnection(page)
  } finally { await context.close() }
})
Then('I can revoke a pending invitation', async ({ page, browser }) => {
  await page.goto('/app/admin/invitations')
  const pending = `revoked-${Date.now()}`
  await page.getByLabel('New username').fill(pending)
  await page.getByRole('button', { name: 'Create invitation', exact: true }).click()
  const revokedLink = await page.getByLabel('Invitation link').inputValue()
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: pending, exact: true }) })
  page.once('dialog', dialog => dialog.accept())
  await card.getByRole('button', { name: 'Revoke invitation' }).click()
  await expect(card.getByText(/Revoked/)).toBeVisible()
  await expect(page.getByLabel('Invitation link')).toHaveCount(0)
  const context = await browser.newContext({ baseURL: acceptanceEnv.webBaseUrl }); const recipient = await context.newPage()
  try { await recipient.goto(revokedLink); await expect(recipient.getByRole('alert')).toContainText('unavailable'); await expect(recipient.getByRole('button', { name: 'Create my account' })).toHaveCount(0) }
  finally { await context.close() }
})
