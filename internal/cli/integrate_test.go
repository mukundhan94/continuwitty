package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"path/filepath"
	"strings"
	"testing"

	"engram/internal/localstate"
	"engram/internal/mcptokens"
	"github.com/google/uuid"
)

func TestIntegrationPlansUseFilesNotSecrets(t *testing.T) {
	path := filepath.Join(t.TempDir(), "token file")
	secret := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	if err := localstate.WriteNew(path, []byte(secret)); err != nil {
		t.Fatal(err)
	}
	for _, target := range []string{"claude", "codex", "copilot", "vscode"} {
		t.Run(target, func(t *testing.T) {
			var out bytes.Buffer
			args := []string{"integrate", target, "--token-file", path, "--binary", "/Applications/My CLI/continuwitty", "--dry-run"}
			if err := Run(context.Background(), args, strings.NewReader(""), &out, io.Discard, func(string) string { return "" }, "test"); err != nil {
				t.Fatal(err)
			}
			if strings.Contains(out.String(), secret) {
				t.Fatal("secret in integration command")
			}
			var command integrationCommand
			if err := json.Unmarshal(out.Bytes(), &command); err != nil {
				t.Fatal(err)
			}
			if command.Program == "" || !strings.Contains(out.String(), "--token-file") {
				t.Fatal("incomplete integration")
			}
			if target == "claude" || target == "vscode" {
				var payload map[string]any
				if err := json.Unmarshal([]byte(command.Args[len(command.Args)-1]), &payload); err != nil {
					t.Fatal(err)
				}
				if payload["command"] != "/Applications/My CLI/continuwitty" {
					t.Fatal("binary path changed")
				}
			}
		})
	}
}

func TestClaudeDesktopIntegrationUsesIsolatedHome(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	token := filepath.Join(home, "desktop.token")
	secret := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	if err := localstate.WriteNew(token, []byte(secret)); err != nil {
		t.Fatal(err)
	}
	args := []string{"integrate", "claude-desktop", "--token-file", token, "--binary", "/opt/homebrew/bin/continuwitty"}
	var out bytes.Buffer
	if err := Run(context.Background(), append(args, "--dry-run"), strings.NewReader(""), &out, io.Discard, func(string) string { return "" }, "test"); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), secret) {
		t.Fatal("preview leaks token")
	}
	out.Reset()
	if err := Run(context.Background(), args, strings.NewReader(""), &out, io.Discard, func(string) string { return "" }, "test"); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), secret) {
		t.Fatal("result leaks token")
	}
}
