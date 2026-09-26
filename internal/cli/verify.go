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
	path, base string
	timeout    time.Duration
}

func parseVerification(args []string, diagnostics io.Writer, getenv func(string) string) (verificationOptions, error) {
	var options verificationOptions
	flags := flag.NewFlagSet("integrate verify", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	flags.StringVar(&options.path, "token-file", "", "owner-only MCP token file (required)")
	flags.StringVar(&options.base, "url", defaultURL(getenv), "API base URL")
	flags.DurationVar(&options.timeout, "timeout", 10*time.Second, "total verification timeout")
	flags.Usage = func() {
		fmt.Fprintln(diagnostics, "Usage: continuwitty integrate verify --token-file PATH [flags]\nChecks MCP initialization and tool discovery through the stdio bridge. Does not verify client configuration or call tools.")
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
	endpoint, err := endpointURL(options.base)
	if err != nil {
		return err
	}
	tokenPath, err := integrationToken(options.path)
	if err != nil {
		return err
	}
	token, err := mcpToken(tokenPath, c.getenv)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(ctx, options.timeout)
	defer cancel()
	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	count, err := verifyProtocol(ctx, client, endpoint, token)
	if err != nil {
		return err
	}
	return json.NewEncoder(c.out).Encode(map[string]any{
		"protocol_verified": true, "tool_count": count, "client_observed": false,
		"message": "MCP initialization and tool discovery succeeded. Restart or reconnect your agent and approve its MCP tools; connection inside the client has not been observed.",
	})
}

type protocolVerifier struct {
	client          *http.Client
	endpoint, token string
}

func verifyProtocol(ctx context.Context, client *http.Client, endpoint, token string) (int, error) {
	return (protocolVerifier{client, endpoint, token}).verify(ctx)
}

func (v protocolVerifier) verify(ctx context.Context) (int, error) {
	initialized, err := v.exchange(ctx, `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"continuwitty-verify","version":"1"}}}`)
	if err != nil {
		return 0, fmt.Errorf("initialize: %w", err)
	}
	if !validHandshake(initialized) {
		return 0, errors.New("initialize: unsupported protocol or missing tool capability")
	}
	if _, err := v.exchange(ctx, `{"jsonrpc":"2.0","method":"notifications/initialized"}`); err != nil {
		return 0, fmt.Errorf("initialized notification: %w", err)
	}
	result, err := v.exchange(ctx, `{"jsonrpc":"2.0","id":2,"method":"tools/list"}`)
	if err != nil {
		return 0, fmt.Errorf("tools/list: %w", err)
	}
	return verifiedToolCount(result)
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
