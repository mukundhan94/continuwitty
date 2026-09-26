package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"engram/internal/localstate"
	"engram/internal/mcptokens"
	"github.com/google/uuid"
)

func TestVerifyProtocol(t *testing.T) {
	cases := []struct{ name, failure string }{
		{"success", ""}, {"unauthorized", "auth"}, {"invalid handshake", "handshake"},
		{"wrong response ID", "id"}, {"backend error redacted", "rpc"},
		{"notification failure", "notification"}, {"empty tools", "empty"}, {"malformed reply", "json"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) { checkVerification(t, tc.failure) })
	}
}

func checkVerification(t *testing.T, failure string) {

	var methods []string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer secret" {
			t.Error("missing token")
		}
		var request envelope
		_ = json.NewDecoder(r.Body).Decode(&request)
		methods = append(methods, request.Method)
		verificationFixture(w, request, failure)
	}))
	defer server.Close()
	count, err := verifyProtocol(context.Background(), server.Client(), server.URL, "secret")
	if failure != "" {
		if err == nil || strings.Contains(err.Error(), "private backend detail") {
			t.Fatalf("unsafe or absent error: %v", err)
		}
		return
	}
	if err != nil || count != 1 {
		t.Fatalf("count=%d err=%v", count, err)
	}
	if strings.Join(methods, ",") != "initialize,notifications/initialized,tools/list" {
		t.Fatalf("unexpected methods %v", methods)
	}
}

func verificationFixture(w http.ResponseWriter, request envelope, failure string) {
	if failure == "auth" {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}
	if request.Method == "notifications/initialized" {
		if failure == "notification" {
			w.WriteHeader(http.StatusForbidden)
		} else {
			w.WriteHeader(http.StatusAccepted)
		}
		return
	}
	if failure == "json" {
		_, _ = io.WriteString(w, "not JSON private backend detail")
		return
	}
	result := verificationResult(request.Method, failure)
	id := request.ID
	if failure == "id" {
		id = json.RawMessage(`99`)
	}
	reply := map[string]any{"jsonrpc": "2.0", "id": id, "result": result}
	if failure == "rpc" {
		delete(reply, "result")
		reply["error"] = map[string]any{"code": -32000, "message": "private backend detail"}
	}
	_ = json.NewEncoder(w).Encode(reply)
}

func verificationResult(method, failure string) any {
	result := any(map[string]any{"protocolVersion": "2024-11-05", "capabilities": map[string]any{"tools": map[string]any{}}})
	if failure == "handshake" {
		result = map[string]any{"protocolVersion": "unknown"}
	}
	if method == "tools/list" {
		result = map[string]any{"tools": []any{map[string]any{"name": "engram_search"}}}
	}
	if failure == "empty" && method == "tools/list" {
		result = map[string]any{"tools": []any{}}
	}
	return result
}

func TestVerifyTimeout(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		select {
		case <-r.Context().Done():
		case <-time.After(100 * time.Millisecond):
		}
	}))
	defer server.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Millisecond)
	defer cancel()
	if _, err := verifyProtocol(ctx, server.Client(), server.URL, "secret"); err == nil {
		t.Fatal("timeout succeeded")
	}
}

func TestVerifiedToolCountRejectsInvalidListings(t *testing.T) {
	for _, raw := range []string{`null`, `{}`, `{"tools":[{}]}`, `{"tools":[{"name":"a"},{"name":"a"}]}`, `{"tools":"bad"}`} {
		if _, err := verifiedToolCount(json.RawMessage(raw)); err == nil {
			t.Fatalf("accepted %s", raw)
		}
	}
}

func TestVerifyCommand(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var request envelope
		_ = json.NewDecoder(r.Body).Decode(&request)
		verificationFixture(w, request, "")
	}))
	defer server.Close()
	path := filepath.Join(t.TempDir(), "token")
	secret := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	if err := localstate.WriteNew(path, []byte(secret)); err != nil {
		t.Fatal(err)
	}
	var out bytes.Buffer
	err := Run(context.Background(), []string{"integrate", "verify", "--token-file", path, "--url", server.URL}, strings.NewReader(""), &out, io.Discard, func(string) string { return "" }, "test")
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), secret) || !strings.Contains(out.String(), `"client_observed":false`) {
		t.Fatal("invalid verification status")
	}
	if !strings.Contains(out.String(), `"protocol_verified":true`) {
		t.Fatal("protocol not verified")
	}
}

func TestVerifyFlags(t *testing.T) {
	c := commandIO{out: io.Discard, diagnostics: io.Discard, getenv: func(string) string { return "" }}
	if err := c.runVerify(context.Background(), []string{"--help"}); err != nil {
		t.Fatal(err)
	}
	for _, args := range [][]string{{"--timeout", "0"}, {"unexpected"}, {}} {
		if err := c.runVerify(context.Background(), args); err == nil {
			t.Fatal("invalid flags accepted")
		}
	}
}

func verifyProtocol(ctx context.Context, client *http.Client, endpoint, token string) (int, error) {
	report := newVerificationReport(endpoint)
	err := report.protocol(ctx, endpoint, token)
	return report.ToolCount, err
}
