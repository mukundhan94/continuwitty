export const agents = [
  { id: 'codex', name: 'Codex' },
  { id: 'claude', name: 'Claude Code' },
  { id: 'copilot', name: 'Copilot CLI' },
  { id: 'vscode', name: 'VS Code' },
  { id: 'claude-desktop', name: 'Claude Desktop' },
] as const
export type AgentID = typeof agents[number]['id']

export function agentInstructions(agent: AgentID, origin: string) {
  const url = `${origin}/api/v1/mcp/stream`
  switch (agent) {
    case 'codex': return {
      location: 'Merge into ~/.codex/config.toml on your computer. Set CONTINUWITTY_TOKEN in the environment that launches Codex using the token above, then restart Codex. Keep the token out of shell history.',
      code: `[mcp_servers.continuwitty]\nurl = ${JSON.stringify(url)}\nbearer_token_env_var = "CONTINUWITTY_TOKEN"`,
      docs: 'https://developers.openai.com/codex/mcp/',
    }
    case 'claude': return {
      location: 'Merge this server entry into your Claude Code .mcp.json. Set CONTINUWITTY_TOKEN in the environment that launches Claude Code using the token above. Keep .mcp.json free of raw secrets and approve the server when prompted.',
      code: JSON.stringify({ mcpServers: { continuwitty: { type: 'http', url, headers: { Authorization: 'Bearer ${CONTINUWITTY_TOKEN}' } } } }, null, 2),
      docs: 'https://code.claude.com/docs/en/mcp',
    }
    case 'copilot': return {
      location: 'Run /mcp add in Copilot CLI on your computer. Choose an HTTP server, enter this URL, and add an Authorization header with Bearer followed by a space and your token. Protect the resulting user configuration; do not commit it to a repository.',
      code: `Server name: continuwitty\nType: HTTP\nURL: ${url}\nHeader name: Authorization\nHeader value: Bearer <your personal token>`,
      docs: 'https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers',
    }
    case 'vscode': return {
      location: 'Run “MCP: Open User Configuration” in VS Code. Merge these servers and inputs into the existing file, start the server, and enter your token when prompted.',
      code: JSON.stringify({ inputs: [{ type: 'promptString', id: 'continuwitty-token', description: 'Continuwitty personal token', password: true }], servers: { continuwitty: { type: 'http', url, headers: { Authorization: 'Bearer ${input:continuwitty-token}' } } } }, null, 2),
      docs: 'https://code.visualstudio.com/docs/copilot/customization/mcp-servers',
    }
    case 'claude-desktop': return {
      location: 'Use the Continuwitty CLI bridge on the computer running Claude Desktop. Save the token in an owner-only file and replace /absolute/path/token below. This requires a local Continuwitty CLI; a CLI installed only on the host cannot configure your computer. No local server or database needs to run.',
      code: `continuwitty integrate claude-desktop --url ${shellQuote(origin)} --token-file /absolute/path/token\ncontinuwitty integrate verify --url ${shellQuote(origin)} --token-file /absolute/path/token`,
      docs: 'https://modelcontextprotocol.io/docs/develop/connect-local-servers',
    }
  }
}
function shellQuote(value: string) { return "'" + value.replaceAll("'", "'\\''") + "'" }
