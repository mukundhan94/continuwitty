package main

import (
	"fmt"
	"strings"

	"gopkg.in/yaml.v3"
)

func parseFrontmatter(text string) (map[string]any, error) {
	text = strings.ReplaceAll(text, "\r\n", "\n")
	if !strings.HasPrefix(text, "---\n") {
		return nil, fmt.Errorf("missing YAML frontmatter")
	}
	header, _, found := strings.Cut(text[4:], "\n---\n")
	if !found {
		return nil, fmt.Errorf("unterminated YAML frontmatter")
	}
	var fields map[string]any
	if err := yaml.Unmarshal([]byte(header), &fields); err != nil {
		return nil, fmt.Errorf("invalid YAML: %w", err)
	}
	return fields, nil
}

func requiredMetadata(fields map[string]any) []string {
	var issues []string
	for _, key := range []string{"name", "description"} {
		value, ok := fields[key].(string)
		if !ok || strings.TrimSpace(value) == "" {
			issues = append(issues, key+" must be a non-empty string")
		}
	}
	return issues
}

func optionalMetadata(fields map[string]any) []string {
	var issues []string
	if hint, exists := fields["argument-hint"]; exists {
		if _, ok := hint.(string); !ok {
			issues = append(issues, "argument-hint must be a string")
		}
	}
	for _, key := range []string{"user-invocable", "disable-model-invocation"} {
		value, exists := fields[key]
		if !exists {
			continue
		}
		if _, ok := value.(bool); !ok {
			issues = append(issues, key+" must be a boolean")
		}
	}
	return issues
}
