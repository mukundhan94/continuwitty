//go:build client

package cli

import (
	"context"
	"fmt"
)

const usage = `Usage: continuwitty-client <command>

Client-only edition: connect agents to an existing Continuwitty server.
No local server, database, web UI, or administrator login is included.

  mcp        Serve the remote MCP connection over stdio
  integrate  Configure agents, inspect setup, or verify MCP
  token      Import an existing personal token from stdin
  version    Print the CLI version

Get a personal token from your server's /app/tokens page, then:
  pbpaste | continuwitty-client token import --output ~/.config/continuwitty/team.token
  continuwitty-client integrate claude --url https://memory.example.com --token-file ~/.config/continuwitty/team.token

Use 'continuwitty-client help <command>' for flags. Remote servers require HTTPS.
`

func (c commandIO) localCommand(_ context.Context, args []string) error {
	return fmt.Errorf("%q is not available in the client-only edition; host commands require the full Continuwitty installation", args[0])
}

func (c commandIO) runHostToken(_ context.Context, _ []string) error {
	return fmt.Errorf("the client-only edition imports existing tokens; create or revoke personal tokens on your server's /app/tokens page")
}
