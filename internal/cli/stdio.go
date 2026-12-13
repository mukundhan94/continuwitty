package cli

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
)

const maxMessageBytes = 8 * 1024 * 1024

type envelope struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Method  string          `json:"method"`
}

func serve(ctx context.Context, in io.Reader, out, diagnostics io.Writer, client *http.Client, endpoint, token string) error {
	scanner := bufio.NewScanner(in)
	scanner.Buffer(make([]byte, 4096), maxMessageBytes)
	encoder := json.NewEncoder(out)
	for scanner.Scan() {
		line := bytes.TrimSpace(scanner.Bytes())
		if len(line) == 0 {
			continue
		}
		if err := handleLine(ctx, line, encoder, diagnostics, client, endpoint, token); err != nil {
			return err
		}

	}
	return scanner.Err()
}

func forward(ctx context.Context, client *http.Client, endpoint, token string, payload []byte, request envelope) (json.RawMessage, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return nil, errors.New("could not construct MCP request")
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	// The existing API returns its final frame as JSON for this Accept order.
	req.Header.Set("Accept", "application/json, text/event-stream")
	resp, err := client.Do(req)
	if err != nil {
		return nil, errors.New("MCP backend unavailable or request timed out; check the API and --url")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("MCP backend returned HTTP %d", resp.StatusCode)
	}
	if len(request.ID) == 0 {
		return nil, nil
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxMessageBytes+1))
	if err != nil || len(body) > maxMessageBytes {
		return nil, errors.New("MCP backend response could not be read or exceeded 8 MiB")
	}
	return decodeReply(body, request.ID)
}

func decodeReply(body []byte, id json.RawMessage) (json.RawMessage, error) {
	var reply struct {
		envelope
		Result json.RawMessage `json:"result"`
		Error  json.RawMessage `json:"error"`
	}
	if json.Unmarshal(body, &reply) != nil {
		return nil, errors.New("MCP backend returned an invalid JSON-RPC response")
	}
	if reply.JSONRPC != "2.0" {
		return nil, errors.New("MCP backend returned an invalid JSON-RPC response")
	}
	if !bytes.Equal(bytes.TrimSpace(reply.ID), bytes.TrimSpace(id)) {
		return nil, errors.New("MCP backend returned an invalid JSON-RPC response")
	}
	if (len(reply.Result) == 0) == (len(reply.Error) == 0) {
		return nil, errors.New("MCP backend returned an invalid JSON-RPC response")
	}
	return json.RawMessage(body), nil
}

func writeRPCError(encoder *json.Encoder, id json.RawMessage, code int, message string) error {
	return encoder.Encode(map[string]any{"jsonrpc": "2.0", "id": id, "error": map[string]any{"code": code, "message": message}})
}

func handleLine(ctx context.Context, line []byte, encoder *json.Encoder, diagnostics io.Writer, client *http.Client, endpoint, token string) error {
	var request envelope
	if err := json.Unmarshal(line, &request); err != nil {
		return writeRPCError(encoder, nil, -32700, "Invalid JSON")
	}
	if request.JSONRPC != "2.0" || request.Method == "" {
		return writeRPCError(encoder, nil, -32600, "Invalid request")
	}
	response, err := forward(ctx, client, endpoint, token, line, request)
	if len(request.ID) == 0 {
		if err != nil {
			fmt.Fprintln(diagnostics, "MCP notification:", err)
		}
		return nil
	}
	if err != nil {
		return writeRPCError(encoder, request.ID, -32000, err.Error())
	}
	return encoder.Encode(response)
}
