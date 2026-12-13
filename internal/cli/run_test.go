package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestStdioSession(t *testing.T) {
	var methods []string
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/v1/mcp/stream" || r.Header.Get("Authorization") != "Bearer secret" || r.Header.Get("Accept") != "application/json, text/event-stream" {
			t.Error("incorrect forwarding headers/path")
		}
		var req envelope
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			t.Error(err)
		}
		methods = append(methods, req.Method)
		if len(req.ID) == 0 {
			w.WriteHeader(202)
			return
		}
		fmt.Fprintf(w, "{\n\"jsonrpc\":\"2.0\",\"id\":%s,\"result\":{\"ok\":true}}", req.ID)
	}))
	defer backend.Close()
	input := `{"jsonrpc":"2.0","id":1,"method":"initialize"}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":"tools","method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"engram_query","arguments":{"query":"handoff"}}}
`
	var out, diagnostics bytes.Buffer
	err := Run(context.Background(), []string{"mcp", "--url", backend.URL}, strings.NewReader(input), &out, &diagnostics, func(key string) string {
		if key == "ENGRAM_MCP_TOKEN" {
			return "secret"
		}
		return ""
	}, "test")
	if err != nil {
		t.Fatal(err)
	}
	if len(methods) != 4 || diagnostics.Len() != 0 {
		t.Fatalf("methods=%v diagnostics=%s", methods, &diagnostics)
	}
	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	if len(lines) != 3 {
		t.Fatalf("want 3 single-line replies: %s", &out)
	}
	for _, line := range lines {
		if !json.Valid([]byte(line)) {
			t.Fatalf("invalid frame %s", line)
		}
	}
}

func TestBackendFailuresStayInProtocol(t *testing.T) {
	for _, test := range []struct {
		name   string
		status int
		body   string
	}{
		{"auth", 401, "secret must not be echoed"},
		{"redirect", 302, ""},
		{"invalid", 200, "not json"},
		{"wrong id", 200, `{"jsonrpc":"2.0","id":999,"result":{}}`},
	} {
		t.Run(test.name, func(t *testing.T) {
			backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(test.status); io.WriteString(w, test.body) }))
			defer backend.Close()
			var out bytes.Buffer
			err := serve(context.Background(), strings.NewReader("{bad}\n{\"jsonrpc\":\"2.0\",\"method\":\"tools/list\",\"id\":7}\n"), &out, io.Discard, backend.Client(), backend.URL, "secret")
			if err != nil {
				t.Fatal(err)
			}
			if strings.Contains(out.String(), "secret") {
				t.Fatal("backend body leaked")
			}
			var replies []map[string]any
			dec := json.NewDecoder(&out)
			for dec.More() {
				var reply map[string]any
				if err := dec.Decode(&reply); err != nil {
					t.Fatal(err)
				}
				replies = append(replies, reply)
			}
			if len(replies) != 2 || replies[1]["id"] != float64(7) || replies[1]["error"] == nil {
				t.Fatalf("invalid replies: %v", replies)
			}
		})
	}
}

func TestConfigurationValidation(t *testing.T) {
	for _, address := range []string{"file:///tmp/mcp", "http://example.com", "https://user:pass@example.com", "https://example.com?token=secret", "https://example.com/#fragment"} {
		if _, err := endpointURL(address); err == nil {
			t.Errorf("accepted %s", address)
		}
	}
	for _, args := range [][]string{{"mcp"}, {"mcp", "--timeout", "0s"}, {"mcp", "extra"}, {"unknown"}} {
		var out bytes.Buffer
		if err := Run(context.Background(), args, strings.NewReader(""), &out, io.Discard, func(string) string { return "" }, "test"); err == nil {
			t.Errorf("accepted %v", args)
		}
		if out.Len() != 0 {
			t.Error("diagnostic contaminated stdout")
		}
	}
}
