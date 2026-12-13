import { describe, expect, it } from 'vitest'
import { agentInstructions } from './agentInstructions'

describe('remote agent configuration', () => {
  it('uses the visited host and an environment reference for Codex', () => {
    const { code } = agentInstructions('codex', 'https://context.example.com')
    expect(code).toContain('url = "https://context.example.com/api/v1/mcp/stream"')
    expect(code).toContain('bearer_token_env_var = "CONTINUWITTY_TOKEN"')
    expect(code).not.toContain('localhost')
  })
  it('produces mergeable Claude configuration without embedding a secret', () => {
    const config = JSON.parse(agentInstructions('claude', 'https://context.example.com').code)
    expect(config.mcpServers.continuwitty).toEqual({ type: 'http', url: 'https://context.example.com/api/v1/mcp/stream', headers: { Authorization: 'Bearer ${CONTINUWITTY_TOKEN}' } })
  })
  it('prompts privately for the VS Code credential', () => {
    const config = JSON.parse(agentInstructions('vscode', 'https://context.example.com').code)
    expect(config.inputs[0].password).toBe(true)
    expect(config.servers.continuwitty.headers.Authorization).toBe('Bearer ${input:continuwitty-token}')
  })
  it('uses the remote origin for the Desktop bridge', () => {
    const { code, location } = agentInstructions('claude-desktop', 'https://context.example.com')
    expect(code).toContain("--url 'https://context.example.com'")
    expect(code).toContain('--token-file /absolute/path/token')
    expect(location).toContain('a CLI installed only on the host cannot configure your computer')
  })
})
