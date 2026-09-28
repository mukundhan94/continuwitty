import { createBdd } from 'playwright-bdd'
import { test, expect, signInIfNeeded } from '../support/fixtures'

const { Given, When, Then } = createBdd(test)
Given('I use the memory library', async ({ page }) => {
  await signInIfNeeded(page)
  await page.goto('/app/engrams')
  await expect(page.getByRole('heading', { name: 'Memories', exact: true })).toBeVisible()
})
When('I save a private memory without a session', async ({ page, scenarioState }) => {
  scenarioState.latestEngramTitle = `Library decision ${Date.now()}`
  await page.getByRole('button', { name: 'New memory', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill(scenarioState.latestEngramTitle)
  await page.getByLabel('Content', { exact: true }).fill('Use project-scoped agent tokens. Keep a rollback plan before each release.')
  await page.getByRole('button', { name: 'Save memory', exact: true }).click()
  await expect(page.getByRole('heading', { name: scenarioState.latestEngramTitle })).toBeVisible()
  await expect(page.getByText('Private memory', { exact: true })).toBeVisible()
})
Then('I can read and search that memory', async ({ page, scenarioState }) => {
  await expect(page.getByText('Use project-scoped agent tokens. Keep a rollback plan before each release.')).toBeVisible()
  await page.getByRole('button', { name: '← All memories' }).click()
  await page.getByRole('searchbox').fill(scenarioState.latestEngramTitle!)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByRole('heading', { name: scenarioState.latestEngramTitle! })).toBeVisible()
})
Then('session controls stay hidden', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'Sessions', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Create Session/i })).toHaveCount(0)
  await page.goto('/app/sessions/hidden/chat')
  await expect(page).toHaveURL(/\/app\/workspace$/)
  await expect(page.getByRole('heading', { name: 'Memories', exact: true })).toBeVisible()
})
When('I open the library on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
})
Then('the library fits the screen in both themes', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Memories', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: /Switch to .* theme/ }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await expect(page.getByRole('button', { name: 'New memory', exact: true })).toBeVisible()
})
When('I edit and archive that memory', async ({ page, scenarioState }) => {
  await page.getByRole('button', { name: 'Edit memory', exact: true }).click()
  await page.getByLabel('Content', { exact: true }).fill('Updated release decision: verify backups before deployment.')
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(page.getByText('Updated release decision: verify backups before deployment.', { exact: true })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Archive memory', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Memory archived', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'All memories', exact: true }).click()
  await expect(page.getByRole('heading', { name: scenarioState.latestEngramTitle!, exact: true })).toHaveCount(0)
})
Then('I can restore it from archived memories', async ({ page, scenarioState }) => {
  await page.getByRole('button', { name: 'Archived memories', exact: true }).click()
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: scenarioState.latestEngramTitle!, exact: true }) }).last()
  await card.getByRole('button', { name: 'Restore memory', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Restored')
  await page.getByRole('button', { name: '← All memories', exact: true }).click()
  await page.getByRole('heading', { name: scenarioState.latestEngramTitle!, exact: true }).click()
  await expect(page.getByText('Updated release decision: verify backups before deployment.', { exact: true })).toBeVisible()
})
