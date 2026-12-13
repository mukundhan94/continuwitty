import { parseMcpJsonRpcFrame } from './mcpClient'

async function request(token: string, method: string, params: Record<string, unknown>, signal: AbortSignal) {
  const response = await fetch('/api/v1/mcp/stream', {
    method: 'POST', credentials: 'omit', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: method, method, params }),
  })
  if (!response.ok) throw new Error(`Credential check failed (HTTP ${response.status}). Check whether the token has expired or been revoked.`)
  const frame = parseMcpJsonRpcFrame(await response.json())
  if ('error' in frame) throw new Error('MCP rejected the credential check. Review the token permissions and server status.')
  if (!('result' in frame) || frame.id !== method) throw new Error('The server returned an unexpected MCP response.')
  return frame.result
}
export async function verifyMcpToken(token: string): Promise<number> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  try {
    const initialized = await request(token, 'initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'continuwitty-browser-check', version: '1' } }, controller.signal)
    if (!initialized.protocolVersion) throw new Error('MCP initialization did not return a protocol version.')
    const result = await request(token, 'tools/list', {}, controller.signal)
    if (!Array.isArray(result.tools)) throw new Error('MCP did not return a tool list.')
    return result.tools.length
  } finally { window.clearTimeout(timeout) }
}
