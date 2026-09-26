package agentconfig

import (
	"encoding/json"
	"errors"
	"path/filepath"

	"github.com/pelletier/go-toml/v2"
)

// Inspection never serializes arbitrary client configuration or environment values.
type Inspection struct {
	State  string `json:"state"`
	Detail string `json:"detail"`
	Entry  *Entry `json:"-"`
}

type InspectOptions struct {
	Home   string
	Target string
	Getenv func(string) string
}

type inspectionEntry struct {
	Command  string         `json:"command" toml:"command"`
	Args     []string       `json:"args" toml:"args"`
	Disabled bool           `json:"disabled" toml:"disabled"`
	Enabled  *bool          `json:"enabled" toml:"enabled"`
	Env      map[string]any `json:"env" toml:"env"`
	Type     string         `json:"type" toml:"type"`
}

func Inspect(options InspectOptions) Inspection {
	path, key := options.location()
	if path == "" {
		return Inspection{State: "uninspected", Detail: "No supported user configuration adapter."}
	}
	raw, err := readConfig(path)
	if err != nil {
		return Inspection{State: "unreadable", Detail: "User configuration is unreadable, oversized, or a symlink."}
	}
	if raw == nil {
		return Inspection{State: "missing", Detail: "No user-level configuration file. Workspace/profile settings are not inspected."}
	}
	entry, found, err := decodeInspection(raw, key)
	if err != nil {
		return Inspection{State: "uninspected", Detail: "Configuration format is invalid or unsupported (JSONC/profiles are not supported)."}
	}
	if !found {
		return Inspection{State: "missing", Detail: "No user-level continuwitty entry. Workspace/profile settings are not inspected."}
	}
	return inspectEntry(entry)
}

func (o InspectOptions) location() (string, string) {
	switch o.Target {
	case "codex":
		return filepath.Join(o.directory("CODEX_HOME", filepath.Join(o.Home, ".codex")), "config.toml"), "mcp_servers"
	case "claude":
		if dir := o.getenv("CLAUDE_CONFIG_DIR"); dir != "" {
			return filepath.Join(dir, ".claude.json"), "mcpServers"
		}
		return filepath.Join(o.Home, ".claude.json"), "mcpServers"
	case "claude-desktop":
		return filepath.Join(o.Home, "Library/Application Support/Claude/claude_desktop_config.json"), "mcpServers"
	case "copilot":
		return filepath.Join(o.Home, ".copilot/mcp-config.json"), "mcpServers"
	case "vscode":
		return filepath.Join(o.Home, "Library/Application Support/Code/User/mcp.json"), "servers"
	}
	return "", ""
}

func (o InspectOptions) getenv(key string) string {
	if o.Getenv == nil {
		return ""
	}
	return o.Getenv(key)
}

func (o InspectOptions) directory(key, fallback string) string {
	if value := o.getenv(key); value != "" {
		return value
	}
	return fallback
}

func decodeInspection(raw []byte, key string) (inspectionEntry, bool, error) {
	if key == "mcp_servers" {
		// Decode only the MCP table: unrelated scalar settings must remain unrestricted.
		var document struct {
			Servers map[string]inspectionEntry `toml:"mcp_servers"`
		}
		err := toml.Unmarshal(raw, &document)
		entry, found := document.Servers["continuwitty"]
		return entry, found, err
	}
	var document map[string]json.RawMessage
	if err := json.Unmarshal(raw, &document); err != nil {
		return inspectionEntry{}, false, err
	}
	if document == nil {
		return inspectionEntry{}, false, errors.New("invalid configuration object")
	}
	if document[key] == nil {
		return inspectionEntry{}, false, nil
	}
	var entries map[string]inspectionEntry
	if err := json.Unmarshal(document[key], &entries); err != nil {
		return inspectionEntry{}, false, err
	}
	if entries == nil {
		return inspectionEntry{}, false, errors.New("invalid server map")
	}
	entry, found := entries["continuwitty"]
	return entry, found, nil
}

func inspectEntry(entry inspectionEntry) Inspection {
	if entry.Disabled {
		return Inspection{State: "disabled", Detail: "The user-level entry is disabled."}
	}
	if entry.Enabled != nil && !*entry.Enabled {
		return Inspection{State: "disabled", Detail: "The user-level entry is disabled."}
	}
	if len(entry.Env) > 0 {
		return Inspection{State: "uninspected", Detail: "Entry has environment overrides; effective configuration has not been verified."}
	}
	switch entry.Type {
	case "", "stdio", "local":
	default:
		return Inspection{State: "uninspected", Detail: "Non-stdio configuration is not inspected."}
	}
	return Inspection{State: "entry_found", Entry: &Entry{Command: entry.Command, Args: entry.Args}}
}
