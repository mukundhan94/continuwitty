import type { Page } from '@playwright/test'

import { When, Then, expect, signInWithCredentials, waitForAppShell } from '../support/fixtures'
import { acceptanceEnv } from '../support/env'

type MockTokenSummary = {
  token_id: string
  name: string
  scope: 'read' | 'write'
  allowed_tools: string[]
  allowed_project_ids: string[]
  token_secret_hint: string
  expires_at: string
  last_used_at: string | null
  revoked_at: string | null
  created_at: string
  is_active: boolean
}

let mockTokens: MockTokenSummary[] = []
let createdTokenName: string | null = null
let createdViewerUsername: string | null = null
const createdViewerPassword = 'viewerpass123'
const adminUsername = 'admin'
const adminPassword = 'admin123'

async function ensureAdminSession(page: Page) {
  const meResponse = await page.request.get('/api/v1/me')
  if (meResponse.ok()) {
    const me = (await meResponse.json()) as { role?: string }
    if (me.role === 'admin') {
      return
    }
  }

  const logoutButton = page.getByRole('button', { name: /^(Logout|Sign out)$/i })
  if (await logoutButton.isVisible().catch(() => false)) {
    await logoutButton.click()
  }
  await page.context().clearCookies()

  await signInWithCredentials(page, adminUsername, adminPassword)
}

async function installMcpTokenMocks(page: Page): Promise<void> {
  mockTokens = []
  await page.route('**/api/v1/mcp/tokens', async (route) => {
    const request = route.request()
    if (request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTokens),
      })
      return
    }
    if (request.method() === 'POST') {
      const payload = (request.postDataJSON() || {}) as {
        name?: string
        scope?: 'read' | 'write'
        allowed_tools?: string[]
        allowed_project_ids?: string[]
      }
      const tokenId = `token-${Date.now()}-${Math.floor(Math.random() * 10_000)}`
      const createdAt = new Date().toISOString()
      const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
      const summary: MockTokenSummary = {
        token_id: tokenId,
        name: (payload.name || '').trim(),
        scope: payload.scope === 'write' ? 'write' : 'read',
        allowed_tools: Array.isArray(payload.allowed_tools) ? payload.allowed_tools : [],
        allowed_project_ids: Array.isArray(payload.allowed_project_ids) ? payload.allowed_project_ids : [],
        token_secret_hint: 'demo...hint',
        expires_at: expiresAt,
        last_used_at: null,
        revoked_at: null,
        created_at: createdAt,
        is_active: true,
      }
      mockTokens.unshift(summary)
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          ...summary,
          token: `engram_mcp_${tokenId.replace(/-/g, '')}_secret`,
        }),
      })
      return
    }
    await route.fallback()
  })

  await page.route('**/api/v1/mcp/tokens/*/revoke', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST') {
      await route.fallback()
      return
    }
    const tokenId = request.url().split('/').slice(-2)[0]
    mockTokens = mockTokens.map((item) =>
      item.token_id === tokenId
        ? {
            ...item,
            revoked_at: new Date().toISOString(),
            is_active: false,
          }
        : item,
    )
    const updated = mockTokens.find((item) => item.token_id === tokenId)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(updated),
    })
  })
}

function adminTokensRoute(): string {
  const base = acceptanceEnv.webBaseUrl.endsWith('/')
    ? acceptanceEnv.webBaseUrl
    : `${acceptanceEnv.webBaseUrl}/`
  return new URL('/app/admin/tokens', base).toString()
}

When('I open the admin MCP token manager', async ({ page }) => {
  await ensureAdminSession(page)
  await installMcpTokenMocks(page)
  await page.goto(adminTokensRoute(), { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Connect an agent', exact: true }).click()
})

Then('I should see MCP tool and project choices', async ({ page }) => {
  await expect(page.getByLabel('All projects I can access')).toBeVisible()
  await page.getByText('Advanced: restrict individual tools', { exact: true }).click()
  await expect(page.getByLabel('engram_query', { exact: true })).toBeVisible()
})

When('I choose project and tool restrictions and create a new MCP token', async ({ page }) => {
  createdTokenName = `acceptance-admin-token-${Date.now()}`
  await page.getByLabel('Name', { exact: true }).fill(createdTokenName)
  await page.getByRole('combobox', { name: 'Access', exact: true }).selectOption('write')
  await page.getByLabel('engram_query', { exact: true }).check()
  const choices = page.locator('fieldset').filter({ has: page.locator('legend', { hasText: 'Projects' }) }).last()
  await choices.getByRole('checkbox').nth(1).check()
  await page.getByRole('button', { name: 'Create token', exact: true }).last().click()
})

Then('I should see the one-time MCP token value and a persisted token row', async ({ page }) => {
  await expect(page.getByLabel('Personal token')).toHaveValue(/engram_mcp_/)
  await expect(page.getByRole('heading', { name: createdTokenName!, exact: true })).toBeVisible()
})

Then('I can create and revoke my own personal MCP token', async ({ page }) => {
  await page.goto('/app/tokens', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'Access tokens', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'System health' })).toHaveCount(0)
  const name = `Personal reader ${Date.now()}`
  await page.getByRole('button', { name: 'Connect an agent', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Expires after').selectOption('365')
  await page.getByLabel('All projects I can access').check()
  await page.getByRole('button', { name: 'Create token', exact: true }).last().click()
  await expect(page.getByLabel('Personal token')).toBeVisible()
  await page.getByRole('button', { name: 'Check credential', exact: true }).click()
  await expect(page.getByText(/Credential verified: MCP initialization succeeded/)).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: `Revoke ${name}`, exact: true }).click()
  await expect(page.getByText('Revoked', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Personal token')).toHaveCount(0)
})

When('I create a viewer user for admin token UI checks', async ({ page }) => {
  createdViewerUsername = `viewer_acceptance_${Date.now()}`

  const response = await page.request.post('/api/v1/users', {
    data: {
      username: createdViewerUsername,
      password: createdViewerPassword,
      role: 'viewer',
      is_active: true,
    },
  })
  expect(response.ok()).toBeTruthy()
})

When('I sign out and sign in as the created viewer', async ({ page }) => {
  if (!createdViewerUsername) {
    throw new Error('Missing created viewer username')
  }

  const logoutButton = page.getByRole('button', { name: /^(Logout|Sign out)$/i })
  if (await logoutButton.isVisible().catch(() => false)) {
    await logoutButton.click()
  }
  await page.context().clearCookies()
  await signInWithCredentials(page, createdViewerUsername, createdViewerPassword)
  await waitForAppShell(page)
})
