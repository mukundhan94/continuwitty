// Package cli provides the local command boundary for the existing MCP service.
package cli

import (
	"context"
	"engram/internal/localstate"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const usage = `Usage: continuwitty <command>

  menubar   Open the native macOS companion app
  memory    Capture and retrieve local engrams as JSON
  serve     Start the API, MCP endpoint, and bundled web UI (localhost:8000)
  mcp       Serve MCP over stdio using an existing Continuwitty API
  integrate Connect Claude Code, Codex, Copilot CLI, or VS Code
  token     Create, list, or revoke MCP tokens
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

type commandIO struct {
	in               io.Reader
	out, diagnostics io.Writer
	getenv           func(string) string
}

func Run(ctx context.Context, args []string, in io.Reader, out, diagnostics io.Writer, getenv func(string) string, version string) error {
	return (commandIO{in, out, diagnostics, getenv}).run(ctx, args, version)
}

func (c commandIO) run(ctx context.Context, args []string, version string) error {
	if len(args) > 1 && args[0] == "help" {
		return c.run(ctx, append(args[1:], "--help"), version)
	}
	if rootHelp(args) {
		_, err := io.WriteString(c.out, usage)
		return err
	}
	return c.dispatch(ctx, args, version)
}

func (c commandIO) dispatch(ctx context.Context, args []string, version string) error {
	switch args[0] {
	case "version", "--version":
		return runVersion(args, c.out, version)
	case "integrate":
		return runIntegrate(ctx, args[1:], c.out, c.diagnostics, c.getenv)
	case "token":
		return runToken(ctx, args[1:], c.in, c.out, c.diagnostics, c.getenv)
	case "mcp":
		return c.runMCP(ctx, args[1:])
	default:
		return c.localCommand(ctx, args)
	}
}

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

func runVersion(args []string, out io.Writer, version string) error {
	if len(args) == 1 {
		_, err := fmt.Fprintln(out, version)
		return err
	}
	if versionHelp(args) {
		_, err := io.WriteString(out, "Usage: continuwitty version\nPrint the installed version.\n")
		return err
	}
	return fmt.Errorf("unknown command %q; run continuwitty help", args[0])
}

func (c commandIO) runMCP(ctx context.Context, args []string) error {
	flags := flag.NewFlagSet("mcp", flag.ContinueOnError)
	flags.SetOutput(c.diagnostics)

	tokenFile := flags.String("token-file", "", "owner-only file containing an MCP token (overrides ENGRAM_MCP_TOKEN)")
	address := flags.String("url", defaultURL(c.getenv), "API base URL")
	timeout := flags.Duration("timeout", 2*time.Minute, "per-request timeout")
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("mcp does not accept positional arguments")
	}
	if *timeout <= 0 {
		return errors.New("timeout must be positive")
	}
	endpoint, err := endpointURL(*address)
	if err != nil {
		return err
	}
	token, err := mcpToken(*tokenFile, c.getenv)
	if err != nil {
		return err
	}

	client := &http.Client{Timeout: *timeout, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	return serve(ctx, c.in, c.out, c.diagnostics, client, endpoint, token)
}

func endpointURL(raw string) (string, error) {
	u, err := url.Parse(raw)
	if err != nil {
		return "", errors.New("url must be an absolute http or https API base URL")
	}
	if !absoluteHTTPURL(u) {
		return "", errors.New("url must be an absolute http or https API base URL")
	}
	if u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return "", errors.New("url must not contain credentials, query, or fragment")
	}
	if u.Scheme == "http" && !loopbackHost(u.Hostname()) {
		return "", errors.New("use HTTPS for non-loopback servers")
	}
	u.Path = strings.TrimRight(u.Path, "/") + "/api/v1/mcp/stream"
	return u.String(), nil
}

func rootHelp(args []string) bool {
	if len(args) == 0 {
		return true
	}
	return isHelp(args[0])
}

func absoluteHTTPURL(u *url.URL) bool {
	if u.Hostname() == "" {
		return false
	}
	return u.Scheme == "http" || u.Scheme == "https"
}

func loopbackHost(host string) bool {
	switch host {
	case "localhost", "127.0.0.1", "::1":
		return true
	}
	return false
}

func mcpToken(file string, getenv func(string) string) (string, error) {
	token := strings.TrimSpace(getenv("ENGRAM_MCP_TOKEN"))
	if file != "" {
		raw, err := localstate.ReadSecret(file)
		if err != nil {
			return "", err
		}
		token = strings.TrimSpace(string(raw))
	}
	if token == "" {
		return "", errors.New("set ENGRAM_MCP_TOKEN to an MCP personal access token")
	}
	return token, nil
}

func versionHelp(args []string) bool {
	if args[0] != "version" || len(args) != 2 {
		return false
	}
	return isHelp(args[1])
}
