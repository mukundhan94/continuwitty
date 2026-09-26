package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestVerifyRegisteredAgent(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	entry := statusEntryFixture(t)
	calls := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		token, _ := os.ReadFile(entry.Args[2])
		if r.Header.Get("Authorization") != "Bearer "+strings.TrimSpace(string(token)) {
			t.Error("wrong saved credential")
		}
		var request envelope
		_ = json.NewDecoder(r.Body).Decode(&request)
		verificationFixture(w, request, "")
	}))
	defer server.Close()
	entry.Args[4] = server.URL
	raw, _ := json.Marshal(map[string]any{"mcpServers": map[string]any{"continuwitty": entry}})
	path := filepath.Join(home, ".claude.json")
	if err := os.WriteFile(path, raw, 0600); err != nil {
		t.Fatal(err)
	}
	var out bytes.Buffer
	c := commandIO{out: &out, diagnostics: io.Discard, getenv: func(string) string { return "" }}
	if err := c.runVerify(context.Background(), []string{"--agent", "claude", "--json"}); err != nil {
		t.Fatal(err)
	}
	var report verificationReport
	_ = json.Unmarshal(out.Bytes(), &report)
	assertRegisteredVerification(t, report, calls)
	if strings.Contains(out.String(), entry.Args[2]) {
		t.Fatal("private path leaked")
	}
	after, _ := os.ReadFile(path)
	if !bytes.Equal(raw, after) {
		t.Fatal("config changed")
	}
}

func TestVerifyMissingAgentReportsConfigurationFailure(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	var out bytes.Buffer
	c := commandIO{out: &out, diagnostics: io.Discard, getenv: func(string) string { return "" }}
	if err := c.runVerify(context.Background(), []string{"--agent", "claude", "--json"}); err == nil {
		t.Fatal("missing configuration accepted")
	}
	var report verificationReport
	_ = json.Unmarshal(out.Bytes(), &report)
	if report.Steps[6].Status != "failed" || report.Steps[1].Status != "skipped" {
		t.Fatal(report)
	}
}

func TestVerifyAgentRejectsOverrides(t *testing.T) {
	for _, flag := range []string{"--url", "--token-file"} {
		if _, err := parseVerification([]string{"--agent", "codex", flag, ""}, io.Discard, func(string) string { return "" }); err == nil {
			t.Fatal("accepted conflicting", flag)
		}
	}
}

func assertRegisteredVerification(t *testing.T, report verificationReport, calls int) {
	t.Helper()
	if !report.ProtocolVerified || report.ClientObserved {
		t.Fatalf("invalid protocol/activity: %+v", report)
	}
	if report.Steps[6].Status != "passed" || calls != 3 {
		t.Fatalf("configuration/requests: %+v, calls %d", report, calls)
	}
}

func TestVerifyUnsupportedAgentDoesNotContactServer(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { t.Error("unsupported registration contacted server") }))
	defer server.Close()
	for _, command := range []string{"/bin/sh", "/missing/continuwitty"} {
		entry := statusEntryFixture(t)
		entry.Command = command
		entry.Args[4] = server.URL
		raw, _ := json.Marshal(map[string]any{"mcpServers": map[string]any{"continuwitty": entry}})
		if err := os.WriteFile(filepath.Join(home, ".claude.json"), raw, 0600); err != nil {
			t.Fatal(err)
		}
		report := newVerificationReport(server.URL)
		c := commandIO{getenv: func(string) string { return "" }}
		if err := c.verifyReport(context.Background(), verificationOptions{agent: "claude"}, &report); err == nil {
			t.Fatal("unsupported command accepted")
		}
		if report.Steps[6].Status != "failed" {
			t.Fatal(report)
		}
	}
}
