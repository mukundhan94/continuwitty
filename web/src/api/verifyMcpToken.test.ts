import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifyMcpToken } from './verifyMcpToken'
afterEach(() => vi.restoreAllMocks())
function response(id: string, result: object) { return new Response(JSON.stringify({ jsonrpc: '2.0', id, result }), { headers: { 'Content-Type': 'application/json' } }) }
describe('browser credential verification', () => {
  it('initializes and lists tools with bearer authentication only', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response('initialize', { protocolVersion: '2024-11-05' })).mockResolvedValueOnce(response('tools/list', { tools: [{ name: 'engram_query' }] }))
    expect(await verifyMcpToken('secret')).toBe(1)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch).toHaveBeenCalledWith('/api/v1/mcp/stream', expect.objectContaining({ credentials: 'omit', redirect: 'error', headers: expect.objectContaining({ Authorization: 'Bearer secret' }) }))
  })
  it('does not fall back to a signed-in browser session for an invalid token', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 401 }))
    await expect(verifyMcpToken('invalid')).rejects.toThrow('HTTP 401')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('rejects malformed initialization and mismatched responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response('unexpected', {}))
    await expect(verifyMcpToken('secret')).rejects.toThrow('unexpected MCP response')
  })
})
