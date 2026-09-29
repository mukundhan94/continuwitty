package cli

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"time"

	"engram/internal/agentconfig"
)

type integrationStatus struct {
	agentInstallation
	Registration   string `json:"registration"`
	Detail         string `json:"detail"`
	ClientObserved bool   `json:"client_observed"`
	CheckedAt      string `json:"checked_at"`
}

func integrationStatuses(home string, getenv func(string) string) []integrationStatus {
	var result []integrationStatus
	for _, app := range discoverAgents(home) {
		check := agentconfig.Inspect(agentconfig.InspectOptions{Home: home, Target: app.ID, Getenv: getenv})
		if check.Entry != nil {
			check = inspectBridge(*check.Entry)
		}
		result = append(result, integrationStatus{agentInstallation: app, Registration: check.State, Detail: check.Detail, CheckedAt: time.Now().UTC().Format(time.RFC3339)})
	}
	return result
}

func runIntegrationStatus(args []string, out, diagnostics io.Writer, getenv func(string) string) error {
	flags := flag.NewFlagSet("integrate status", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	asJSON := flags.Bool("json", false, "emit structured user-level registration status")
	flags.Usage = func() {
		fmt.Fprintln(diagnostics, "Usage: continuwitty integrate status [--json]\nReads user-level continuwitty registrations without starting clients or MCP servers. Does not prove a live connection; workspace/profile configurations are not inspected.")
		flags.PrintDefaults()
	}
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("unexpected positional arguments")
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	status := integrationStatuses(home, getenv)
	if *asJSON {
		return json.NewEncoder(out).Encode(status)
	}
	return printIntegrationStatuses(out, status)
}

func printIntegrationStatuses(out io.Writer, status []integrationStatus) error {
	for _, item := range status {
		if _, err := fmt.Fprintf(out, "%s: %s — %s\n", item.Name, item.Registration, item.Detail); err != nil {
			return err
		}
	}
	return nil
}

func inspectBridge(entry agentconfig.Entry) agentconfig.Inspection {
	unknown := agentconfig.Inspection{State: "uninspected", Detail: "Entry uses a wrapper, unsupported arguments, or a different command. Review setup."}
	if !filepath.IsAbs(entry.Command) || !bridgeBinaryName(filepath.Base(entry.Command)) {
		return unknown
	}
	if len(entry.Args) == 0 || entry.Args[0] != "mcp" {
		return unknown
	}
	options, ok := inspectBridgeFlags(entry.Args[1:])
	if !ok {
		return unknown
	}
	if !runnableFile(entry.Command) {
		return agentconfig.Inspection{State: "needs_attention", Detail: "Configured CLI executable is missing or not executable. Preview setup to repair it."}
	}
	return inspectBridgeAccess(options)
}

func inspectBridgeAccess(options integrationOptions) agentconfig.Inspection {
	if _, err := endpointURL(options.base); err != nil {
		return agentconfig.Inspection{State: "needs_attention", Detail: "Configured endpoint is invalid. Review setup."}
	}
	if !filepath.IsAbs(options.token) {
		return agentconfig.Inspection{State: "uninspected", Detail: "Token file path is relative or absent; effective credential is unknown."}
	}
	if _, err := integrationToken(options.token); err != nil {
		return agentconfig.Inspection{State: "needs_attention", Detail: "Configured token file is missing, invalid, or not private. Choose a valid token file."}
	}
	return agentconfig.Inspection{State: "configured", Detail: "User-level stdio entry, executable, and private token file found. Token validity, client trust, and live connection are not verified."}
}

func inspectBridgeFlags(args []string) (integrationOptions, bool) {
	options := integrationOptions{}
	flags := flag.NewFlagSet("inspect bridge", flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	flags.StringVar(&options.base, "url", "http://127.0.0.1:8000", "")
	flags.StringVar(&options.token, "token-file", "", "")
	timeout := flags.Duration("timeout", 2*time.Minute, "")
	if err := flags.Parse(args); err != nil {
		return options, false
	}
	return options, flags.NArg() == 0 && *timeout > 0
}

func bridgeBinaryName(name string) bool {
	return name == "continuwitty" || name == "continuwitty-client"
}
