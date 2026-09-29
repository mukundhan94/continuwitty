//go:build !client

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

func TestTokenCommandsAndPrivateOutput(t *testing.T) {
	var calls []string
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls = append(calls, r.Method+" "+r.URL.RequestURI())
		switch r.URL.Path {
		case "/api/v1/session/csrf":
			http.SetCookie(w, &http.Cookie{Name: "session", Value: "test", Path: "/"})
			io.WriteString(w, `{"csrf_token":"csrf"}`)
		case "/api/v1/session/login":
			var input map[string]string
			json.NewDecoder(r.Body).Decode(&input)
			if input["password"] != "password" || input["csrf_token"] != "csrf" {
				t.Error("wrong login")
			}
			if _, err := r.Cookie("session"); err != nil {
				t.Error("missing session cookie")
			}
			io.WriteString(w, `{}`)
		case "/api/v1/mcp/tokens":
			if r.Method == "POST" {
				var input map[string]any
				json.NewDecoder(r.Body).Decode(&input)
				if input["scope"] != "write" || len(input["allowed_project_ids"].([]any)) != 2 {
					t.Error("token restrictions lost")
				}
				io.WriteString(w, `{"token":"top-secret","token_id":"00000000-0000-0000-0000-000000000001"}`)
			} else {
				io.WriteString(w, `[]`)
			}
		default:
			io.WriteString(w, `{"revoked":true}`)
		}
	}))
	defer backend.Close()
	output := filepath.Join(t.TempDir(), "token with spaces")
	env := func(k string) string {
		if k == "CONTINUWITTY_PASSWORD" {
			return "password"
		}
		return ""
	}
	var out bytes.Buffer
	invoke := func(args ...string) error {
		return Run(context.Background(), append(args, "--url", backend.URL, "--username", "admin"), strings.NewReader(""), &out, io.Discard, env, "test")
	}
	if err := invoke("token", "create", "--name", "test token", "--scope", "write", "--project", "one", "--project", "two", "--output", output); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), "top-secret") {
		t.Fatal("saved secret leaked to output")
	}
	raw, err := os.ReadFile(output)
	if err != nil || string(raw) != "top-secret\n" {
		t.Fatalf("secret not saved: %v", err)
	}
	info, _ := os.Stat(output)
	if info.Mode().Perm() != 0600 {
		t.Fatal("unsafe permissions")
	}
	before := len(calls)
	if err := invoke("token", "create", "--name", "another", "--output", output); err == nil {
		t.Fatal("accepted existing output")
	}
	if len(calls) != before {
		t.Fatal("issued token before checking output")
	}
	if err := invoke("token", "list", "--limit", "10", "--offset", "20"); err != nil {
		t.Fatal(err)
	}
	if calls[len(calls)-1] != "GET /api/v1/mcp/tokens?limit=10&offset=20" {
		t.Fatal(calls)
	}
	if err := invoke("token", "revoke", "--id", "00000000-0000-0000-0000-000000000001"); err != nil {
		t.Fatal(err)
	}
}

func TestAdminClientRejectsRedirectAndRedactsErrorBody(t *testing.T) {
	destination := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { t.Error("followed redirect") }))
	defer destination.Close()
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Location", destination.URL)
		w.WriteHeader(302)
		io.WriteString(w, "secret password")
	}))
	defer backend.Close()
	client, _ := newAdminClient(backend.URL)
	if err := client.login(context.Background(), "admin", "password"); err == nil || strings.Contains(err.Error(), "secret password") {
		t.Fatal("unsafe response")
	}
	o := tokenOptions{base: "https://example.com"}
	if _, _, err := o.credentials(func(string) string { return "" }); err == nil {
		t.Fatal("sent local credentials to remote")
	}
}

func TestEveryCommandHasHelp(t *testing.T) {
	for _, args := range [][]string{{"--help"}, {"version", "--help"}, {"serve", "--help"}, {"mcp", "--help"}, {"credentials", "--help"}, {"token", "--help"}, {"token", "create", "--help"}, {"token", "list", "--help"}, {"token", "revoke", "--help"}, {"integrate", "--help"}, {"integrate", "claude", "--help"}, {"integrate", "codex", "--help"}, {"integrate", "copilot", "--help"}, {"integrate", "vscode", "--help"}, {"help", "token", "create"}} {
		t.Run(strings.Join(args, " "), func(t *testing.T) {
			var output bytes.Buffer
			if err := Run(context.Background(), args, strings.NewReader(""), &output, &output, func(string) string { return "" }, "test"); err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(output.String(), "Usage") {
				t.Fatal("missing usage")
			}
		})
	}
}
