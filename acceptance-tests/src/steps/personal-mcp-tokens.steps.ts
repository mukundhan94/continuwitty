import { request, type APIRequestContext, type APIResponse } from '@playwright/test'
import { Then, expect } from '../support/fixtures'
import { acceptanceEnv } from '../support/env'

type Token = { token: string; token_id: string }
type TeamFixture = { userID: string; username: string; projectID: string; memoryID: string }
const password = 'Personal-token-test-only-123'
async function successful(response: APIResponse) {
  expect(response.ok(), `HTTP ${response.status()} from ${response.url()}`).toBe(true)
  return response.json()
}
async function createFixture(admin: APIRequestContext): Promise<TeamFixture> {
  const suffix = `${Date.now()}`
  const username = `token-user-${suffix}`, projectID = `token-team-${suffix}`
  const user = await successful(await admin.post('/api/v1/users', { data: { username, password, role: 'analyst' } }))
  await successful(await admin.post('/api/v1/projects', { data: { project_id: projectID, name: projectID } }))
  await successful(await admin.post(`/api/v1/projects/${projectID}/members`, { data: { user_id: user.user_id, role: 'editor' } }))
  const memory = await successful(await admin.post('/api/v1/engrams', { data: { project_id: projectID, title: 'Shared context', detailed_summary_markdown: 'Team shared context', visibility_scope: 'project' } }))
  return { userID: user.user_id, username, projectID, memoryID: memory.engram_id }
}
async function login(client: APIRequestContext, username: string) {
  const csrf = await successful(await client.get('/api/v1/session/csrf'))
  await successful(await client.post('/api/v1/session/login', { data: { username, password, csrf_token: csrf.csrf_token } }))
}
async function issue(client: APIRequestContext, policy: Record<string, unknown> = {}): Promise<Token> {
  return successful(await client.post('/api/v1/mcp/tokens', { data: { name: 'Personal agent', scope: 'write', expires_in_days: 365, ...policy } }))
}
async function mcp(client: APIRequestContext, token: Token, method: string, params: Record<string, unknown> = {}) {
  return client.post('/api/v1/mcp/stream', { headers: { Authorization: `Bearer ${token.token}`, Accept: 'application/json' }, data: { jsonrpc: '2.0', id: 'personal-token-test', method, params } })
}
async function verifyOwnership(admin: APIRequestContext, member: APIRequestContext, token: Token) {
  const own = await successful(await member.get('/api/v1/mcp/tokens'))
  expect(own.some((item: Token) => item.token_id === token.token_id)).toBe(true)
  expect(own.every((item: Record<string, unknown>) => !('token' in item) && !('token_secret_hash' in item))).toBe(true)
  const others = await successful(await admin.get('/api/v1/mcp/tokens'))
  expect(others.some((item: Token) => item.token_id === token.token_id)).toBe(false)
  expect((await admin.post(`/api/v1/mcp/tokens/${token.token_id}/revoke`, { data: {} })).status()).toBe(404)
  const adminToken = await issue(admin)
  expect((await member.post(`/api/v1/mcp/tokens/${adminToken.token_id}/revoke`, { data: {} })).status()).toBe(404)
  await successful(await admin.post(`/api/v1/mcp/tokens/${adminToken.token_id}/revoke`, { data: {} }))
}
async function verifyRestrictions(client: APIRequestContext, member: APIRequestContext, fixture: TeamFixture) {
  const create = { project_id: fixture.projectID, title: 'Agent memory', detailed_summary_markdown: 'Scoped write test' }
  const read = await issue(member, { scope: 'read' })
  expect((await successful(await mcp(client, read, 'engram.create', create))).error.code).toBe(-32003)
  const toolLimited = await issue(member, { allowed_tools: ['engram.query'] })
  expect((await successful(await mcp(client, toolLimited, 'engram.create', create))).error.code).toBe(-32003)
  const projectLimited = await issue(member, { allowed_project_ids: ['different-project'] })
  expect((await successful(await mcp(client, projectLimited, 'engram.create', create))).error.code).toBe(-32003)
  expect((await member.post('/api/v1/mcp/tokens', { data: { name: 'Too long', expires_in_days: 366 } })).status()).toBe(400)
}
async function verifyMembership(clients: { admin: APIRequestContext; member: APIRequestContext; anonymous: APIRequestContext }, fixture: TeamFixture, token: Token) {
  const { admin, anonymous } = clients
  const params = { engram_id: fixture.memoryID }
  expect((await successful(await mcp(anonymous, token, 'engram.rehydrate', params))).error).toBeUndefined()
  const write = { project_id: fixture.projectID, title: 'Personal write', detailed_summary_markdown: 'Created by member token' }
  expect((await successful(await mcp(anonymous, token, 'engram.create', write))).error).toBeUndefined()
  expect((await successful(await mcp(anonymous, token, 'engram.curation_list', {}))).error).toBeDefined()
  await successful(await admin.patch(`/api/v1/projects/${fixture.projectID}/members/${fixture.userID}`, { data: { role: 'viewer' } }))
  expect((await successful(await mcp(anonymous, token, 'engram.create', write))).error).toBeDefined()
  expect((await successful(await mcp(anonymous, token, 'engram.rehydrate', params))).error).toBeUndefined()
  const removed = await admin.delete(`/api/v1/projects/${fixture.projectID}/members/${fixture.userID}`)
  expect(removed.ok()).toBe(true)
  expect((await successful(await mcp(anonymous, token, 'engram.rehydrate', params))).error).toBeDefined()
}
async function verifyRevocation(clients: { admin: APIRequestContext; member: APIRequestContext; anonymous: APIRequestContext }, fixture: TeamFixture, token: Token) {
  const { admin, member, anonymous } = clients
  await successful(await member.post(`/api/v1/mcp/tokens/${token.token_id}/revoke`, { data: {} }))
  expect((await mcp(anonymous, token, 'tools/list')).status()).toBe(401)
  const active = await issue(member)
  expect((await mcp(anonymous, active, 'tools/list')).ok()).toBe(true)
  await successful(await admin.patch(`/api/v1/users/${fixture.userID}`, { data: { is_active: false } }))
  expect((await mcp(anonymous, active, 'tools/list')).status()).toBe(401)
  expect((await member.get('/api/v1/mcp/tokens')).status()).toBe(401)
}
Then('personal MCP credentials enforce ownership, membership, scope and account status', async ({ page }) => {
  const member = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  const anonymous = await request.newContext({ baseURL: acceptanceEnv.webBaseUrl })
  const admin = page.request
  try {
    const fixture = await createFixture(admin)
    await login(member, fixture.username)
    expect((await anonymous.get('/api/v1/mcp/tokens')).status()).toBe(401)
    const token = await issue(member)
    await verifyOwnership(admin, member, token)
    await verifyRestrictions(anonymous, member, fixture)
    await verifyMembership({ admin, member, anonymous }, fixture, token)
    await verifyRevocation({ admin, member, anonymous }, fixture, token)
  } finally { await member.dispose(); await anonymous.dispose() }
})
