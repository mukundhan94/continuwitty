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

func Run(ctx context.Context, args []string, in io.Reader, out, diagnostics io.Writer, getenv func(string) string, version string) error {
	if len(args) > 1 && args[0] == "help" {
		return Run(ctx, append(args[1:], "--help"), in, out, diagnostics, getenv, version)
	}
	if len(args) == 0 || args[0] == "help" || args[0] == "--help" || args[0] == "-h" {
		_, err := io.WriteString(out, usage)
		return err
	}
	if args[0] == "version" && len(args) == 2 && isHelp(args[1]) {
		_, err := io.WriteString(out, "Usage: continuwitty version\nPrint the installed version.\n")
		return err
	}
	if (args[0] == "version" || args[0] == "--version") && len(args) == 1 {
		_, err := fmt.Fprintln(out, version)
		return err
	}
	if args[0] == "integrate" {
		return runIntegrate(ctx, args[1:], out, diagnostics, getenv)
	}
	if args[0] == "token" {
		return runToken(ctx, args[1:], in, out, diagnostics, getenv)
	}
	if args[0] == "credentials" {
		return runCredentials(args[1:], out, diagnostics)
	}
	if args[0] == "serve" {
		return runServe(ctx, args[1:], diagnostics)
	}
	if args[0] != "mcp" {
		return fmt.Errorf("unknown command %q; run continuwitty help", args[0])
	}
	flags := flag.NewFlagSet("mcp", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	base := getenv("CONTINUWITTY_URL")
	if base == "" {
		base = "http://127.0.0.1:8000"
	}
	tokenFile := flags.String("token-file", "", "owner-only file containing an MCP token (overrides ENGRAM_MCP_TOKEN)")
	address := flags.String("url", base, "API base URL")
	timeout := flags.Duration("timeout", 2*time.Minute, "per-request timeout")
	if err := flags.Parse(args[1:]); err != nil {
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
	token := strings.TrimSpace(getenv("ENGRAM_MCP_TOKEN"))
	if *tokenFile != "" {
		raw, err := localstate.ReadSecret(*tokenFile)
		if err != nil {
			return err
		}
		token = strings.TrimSpace(string(raw))
	}
	if token == "" {
		return errors.New("set ENGRAM_MCP_TOKEN to an MCP personal access token")
	}
	client := &http.Client{Timeout: *timeout, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	return serve(ctx, in, out, diagnostics, client, endpoint, token)
}

func endpointURL(raw string) (string, error) {
	u, err := url.Parse(raw)
	if err != nil || u.Hostname() == "" || (u.Scheme != "http" && u.Scheme != "https") {
		return "", errors.New("url must be an absolute http or https API base URL")
	}
	if u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return "", errors.New("url must not contain credentials, query, or fragment")
	}
	if u.Scheme == "http" && u.Hostname() != "localhost" && u.Hostname() != "127.0.0.1" && u.Hostname() != "::1" {
		return "", errors.New("use HTTPS for non-loopback servers")
	}
	u.Path = strings.TrimRight(u.Path, "/") + "/api/v1/mcp/stream"
	return u.String(), nil
}
