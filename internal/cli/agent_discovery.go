package cli

import (
	"encoding/json"
	"errors"
	"io"
	"os"
	"os/exec"
	"path/filepath"
)

type agentInstallation struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Available  bool   `json:"available"`
	Executable string `json:"executable,omitempty"`
	App        string `json:"app,omitempty"`
}

type agentDefinition struct{ id, name, command, app string }

var agentDefinitions = []agentDefinition{
	{"codex", "Codex", "codex", "Codex.app"},
	{"claude", "Claude Code", "claude", ""},
	{"claude-desktop", "Claude Desktop", "", "Claude.app"},
	{"copilot", "Copilot CLI", "copilot", ""},
	{"vscode", "VS Code Copilot", "code", "Visual Studio Code.app"},
}

func listAgents(args []string, out io.Writer) error {
	if len(args) > 0 {
		return errors.New("integrate list does not accept arguments")
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	return json.NewEncoder(out).Encode(discoverAgents(home))
}

func discoverAgents(home string) []agentInstallation {
	installations := make([]agentInstallation, 0, len(agentDefinitions))
	for _, definition := range agentDefinitions {
		item := agentInstallation{ID: definition.id, Name: definition.name}
		item.Executable = discoverExecutable(definition.command, home)
		item.App = discoverApp(definition.app, home)
		item.Available = item.Executable != ""
		if definition.id == "claude-desktop" {
			item.Available = item.App != ""
		}
		installations = append(installations, item)
	}
	return installations
}

func discoverApp(name, home string) string {
	if name == "" {
		return ""
	}
	for _, dir := range []string{filepath.Join(home, "Applications"), "/Applications"} {
		path := filepath.Join(dir, name)
		if info, err := os.Stat(path); err == nil && info.IsDir() {
			return path
		}
	}
	return ""
}

func discoverExecutable(name, home string) string {
	if name == "" {
		return ""
	}
	if path, err := exec.LookPath(name); err == nil {
		absolute, _ := filepath.Abs(path)
		return absolute
	}
	for _, path := range executableCandidates(name, home) {
		if runnableFile(path) {
			return path
		}
	}
	return ""
}

func executableCandidates(name, home string) []string {
	paths := []string{filepath.Join(home, ".local", "bin", name), filepath.Join("/opt/homebrew/bin", name), filepath.Join("/usr/local/bin", name)}
	if name == "code" {
		for _, dir := range []string{filepath.Join(home, "Applications"), "/Applications"} {
			paths = append(paths, filepath.Join(dir, "Visual Studio Code.app", "Contents", "Resources", "app", "bin", "code"))
		}
	}
	return paths
}

func runnableFile(path string) bool {
	info, err := os.Stat(path)
	if err != nil {
		return false
	}
	if info.IsDir() {
		return false
	}
	return info.Mode()&0111 != 0
}
