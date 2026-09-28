import { request, type APIRequestContext, type Page } from '@playwright/test'
import { Then, expect } from '../support/fixtures'
import { acceptanceEnv } from '../support/env'

const password = 'Users-acceptance-only-123'
async function memberCredential(admin: APIRequestContext, member: APIRequestContext, username: string) {
  const created = await admin.post('/api/v1/users', { data: { username, password, role: 'viewer' } })
  expect(created.ok()).toBe(true)
  const csrf = await (await member.get('/api/v1/session/csrf')).json()
  expect((await member.post('/api/v1/session/login', { data: { username, password, csrf_token: csrf.csrf_token } })).ok()).toBe(true)
  expect((await member.get('/api/v1/users')).status()).toBe(403)
  const issued = await member.post('/api/v1/mcp/tokens', { data: { name: 'User status test', scope: 'write', expires_in_days: 365 } })
  expect(issued.ok()).toBe(true)
  return (await issued.json()).token as string
}
async function verifyStatus(page: Page, client: APIRequestContext, token: string) {
  const mcp = () => client.post('/api/v1/mcp/stream', { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, data: { jsonrpc: '2.0', id: 'user-test', method: 'tools/list' } })
  expect((await mcp()).status()).toBe(200)
  await page.getByRole('button', { name: 'Deactivate account' }).click()
  await expect(page.getByText('Inactive · viewer')).toBeVisible()
  expect((await mcp()).status()).toBe(401)
  await page.getByRole('button', { name: 'Reactivate account' }).click()
  await expect(page.getByText('Active · viewer')).toBeVisible()
  expect((await mcp()).status()).toBe(200)
}
Then('the Users screen controls account roles and live MCP access', async ({ page }) => {
  const member = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  const anonymous = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  const username = `users-ui-${Date.now()}`
  try {
    const token = await memberCredential(page.request, member, username)
    await page.goto('/app/admin/users')
    await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible()
    await page.getByRole('searchbox').fill(username)
    await page.getByRole('button', { name: 'Search users' }).click()
    await expect(page.getByRole('heading', { name: username, exact: true })).toBeVisible()
    page.on('dialog', dialog => dialog.accept())
    await verifyStatus(page, anonymous, token)
    await page.getByLabel(`Role for ${username}`).selectOption('analyst')
    await page.getByRole('button', { name: 'Save role' }).click()
    await expect(page.getByText('Active · analyst')).toBeVisible()
    const project = await member.post('/api/v1/projects', { data: { project_id: username, name: 'New creator project' } })
    expect(project.ok()).toBe(true)
    await expect(page.getByRole('link', { name: 'Manage project access' })).toHaveAttribute('href', '/app/projects')
  } finally { await member.dispose(); await anonymous.dispose() }
})
