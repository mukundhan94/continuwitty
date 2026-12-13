package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"time"
)

type verificationOptions struct {
	path, base, agent string
	timeout           time.Duration
	jsonReport        bool
}

func parseVerification(args []string, diagnostics io.Writer, getenv func(string) string) (verificationOptions, error) {
	var options verificationOptions
	flags := flag.NewFlagSet("integrate verify", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	flags.BoolVar(&options.jsonReport, "json", false, "emit a structured report on failures too; failures still exit nonzero")
	flags.StringVar(&options.agent, "agent", "", "verify saved user-level configuration for an agent")
	flags.StringVar(&options.path, "token-file", "", "owner-only MCP token file (or use --agent)")
	flags.StringVar(&options.base, "url", defaultURL(getenv), "API base URL")
	flags.DurationVar(&options.timeout, "timeout", 10*time.Second, "total verification timeout")
	flags.Usage = func() {
		fmt.Fprintln(diagnostics, "Usage: continuwitty integrate verify (--token-file PATH | --agent CLIENT) [flags]\nChecks MCP initialization and tool discovery. --agent reads saved configuration; does not launch the client or call tools.")
		flags.PrintDefaults()
	}
	if err := flags.Parse(args); err != nil {
		return options, err
	}
	if flags.NArg() != 0 {
		return options, errors.New("unexpected positional arguments")
	}
	if options.timeout <= 0 {
		return options, errors.New("timeout must be positive")
	}
	if options.agent != "" {
		conflict := false
		flags.Visit(func(f *flag.Flag) {
			if f.Name == "url" || f.Name == "token-file" {
				conflict = true
			}
		})
		if conflict {
			return options, errors.New("--agent cannot be combined with --url or --token-file")
		}
	}
	return options, nil
}

func (c commandIO) runVerify(ctx context.Context, args []string) error {
	options, err := parseVerification(args, c.diagnostics, c.getenv)
	if errors.Is(err, flag.ErrHelp) {
		return nil
	}
	if err != nil {
		return err
	}
	start := time.Now()
	report := newVerificationReport(options.base)
	ctx, cancel := context.WithTimeout(ctx, options.timeout)
	defer cancel()
	err = c.verifyReport(ctx, options, &report)
	report.DurationMS = time.Since(start).Milliseconds()
	if err == nil || options.jsonReport {
		if encodeErr := json.NewEncoder(c.out).Encode(report); encodeErr != nil {
			return encodeErr
		}
	}
	return err
}

func (c commandIO) verifyReport(ctx context.Context, options verificationOptions, report *verificationReport) error {
	options, err := resolveVerificationAgent(options, c.getenv, report)
	if err != nil {
		return err
	}
	endpoint, err := endpointURL(options.base)
	if err != nil {
		return report.fail(1, verificationIssue{"invalid_endpoint", "Invalid endpoint. Use an absolute HTTPS URL, or HTTP on localhost, without credentials, query, or fragment."})
	}
	var token string
	if err := report.step(0, func() error {
		path, err := integrationToken(options.path)
		if err != nil {
			return err
		}
		token, err = mcpToken(path, c.getenv)
		return err
	}); err != nil {
		return report.fail(0, verificationIssue{"token_file_invalid", "Choose a valid MCP token in a private regular file (owner-only permissions, such as chmod 600)."})
	}
	return report.protocol(ctx, endpoint, token)
}

type protocolVerifier struct {
	client          *http.Client
	endpoint, token string
}

func validHandshake(initialized json.RawMessage) bool {
	var handshake struct {
		Protocol     string `json:"protocolVersion"`
		Capabilities struct {
			Tools map[string]any `json:"tools"`
		} `json:"capabilities"`
	}
	if json.Unmarshal(initialized, &handshake) != nil {
		return false
	}
	return handshake.Protocol == "2024-11-05" && handshake.Capabilities.Tools != nil
}

// Exercise the same line framing and transport as mcp, without spawning a second CLI.
func (v protocolVerifier) exchange(ctx context.Context, request string) (json.RawMessage, error) {
	var output, diagnostics bytes.Buffer
	if err := serve(ctx, bytes.NewBufferString(request+"\n"), &output, &diagnostics, v.client, v.endpoint, v.token); err != nil {
		return nil, errors.New("MCP bridge failed")
	}
	if diagnostics.Len() != 0 {
		return nil, errors.New("MCP notification failed; check server availability and token access")
	}
	if output.Len() == 0 {
		return nil, nil
	}
	var reply struct {
		Result json.RawMessage `json:"result"`
		Error  json.RawMessage `json:"error"`
	}
	if json.Unmarshal(output.Bytes(), &reply) != nil {
		return nil, errors.New("invalid MCP bridge response")
	}
	// Backend error messages can contain sensitive data. Never echo them.
	if len(reply.Error) != 0 {
		return nil, errors.New("MCP request failed; check server availability, token access, and protocol compatibility")
	}
	return reply.Result, nil
}

func verifiedToolCount(result json.RawMessage) (int, error) {
	var listing struct {
		Tools []struct {
			Name string `json:"name"`
		} `json:"tools"`
	}
	if json.Unmarshal(result, &listing) != nil || len(listing.Tools) == 0 {
		return 0, errors.New("tools/list: no valid tools returned")
	}
	seen := make(map[string]bool)
	for _, tool := range listing.Tools {
		if tool.Name == "" || seen[tool.Name] {
			return 0, errors.New("tools/list: missing or duplicate tool name")
		}
		seen[tool.Name] = true
	}
	return len(listing.Tools), nil
}
