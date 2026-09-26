package agentconfig

import (
	"os"
	"path/filepath"
	"testing"
)

func TestInspectUserConfigurations(t *testing.T) {
	for _, target := range []string{"codex", "claude", "claude-desktop", "copilot", "vscode"} {
		t.Run(target, func(t *testing.T) { checkUserInspection(t, target) })
	}
}

func checkUserInspection(t *testing.T, target string) {
	options := InspectOptions{Home: t.TempDir(), Target: target}
	path, key := options.location()
	if result := Inspect(options); result.State != "missing" {
		t.Fatal(result)
	}
	raw := []byte(`{"` + key + `":{"continuwitty":{"command":"/test/continuwitty","args":["mcp","--token-file","/test/token"]}},"unrelated":"keep"}`)
	if target == "codex" {
		raw = []byte("model='example'\n[mcp_servers.continuwitty]\ncommand='/test/continuwitty'\nargs=['mcp','--token-file','/test/token']\n")
	}
	writeInspectionFixture(t, path, raw)
	result := Inspect(options)
	if result.State != "entry_found" || result.Entry == nil {
		t.Fatal(result)
	}
	if result.Entry.Command != "/test/continuwitty" {
		t.Fatal("wrong command")
	}
	after, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if string(after) != string(raw) {
		t.Fatal("inspection changed settings")
	}

}

func writeInspectionFixture(t *testing.T, path string, raw []byte) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, raw, 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestInspectSpecialStates(t *testing.T) {
	cases := []struct{ raw, state string }{
		{`{"mcpServers":{}}`, "missing"},
		{`{"mcpServers":{"continuwitty":{"disabled":true}}}`, "disabled"},
		{`{"mcpServers":{"continuwitty":{"enabled":false}}}`, "disabled"},
		{`{"mcpServers":{"continuwitty":{"type":"http"}}}`, "uninspected"},
		{`{"mcpServers":{"continuwitty":{"env":{"TOKEN":"sensitive"}}}}`, "uninspected"},
		{`// unsupported JSONC`, "uninspected"},
		{`null`, "uninspected"},
		{`{"mcpServers":null}`, "uninspected"},
	}
	for _, tc := range cases {
		options := InspectOptions{Home: t.TempDir(), Target: "claude"}
		path, _ := options.location()
		writeInspectionFixture(t, path, []byte(tc.raw))
		if result := Inspect(options); result.State != tc.state {
			t.Fatalf("got %s want %s", result.State, tc.state)
		}
	}
}

func TestInspectRejectsSymlinkAndUsesOverrides(t *testing.T) {
	home := t.TempDir()
	custom := filepath.Join(home, "custom")
	options := InspectOptions{Home: home, Target: "claude", Getenv: func(string) string { return custom }}
	path, _ := options.location()
	if path != filepath.Join(custom, ".claude.json") {
		t.Fatal("override ignored")
	}
	writeInspectionFixture(t, path, []byte(`{}`))
	target := path + ".link"
	if err := os.Rename(path, target); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, path); err != nil {
		t.Fatal(err)
	}
	if result := Inspect(options); result.State != "unreadable" {
		t.Fatal(result)
	}
}
