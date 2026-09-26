import { request, type APIRequestContext, type Page } from '@playwright/test'
import { Given, When, Then, expect, signInIfNeeded } from '../support/fixtures'
import { acceptanceEnv } from '../support/env'

let projectID = ''
let username = ''
let memberID = ''
let memoryID = ''
const password = 'Library-test-only-123'

async function teammateRead(): Promise<number> {
  const client = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  try {
    await loginTeammate(client)
    return (await client.get(`/api/v1/engrams/${memoryID}/rehydrate`)).status()
  } finally { await client.dispose() }
}
async function loginTeammate(client: APIRequestContext) {
  const csrf = await (await client.get('/api/v1/session/csrf')).json()
  const response = await client.post('/api/v1/session/login', { data: { username, password, csrf_token: csrf.csrf_token } })
  expect(response.ok()).toBe(true)
}
async function openProjectAccess(page: Page) {
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: projectID, exact: true }) })
  await card.getByRole('button', { name: 'Manage access', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Project access', exact: true })).toBeVisible()
}
Given('I have a private memory and an existing teammate account', async ({ page }) => {
  await signInIfNeeded(page)
  projectID = `sharing-${Date.now()}`; username = `teammate-${Date.now()}`
  const created = await page.request.post('/api/v1/users', { data: { username, password, role: 'analyst' } })
  expect(created.ok()).toBe(true); memberID = (await created.json()).user_id
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill(projectID)
  await page.getByLabel('Project ID', { exact: true }).fill(projectID)
  await page.getByRole('button', { name: 'Create project', exact: true }).click()
  await page.getByRole('button', { name: 'New memory', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Team release decision')
  await page.getByLabel('Content', { exact: true }).fill('Verify backups before deployment.')
  await page.getByRole('button', { name: 'Save memory', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Team release decision' })).toBeVisible()
  memoryID = new URL(page.url()).pathname.split('/').at(-1)!
  expect(await teammateRead()).toBe(404)
})
When('I grant the teammate project access from the library', async ({ page }) => {
  await openProjectAccess(page)
  await page.getByLabel('Account', { exact: true }).selectOption(memberID)
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Add member', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Project access granted.')
  expect(await teammateRead()).toBe(404)
})
Then('sharing the memory allows the teammate to read it', async ({ page }) => {
  await page.goto(`/app/engrams/${memoryID}`)
  await page.getByRole('button', { name: 'Share with project', exact: true }).click()
  await expect(page.getByText(/all current and future members/)).toBeVisible()
  await page.getByRole('button', { name: 'Confirm access change', exact: true }).click()
  await expect(page.getByText('Shared with project', { exact: true })).toBeVisible()
  expect(await teammateRead()).toBe(200)
})
Then('making it private removes the teammate\'s access', async ({ page }) => {
  await page.getByRole('button', { name: 'Make private', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm access change', exact: true }).click()
  await expect(page.getByText('Private memory', { exact: true })).toBeVisible()
  expect(await teammateRead()).toBe(404)
})
Then('I can remove the teammate from the project', async ({ page }) => {
  await openProjectAccess(page)
  const member = page.locator('section').filter({ has: page.getByRole('heading', { name: username, exact: true }) })
  page.once('dialog', dialog => dialog.accept())
  await member.getByRole('button', { name: 'Remove member', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Project access removed.')
  await expect(page.getByRole('heading', { name: username, exact: true })).toHaveCount(0)
  const members = await page.request.get(`/api/v1/projects/${projectID}/members`)
  expect((await members.json()).some((item: { user_id: string }) => item.user_id === memberID)).toBe(false)
})
