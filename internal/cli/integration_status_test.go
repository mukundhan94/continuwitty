package cli

import (
	"bytes"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"engram/internal/agentconfig"
	"engram/internal/localstate"
	"engram/internal/mcptokens"
	"github.com/google/uuid"
)

func statusEntryFixture(t *testing.T) agentconfig.Entry {
	t.Helper()
	home := t.TempDir()
	binary := filepath.Join(home, "continuwitty")
	token := filepath.Join(home, "token")
	if err := os.WriteFile(binary, []byte("not executable code; inspection must never launch this"), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := localstate.WriteNew(token, []byte(mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32)))); err != nil {
		t.Fatal(err)
	}
	return agentconfig.Entry{Command: binary, Args: []string{"mcp", "--token-file", token, "--url", "http://127.0.0.1:8000"}}
}

func TestInspectBridgeConfiguredAndBroken(t *testing.T) {
	entry := statusEntryFixture(t)
	if result := inspectBridge(entry); result.State != "configured" {
		t.Fatal(result)
	}
	if err := os.Chmod(entry.Args[2], 0o644); err != nil {
		t.Fatal(err)
	}
	if result := inspectBridge(entry); result.State != "needs_attention" {
		t.Fatal(result)
	}
	if err := os.Remove(entry.Command); err != nil {
		t.Fatal(err)
	}
	if result := inspectBridge(entry); result.State != "needs_attention" {
		t.Fatal(result)
	}
}

func TestInspectBridgeUnsupported(t *testing.T) {
	for _, args := range [][]string{{"serve"}, {"mcp", "--token-file", "relative"}, {"mcp", "--token", "SECRET"}, {"mcp", "--url"}, {"mcp", "--url", "http://localhost", "--url", "http://localhost"}} {
		entry := statusEntryFixture(t)
		entry.Args = args
		if result := inspectBridge(entry); result.State != "uninspected" {
			t.Fatal(result)
		}
	}
}

func TestInspectClientEditionBridge(t *testing.T) {
	entry := statusEntryFixture(t)
	client := filepath.Join(filepath.Dir(entry.Command), "continuwitty-client")
	if err := os.Rename(entry.Command, client); err != nil {
		t.Fatal(err)
	}
	entry.Command = client
	if result := inspectBridge(entry); result.State != "configured" {
		t.Fatal(result)
	}
	entry.Command += "-untrusted-wrapper"
	if result := inspectBridge(entry); result.State != "uninspected" {
		t.Fatal(result)
	}
}

func TestIntegrationStatusRedactionAndHelp(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	entry := statusEntryFixture(t)
	raw, _ := json.Marshal(map[string]any{"mcpServers": map[string]any{"continuwitty": entry}, "secret": "never-print-me"})
	if err := os.WriteFile(filepath.Join(home, ".claude.json"), raw, 0o600); err != nil {
		t.Fatal(err)
	}
	var out bytes.Buffer
	if err := runIntegrationStatus([]string{"--json"}, &out, io.Discard, func(string) string { return "" }); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), "never-print-me") || strings.Contains(out.String(), entry.Args[2]) {
		t.Fatal("private config leaked")
	}
	var statuses []integrationStatus
	if err := json.Unmarshal(out.Bytes(), &statuses); err != nil {
		t.Fatal(err)
	}
	if len(statuses) != 5 {
		t.Fatal("missing clients")
	}
	if err := runIntegrationStatus([]string{"--help"}, io.Discard, io.Discard, func(string) string { return "" }); err != nil {
		t.Fatal(err)
	}
}
