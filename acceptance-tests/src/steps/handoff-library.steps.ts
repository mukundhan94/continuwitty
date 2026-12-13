import { readFile } from 'node:fs/promises'
import { Given, When, Then, expect } from '../support/fixtures'

Given('a handoff project has memories and a document', async ({ page }) => {
  const project = `handoff-${Date.now()}`
  const created = await page.request.post('/api/v1/projects', { data: { project_id: project, name: project } })
  expect(created.ok()).toBe(true)
  for (const [title, body] of [['Deployment decision', 'Use a staged rollout.'], ['Unselected secret', 'Do not include this unrelated content.']]) {
    const response = await page.request.post('/api/v1/engrams', { data: { project_id: project, title, detailed_summary_markdown: body, visibility_scope: 'private' } })
    expect(response.ok()).toBe(true)
  }
  const doc = await page.request.post('/api/v1/ingestion/text', { data: { project_id: project, title: 'Rollback guide', text: 'Restore the previous build if the health check fails.', visibility_scope: 'private' } })
  expect(doc.ok()).toBe(true)
  await page.reload()
  await page.getByLabel('Current project').selectOption(project)
  await page.getByRole('link', { name: 'Transfer', exact: true }).click()
})
When('I compose a handoff with selected context', async ({ page }) => {
  await page.getByRole('button', { name: 'Create a handoff', exact: true }).click()
  await page.getByLabel('Handoff title', { exact: true }).fill('Release to operations')
  await page.getByLabel('Instructions for the recipient', { exact: true }).fill('Verify the release and record the result.')
  await page.getByRole('checkbox', { name: /Deployment decision/ }).check()
  await page.getByRole('button', { name: 'Documents', exact: true }).click()
  await page.getByRole('checkbox', { name: /Rollback guide/ }).check()
  await page.getByRole('button', { name: 'Review handoff', exact: true }).click()
  await expect(page.getByLabel('Handoff preview')).toContainText('Use a staged rollout.')
})
Then('the handoff download contains exactly the reviewed context', async ({ page }) => {
  const preview = await page.getByLabel('Handoff preview').inputValue()
  expect(preview).toContain('Restore the previous build')
  expect(preview).toContain('Verify the release and record the result.')
  expect(preview).not.toContain('Unselected secret')
  await expect(page.getByRole('button', { name: 'Download Markdown' })).toBeDisabled()
  await page.getByRole('checkbox', { name: /I reviewed this content/ }).check()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download Markdown' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('continuwitty-handoff.md')
  const path = await download.path()
  expect(path).not.toBeNull()
  expect(await readFile(path!, 'utf8')).toBe(preview)
})
