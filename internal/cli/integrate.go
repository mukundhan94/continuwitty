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

	"engram/internal/localstate"
	"engram/internal/mcptokens"
)

type integrationCommand struct {
	Program string   `json:"program"`
	Args    []string `json:"args"`
}

func runIntegrate(ctx context.Context, args []string, out, diagnostics io.Writer, getenv func(string) string) error {
	if len(args) == 0 || isHelp(args[0]) {
		_, err := io.WriteString(out, "Usage: continuwitty integrate <claude|codex|copilot|vscode> --token-file PATH [--dry-run]\nRegisters the stdio MCP bridge using the client's own configuration command.\nclaude = Claude Code; copilot = Copilot CLI; vscode = VS Code Copilot.\n")
		return err
	}
	target := args[0]
	switch target {
	case "claude", "codex", "copilot", "vscode":
	default:
		return fmt.Errorf("unknown integration %q; choose claude, codex, copilot, or vscode", target)
	}
	flags := flag.NewFlagSet("integrate "+target, flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	token := flags.String("token-file", "", "existing owner-only MCP token file (required)")
	base := flags.String("url", defaultURL(getenv), "API base URL")
	binary := flags.String("binary", "", "absolute CLI binary path; default current executable")
	dryRun := flags.Bool("dry-run", false, "print the command as JSON without changing client configuration")
	flags.Usage = func() {
		fmt.Fprintf(diagnostics, "Usage: continuwitty integrate %s --token-file PATH [flags]\nOnly the token file path is saved in client configuration. Keep serve running.\n", target)
		flags.PrintDefaults()
	}
	if err := flags.Parse(args[1:]); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("unexpected positional arguments")
	}
	if *token == "" {
		return errors.New("--token-file is required; use token create --output first")
	}
	if _, err := endpointURL(*base); err != nil {
		return err
	}
	tokenPath, err := filepath.Abs(*token)
	if err != nil {
		return err
	}
	raw, err := localstate.ReadSecret(tokenPath)
	if err != nil {
		return err
	}
	if _, _, err := mcptokens.ParsePlaintextToken(string(raw)); err != nil {
		return errors.New("token file does not contain a valid MCP token")
	}
	executable, err := integrationBinary(*binary)
	if err != nil {
		return err
	}
	command := buildIntegration(target, executable, tokenPath, *base)
	if *dryRun {
		return json.NewEncoder(out).Encode(command)
	}
	cmd := exec.CommandContext(ctx, command.Program, command.Args...)
	cmd.Stdout = out
	cmd.Stderr = diagnostics
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("%s integration failed: %w; ensure the client CLI is installed, or inspect --dry-run", target, err)
	}
	_, err = fmt.Fprintln(diagnostics, "Configured Continuwitty. Restart the client or reload MCP connections; keep continuwitty serve running.")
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
	for _, stable := range []string{"/opt/homebrew/bin/continuwitty", "/usr/local/bin/continuwitty"} {
		candidate, err := filepath.EvalSymlinks(stable)
		if err == nil && candidate == resolved {
			return stable, nil
		}
	}
	return current, nil
}
