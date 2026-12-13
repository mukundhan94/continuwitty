package cli

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"

	"engram/internal/agentconfig"
	"engram/internal/localstate"
	"engram/internal/mcptokenformat"
)

type integrationCommand struct {
	Program string   `json:"program"`
	Args    []string `json:"args"`
}

func runIntegrate(ctx context.Context, args []string, out, diagnostics io.Writer, getenv func(string) string) error {
	if len(args) == 0 || isHelp(args[0]) {
		_, err := io.WriteString(out, "Usage: continuwitty integrate <claude|claude-desktop|codex|copilot|vscode> --token-file PATH [--dry-run]\nUse integrate status to inspect user-level setup; integrate list to detect installed clients; integrate verify --token-file PATH to check MCP. Registers the stdio MCP bridge.\nclaude = Claude Code; copilot = Copilot CLI; vscode = VS Code Copilot.\n")
		return err
	}
	if args[0] == "verify" {
		return (commandIO{out: out, diagnostics: diagnostics, getenv: getenv}).runVerify(ctx, args[1:])
	}
	if args[0] == "status" {
		return runIntegrationStatus(args[1:], out, diagnostics, getenv)
	}
	if args[0] == "list" {
		return listAgents(args[1:], out)
	}
	options, err := parseIntegration(args, diagnostics, getenv)
	if errors.Is(err, flag.ErrHelp) {
		return nil
	}
	if err != nil {
		return err
	}
	return options.apply(ctx, out, diagnostics)
}

type integrationOptions struct {
	target, token, base, binary string
	replace, dryRun             bool
}

func parseIntegration(args []string, diagnostics io.Writer, getenv func(string) string) (integrationOptions, error) {
	options := integrationOptions{target: args[0]}
	if !integrationTarget(options.target) {
		return options, fmt.Errorf("unknown integration %q; use integrate list", options.target)
	}
	flags := flag.NewFlagSet("integrate "+options.target, flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	flags.StringVar(&options.token, "token-file", "", "existing owner-only MCP token file (required)")
	flags.StringVar(&options.base, "url", defaultURL(getenv), "API base URL")
	flags.StringVar(&options.binary, "binary", "", "absolute CLI binary path; default current executable")
	flags.BoolVar(&options.replace, "replace", false, "replace an existing Claude Desktop entry after backing it up")
	flags.BoolVar(&options.dryRun, "dry-run", false, "preview without changing client configuration")
	flags.Usage = func() {
		fmt.Fprintf(diagnostics, "Usage: continuwitty integrate %s --token-file PATH [flags]\nOnly the token file path is saved in client configuration. The selected server must be reachable; no local server is needed for remote connections.\n", options.target)
		flags.PrintDefaults()
	}
	if err := flags.Parse(args[1:]); err != nil {
		return options, err
	}
	if flags.NArg() != 0 {
		return options, errors.New("unexpected positional arguments")
	}
	return options, nil
}

func integrationTarget(target string) bool {
	switch target {
	case "claude", "claude-desktop", "codex", "copilot", "vscode":
		return true
	}
	return false
}

func (options integrationOptions) apply(ctx context.Context, out, diagnostics io.Writer) error {
	if _, err := endpointURL(options.base); err != nil {
		return err
	}
	tokenPath, err := integrationToken(options.token)
	if err != nil {
		return err
	}
	executable, err := integrationBinary(options.binary)
	if err != nil {
		return err
	}
	if options.target == "claude-desktop" {
		return options.desktop(executable, tokenPath, out)
	}
	if options.replace {
		return errors.New("--replace is only supported for claude-desktop")
	}
	command := buildIntegration(options.target, executable, tokenPath, options.base)
	if options.dryRun {
		return json.NewEncoder(out).Encode(command)
	}
	return executeIntegration(ctx, command, out, diagnostics)
}

func integrationToken(path string) (string, error) {
	if path == "" {
		return "", errors.New("--token-file is required; use token import --output for an existing token, or token create --output on the host")
	}
	tokenPath, err := filepath.Abs(path)
	if err != nil {
		return "", err
	}
	raw, err := localstate.ReadSecret(tokenPath)
	if err != nil {
		return "", err
	}
	if _, _, err := mcptokenformat.ParsePlaintextToken(string(raw)); err != nil {
		return "", errors.New("token file does not contain a valid MCP token")
	}
	return tokenPath, nil
}

func (options integrationOptions) desktop(executable, tokenPath string, out io.Writer) error {
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	entry := agentconfig.Entry{Command: executable, Args: []string{"mcp", "--url", options.base, "--token-file", tokenPath}}
	result, err := agentconfig.Desktop(agentconfig.DesktopOptions{Home: home, Entry: entry, Replace: options.replace, Preview: options.dryRun})
	if err != nil {
		return err
	}
	if err := json.NewEncoder(out).Encode(result); err != nil {
		return err
	}
	return nil
}

func executeIntegration(ctx context.Context, command integrationCommand, out, diagnostics io.Writer) error {
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	program := discoverExecutable(command.Program, home)
	if program == "" {
		return fmt.Errorf("%s is not installed or its CLI cannot be found", command.Program)
	}
	cmd := exec.CommandContext(ctx, program, command.Args...)
	cmd.Stdout = out
	cmd.Stderr = diagnostics
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("%s integration failed: %w; inspect --dry-run", command.Program, err)
	}
	_, err = fmt.Fprintln(diagnostics, "Configured Continuwitty. Restart the client or reload MCP connections; ensure the selected server remains reachable.")
	return err
}

func buildIntegration(target, binary, token, base string) integrationCommand {
	launch := []string{binary, "mcp", "--url", base, "--token-file", token}
	switch target {
	case "codex":
		return integrationCommand{"codex", append([]string{"mcp", "add", "continuwitty", "--"}, launch...)}
	case "copilot":
		return integrationCommand{"copilot", append([]string{"mcp", "add", "continuwitty", "--"}, launch...)}
	case "claude":
		payload, _ := json.Marshal(map[string]any{"type": "stdio", "command": binary, "args": launch[1:]})
		return integrationCommand{"claude", []string{"mcp", "add-json", "--scope", "user", "continuwitty", string(payload)}}
	default:
		payload, _ := json.Marshal(map[string]any{"name": "continuwitty", "type": "stdio", "command": binary, "args": launch[1:]})
		return integrationCommand{"code", []string{"--add-mcp", string(payload)}}
	}
}

func integrationBinary(override string) (string, error) {
	if override != "" {
		if !filepath.IsAbs(override) {
			return "", errors.New("--binary must be an absolute path")
		}
		return override, nil
	}
	current, err := os.Executable()
	if err != nil {
		return "", err
	}
	resolved, _ := filepath.EvalSymlinks(current)
	for _, stable := range []string{"/opt/homebrew/bin/continuwitty-client", "/usr/local/bin/continuwitty-client", "/opt/homebrew/bin/continuwitty", "/usr/local/bin/continuwitty"} {
		candidate, err := filepath.EvalSymlinks(stable)
		if err == nil && candidate == resolved {
			return stable, nil
		}
	}
	return current, nil
}
