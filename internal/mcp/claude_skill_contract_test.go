package mcp

import (
	"encoding/json"
	"os"
	"reflect"
	"regexp"
	"slices"
	"strings"
	"testing"
)

func TestClaudeSkillReferencesPublishedTools(t *testing.T) {
	body, err := os.ReadFile("../../web/public/skills/continuwitty/SKILL.md")
	if err != nil {
		t.Fatal(err)
	}
	names := skillToolReferences(string(body))
	if len(names) == 0 {
		t.Fatal("skill has no tool references")
	}
	for _, match := range names {
		name := canonicalToolName(toolIdentifier(match[1]))
		if !toolExists(name) {
			t.Errorf("skill references unpublished tool %s", match[1])
		}
	}
}

func skillToolReferences(body string) [][]string {
	var names [][]string
	pattern := regexp.MustCompile("`((?:engram|project)_[a-z_]+)`")
	for _, line := range strings.Split(body, "\n") {
		columns := strings.Split(line, "|")
		if len(columns) == 5 {
			names = append(names, pattern.FindAllStringSubmatch(columns[2], -1)...)
		}
	}
	return names
}

func TestClaudeSkillFixtureMatchesRequiredInputs(t *testing.T) {
	body, err := os.ReadFile("../../evals/claude-skill/tools.json")
	if err != nil {
		t.Fatal(err)
	}
	var tools []struct {
		Name        string         `json:"name"`
		InputSchema map[string]any `json:"inputSchema"`
	}
	if err := json.Unmarshal(body, &tools); err != nil {
		t.Fatal(err)
	}
	for _, tool := range tools {
		t.Run(tool.Name, func(t *testing.T) {
			name := canonicalToolName(toolIdentifier(tool.Name))
			if !toolExists(name) {
				t.Fatalf("unknown fixture tool %s", name)
			}
			real := resolvedCatalogEntry(name.String()).inputSchema
			verifyFixtureInputs(t, tool.InputSchema, real)
		})
	}
}

func verifyFixtureInputs(t *testing.T, fixture, real map[string]any) {
	t.Helper()
	required, _ := fixture["required"].([]any)
	expected, _ := real["required"].([]any)
	if !slices.Equal(required, expected) {
		t.Errorf("fixture required inputs %v differ from published %v", fixture["required"], real["required"])
	}
	properties := real["properties"].(map[string]any)
	for key, value := range fixture["properties"].(map[string]any) {
		actual, ok := properties[key].(map[string]any)
		if !ok {
			t.Errorf("unpublished fixture input %s", key)
			continue
		}
		verifyFixtureProperty(t, key, value.(map[string]any), actual)
	}
}

func verifyFixtureProperty(t *testing.T, key string, fixture, actual map[string]any) {
	t.Helper()
	for field, expected := range fixture {
		if !reflect.DeepEqual(expected, actual[field]) {
			t.Errorf("fixture %s.%s differs from published schema", key, field)
		}
	}
}

func TestClaudeSkillDoesNotContainRuntimeCredentials(t *testing.T) {
	body, err := os.ReadFile("../../web/public/skills/continuwitty/SKILL.md")
	if err != nil {
		t.Fatal(err)
	}
	for _, marker := range []string{"engram_mcp_", "BEGIN PRIVATE KEY", "100.77.31.89", "admin123"} {
		if strings.Contains(string(body), marker) {
			t.Errorf("downloadable skill contains runtime-specific credential/address marker %q", marker)
		}
	}
}
