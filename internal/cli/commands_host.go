//go:build !client

package cli

import (
	"context"
	"fmt"
)

const usage = `Usage: continuwitty <command>

  menubar   Open the native macOS companion app
  memory    Capture and retrieve local engrams as JSON
  serve     Start the API, MCP endpoint, and bundled web UI (localhost:8000)
  mcp       Serve MCP over stdio using an existing Continuwitty API
  integrate Connect Claude Code, Codex, Copilot CLI, or VS Code
  token     Create, import, list, or revoke MCP tokens
  credentials  Show the managed local web login
  version   Print the CLI version

mcp flags:
  --url      API base URL (CONTINUWITTY_URL; default http://127.0.0.1:8000)
  --timeout  Per-request timeout (default 2m)

Set ENGRAM_MCP_TOKEN to an existing MCP personal access token.
serve manages a private native Postgres 17 database on macOS.
Set DATABASE_URL to use an external database instead.
mcp requires a running API. Logs go to stderr.
`

func (c commandIO) localCommand(ctx context.Context, args []string) error {
	switch args[0] {
	case "credentials":
		return runCredentials(args[1:], c.out, c.diagnostics)
	case "serve":
		return runServe(ctx, args[1:], c.diagnostics)
	case "memory":
		return c.runMemory(ctx, args[1:])
	case "menubar":
		return runMenubar(ctx, args[1:], c.out)
	default:
		return fmt.Errorf("unknown command %q; run continuwitty help", args[0])
	}
}
