import type { Page } from '@playwright/test'
import { Then, expect } from '../support/fixtures'

Then('I can follow the dashboard to create and verify an agent credential', async ({ page }) => {
  const tokenName = `Onboarding browser test ${Date.now()}`
  await page.goto('/login')
  await expect(page).toHaveURL(/\/app\/home$/)
  await expect(page.getByRole('heading', { name: /Welcome,/ })).toBeVisible()
  await captureThemes(page, 'home')
  await page.getByRole('link', { name: 'Connect an agent', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Create a personal token' })).toBeVisible()
  await page.getByLabel('Name', { exact: true }).fill(tokenName)
  await page.getByRole('button', { name: 'Create token', exact: true }).last().click()
  await page.getByRole('button', { name: 'Check credential', exact: true }).click()
  await expect(page.getByText(/Credential verified:/)).toContainText('not your agent installation')
  for (const agent of ['codex', 'claude', 'copilot', 'vscode', 'claude-desktop']) {
    await page.getByRole('combobox', { name: 'Agent', exact: true }).selectOption(agent)
    await expect(page.locator('pre')).not.toContainText('engram_mcp_')
  }
  await page.getByRole('combobox', { name: 'Agent', exact: true }).selectOption('vscode')
  await captureThemes(page, 'setup')
  await page.getByRole('button', { name: 'Done — hide token' }).click()
  await expect(page.getByLabel('Personal token')).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('Personal token')).toHaveCount(0)
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: `Revoke ${tokenName}` }).click()
})

async function captureThemes(page: Page, name: string) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    for (let theme = 0; theme < 2; theme++) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.screenshot({ path: `artifacts/onboarding-${name}-${width}-${theme}.png`, fullPage: true })
      await page.getByRole('button', { name: /Switch to .* theme/ }).click()
    }
  }
}

Then('I can download the Claude Code skill without creating a credential', async ({ page }) => {
  await page.goto('/app/tokens')
  await page.getByText('Claude Code skill — remember and resume useful context', { exact: true }).click()
  const link = page.getByRole('link', { name: 'Download Claude Code skill' })
  const downloadEvent = page.waitForEvent('download')
  await link.click()
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('SKILL.md')
  const response = await page.request.get('/skills/continuwitty/SKILL.md')
  expect(response.ok()).toBe(true)
  const skill = await response.text()
  expect(skill).toMatch(/^---\nname: continuwitty\n/)
  expect(skill).not.toContain('engram_mcp_')
  await expect(page.getByLabel('Personal token')).toHaveCount(0)
})
