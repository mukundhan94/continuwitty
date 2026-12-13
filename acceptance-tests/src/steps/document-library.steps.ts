import { request, type APIRequestContext } from '@playwright/test'
import { Given, When, Then, expect, signInIfNeeded } from '../support/fixtures'
import { acceptanceEnv } from '../support/env'

When('I add a reference document from pasted text', async ({ page, scenarioState }) => {
  scenarioState.latestEngramTitle = `Reference guide ${Date.now()}`
  await page.getByRole('link', { name: 'Documents', exact: true }).click()
  await page.getByRole('button', { name: 'Add a document', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill(scenarioState.latestEngramTitle)
  await page.getByLabel('Or paste text', { exact: true }).fill('Before deployment, verify the backups.\nAfter deployment, record the rollback result.')
  await page.getByRole('button', { name: 'Add document', exact: true }).click()
  await expect(page.getByRole('heading', { name: scenarioState.latestEngramTitle, exact: true })).toBeVisible()
})
Then('I can read its full indexed text and find a passage', async ({ page, scenarioState }) => {
  await expect(page.getByText(/Before deployment, verify the backups\.\s+After deployment, record the rollback result\./)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy document text' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: scenarioState.latestEngramTitle!, exact: true })).toBeVisible()
  await page.getByRole('button', { name: '← All documents', exact: true }).click()
  await page.getByRole('searchbox').fill('rollback result')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button').filter({ has: page.getByRole('heading', { name: scenarioState.latestEngramTitle!, exact: true }) }).first().click()
  await expect(page.getByRole('button', { name: 'Copy document text' })).toBeVisible()
})

let projectID = '', userID = '', username = '', sharedID = '', privateID = ''
const password = 'Document-test-only-123'
async function withReader(action: (client: APIRequestContext) => Promise<void>) {
  const client = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  try {
    const csrf = await (await client.get('/api/v1/session/csrf')).json()
    const login = await client.post('/api/v1/session/login', { data: { username, password, csrf_token: csrf.csrf_token } })
    expect(login.ok()).toBe(true)
    await action(client)
  } finally { await client.dispose() }
}
Given('document access fixtures exist in separate projects', async ({ page }) => {
  await signInIfNeeded(page)
  const suffix = Date.now()
  projectID = `doc-private-${suffix}`; username = `doc-reader-${suffix}`
  const user = await page.request.post('/api/v1/users', { data: { username, password, role: 'analyst' } })
  expect(user.ok()).toBe(true); userID = (await user.json()).user_id
  for (const id of [projectID, `${projectID}-other`]) {
    const result = await page.request.post('/api/v1/projects', { data: { project_id: id, name: id } }); expect(result.ok()).toBe(true)
  }
  const unrelated = await page.request.post(`/api/v1/projects/${projectID}-other/members`, { data: { user_id: userID, role: 'viewer' } }); expect(unrelated.ok()).toBe(true)
  const shared = await page.request.post('/api/v1/ingestion/text', { data: { project_id: projectID, title: 'Shared reference', text: 'Project bounded information.', visibility_scope: 'project' } })
  expect(shared.ok()).toBe(true); sharedID = (await shared.json()).document.document_id
  const privateDoc = await page.request.post('/api/v1/ingestion/text', { data: { project_id: projectID, title: 'Private reference', text: 'Owner only information.', visibility_scope: 'private' } })
  expect(privateDoc.ok()).toBe(true); privateID = (await privateDoc.json()).document.document_id
})
Then('an unrelated project member cannot list or open the document', async () => {
  await withReader(async client => {
    const list = await client.get(`/api/v1/ingestion/documents?project_id=${projectID}`)
    expect(list.ok()).toBe(true); expect(await list.json()).toEqual([])
    expect((await client.get(`/api/v1/ingestion/documents/${sharedID}`)).status()).toBe(404)
    expect((await client.get(`/api/v1/ingestion/documents/${privateID}`)).status()).toBe(404)
  })
})
Then('an active member can read only the project-shared document', async ({ page }) => {
  const grant = await page.request.post(`/api/v1/projects/${projectID}/members`, { data: { user_id: userID, role: 'viewer' } }); expect(grant.ok()).toBe(true)
  await withReader(async client => {
    const shared = await client.get(`/api/v1/ingestion/documents/${sharedID}`)
    expect(shared.ok()).toBe(true); expect((await shared.json()).content_text).toBe('Project bounded information.')
    expect((await client.get(`/api/v1/ingestion/documents/${privateID}`)).status()).toBe(404)
  })
})
Then('revoking membership removes document access', async ({ page }) => {
  expect((await page.request.delete(`/api/v1/projects/${projectID}/members/${userID}`)).ok()).toBe(true)
  await withReader(async client => {
    expect((await client.get(`/api/v1/ingestion/documents/${sharedID}`)).status()).toBe(404)
    const list = await client.get(`/api/v1/ingestion/documents?project_id=${projectID}`); expect(await list.json()).toEqual([])
  })
})
