package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func instructionFixture(t *testing.T) string {
	t.Helper()
	root := t.TempDir()
	files := map[string]string{
		"AGENTS.md":                       "`skills/example/SKILL.md`\n",
		"AGENT.md":                        "Run `make check`. Read `internal/example.go`.\n",
		"CLAUDE.md":                       "@AGENTS.md\n@AGENT.md\n",
		".github/copilot-instructions.md": "Read `AGENTS.md` and `AGENT.md`.\n",
		"Makefile":                        "check: test\ntest:\n",
		"internal/example.go":             "package example\n",
		"agents/sentinel.md":              "---\nname: sentinel\ndescription: Audit code\n---\n",
		"skills/example/SKILL.md":         "---\nname: example\ndescription: Test a fixture\nargument-hint: \"[path]\"\n---\nRun `make check`.\n",
	}
	for path, content := range files {
		writeFixture(t, root, path, content)
	}
	for path, target := range map[string]string{".agents/skills": "../skills", ".claude/skills": "../skills", ".claude/agents": "../agents"} {
		if err := os.MkdirAll(filepath.Dir(filepath.Join(root, path)), 0755); err != nil {
			t.Fatal(err)
		}
		if err := os.Symlink(target, filepath.Join(root, path)); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

func writeFixture(t *testing.T, root, path, content string) {
	t.Helper()
	full := filepath.Join(root, path)
	if err := os.MkdirAll(filepath.Dir(full), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(full, []byte(content), 0644); err != nil {
		t.Fatal(err)
	}
}

func TestValidInstructions(t *testing.T) {
	root := instructionFixture(t)
	if issues := check(root); len(issues) != 0 {
		t.Fatalf("valid fixture rejected: %v", issues)
	}
}

func TestBrokenInstructions(t *testing.T) {
	cases := []struct{ name, path, content, want string }{
		{"missing frontmatter", "skills/example/SKILL.md", "# Example", "frontmatter"},
		{"list argument hint", "skills/example/SKILL.md", "---\nname: example\ndescription: Test\nargument-hint: [path]\n---\n", "argument-hint"},
		{"wrong name", "skills/example/SKILL.md", "---\nname: another\ndescription: Test\n---\n", "directory name"},
		{"empty description", "skills/example/SKILL.md", "---\nname: example\ndescription: ''\n---\n", "description"},
		{"malformed yaml", "skills/example/SKILL.md", "---\nname: [\n---\n", "YAML"},
		{"missing catalog entry", "AGENTS.md", "# Skills\n", "catalog"},
		{"stale catalog entry", "AGENTS.md", "`skills/example/SKILL.md`\n`skills/removed/SKILL.md`", "removed"},
		{"unknown make target", "AGENT.md", "Run `make nonexistent`.", "nonexistent"},
		{"missing Markdown link", "AGENTS.md", "`skills/example/SKILL.md` [guide](docs/missing.md)", "docs/missing.md"},
		{"duplicate YAML field", "skills/example/SKILL.md", "---\nname: example\nname: example\ndescription: Test\n---\n", "YAML"},
		{"wrong boolean", "skills/example/SKILL.md", "---\nname: example\ndescription: Test\nuser-invocable: yes\n---\n", "boolean"},
		{"missing file", "AGENT.md", "Read `internal/missing.go`.", "internal/missing.go"},
		{"missing Claude import", "CLAUDE.md", "@AGENTS.md\n", "@AGENT.md"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			root := instructionFixture(t)
			writeFixture(t, root, tc.path, tc.content)
			issues := strings.Join(check(root), "\n")
			if !strings.Contains(issues, tc.want) {
				t.Fatalf("wanted %q, got %q", tc.want, issues)
			}
		})
	}
}

func TestBrokenDiscoveryLink(t *testing.T) {
	root := instructionFixture(t)
	path := filepath.Join(root, ".agents/skills")
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink("../missing", path); err != nil {
		t.Fatal(err)
	}
	if issues := strings.Join(check(root), "\n"); !strings.Contains(issues, ".agents/skills") {
		t.Fatalf("missing link failure: %s", issues)
	}
}

func TestIllustrativeReferencesAreIgnored(t *testing.T) {
	root := instructionFixture(t)
	writeFixture(t, root, "AGENT.md", "`internal/<domain>/*.go` and `skills/<name>/SKILL.md` are patterns. Use `make check`.")
	if issues := check(root); len(issues) != 0 {
		t.Fatal(issues)
	}
}
