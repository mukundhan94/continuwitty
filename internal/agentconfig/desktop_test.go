package agentconfig

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func desktopFixture(t *testing.T) DesktopOptions {
	t.Helper()
	return DesktopOptions{Home: t.TempDir(), Entry: Entry{Command: "/opt/homebrew/bin/continuwitty", Args: []string{"mcp", "--token-file", "/private/token"}}}
}

func TestDesktopPreviewDoesNotWrite(t *testing.T) {
	options := desktopFixture(t)
	options.Preview = true
	result, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	if !result.WouldChange {
		t.Fatal("missing planned change")
	}
	if result.Changed {
		t.Fatal("preview reports mutation")
	}
	if _, err := os.Stat(filepath.Join(options.Home, "Library")); !os.IsNotExist(err) {
		t.Fatal("preview created directories")
	}
}

func TestDesktopPreservesSettingsAndBacksUp(t *testing.T) {
	options := desktopFixture(t)
	path := filepath.Join(options.Home, "Library", "Application Support", "Claude", "claude_desktop_config.json")
	original := []byte(`{"preferences":{"zoom":1},"mcpServers":{"other":{"command":"tool","env":{"KEEP":"private"}}}}`)
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, original, 0644); err != nil {
		t.Fatal(err)
	}
	result, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	backup, err := os.ReadFile(result.Backup)
	if err != nil {
		t.Fatal(err)
	}
	if string(backup) != string(original) {
		t.Fatal("backup changed")
	}
	assertDesktopPreserved(t, path)
	info, _ := os.Stat(result.Backup)
	if info.Mode().Perm() != 0600 {
		t.Fatal("backup is not private")
	}
}

func TestDesktopRepeatedSetupIsIdempotent(t *testing.T) {
	options := desktopFixture(t)
	if _, err := Desktop(options); err != nil {
		t.Fatal(err)
	}
	second, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	if second.Changed {
		t.Fatal("repeat installation changed config")
	}
}

func assertDesktopPreserved(t *testing.T, path string) {
	t.Helper()
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	var root map[string]json.RawMessage
	if err := json.Unmarshal(raw, &root); err != nil {
		t.Fatal(err)
	}
	var prefs map[string]int
	if err := json.Unmarshal(root["preferences"], &prefs); err != nil {
		t.Fatal(err)
	}
	if prefs["zoom"] != 1 {
		t.Fatal("preferences lost")
	}

	if !strings.Contains(string(root["mcpServers"]), `"other"`) {
		t.Fatal("other server lost")
	}
	if !strings.Contains(string(root["mcpServers"]), `"private"`) {
		t.Fatal("other credentials lost")
	}
}

func TestDesktopConflictsRequireReplace(t *testing.T) {
	options := desktopFixture(t)
	first, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	options.Entry.Command = "/different/continuwitty"
	if _, err := Desktop(options); err == nil {
		t.Fatal("overwrote existing entry")
	}
	options.Replace = true
	replaced, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	if replaced.Backup == "" {
		t.Fatal("replacement missing backup")
	}
	before, _ := os.ReadFile(replaced.Backup)
	if !strings.Contains(string(before), first.Entry.Command) {
		t.Fatal("backup lacks original entry")
	}
}

func TestDesktopInvalidConfigPreserved(t *testing.T) {
	for _, raw := range []string{"", "{", "null", "[]", `{"mcpServers":null}`, `{"mcpServers":[]}`} {
		t.Run(raw, func(t *testing.T) {
			options := desktopFixture(t)
			path := filepath.Join(options.Home, "Library", "Application Support", "Claude", "claude_desktop_config.json")
			os.MkdirAll(filepath.Dir(path), 0700)
			os.WriteFile(path, []byte(raw), 0600)
			if _, err := Desktop(options); err == nil {
				t.Fatal("accepted malformed config")
			}
			current, _ := os.ReadFile(path)
			if string(current) != raw {
				t.Fatal("damaged config")
			}
		})
	}
}

func TestDesktopRejectsConcurrentSetup(t *testing.T) {
	options := desktopFixture(t)
	result, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	unlock, err := lockConfig(filepath.Dir(result.Path))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := Desktop(options); err == nil {
		t.Fatal("ignored configuration lock")
	}
	unlock()
}

func TestDesktopRejectsSymlinkConfig(t *testing.T) {
	options := desktopFixture(t)
	result, err := Desktop(options)
	if err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(options.Home, "original.json")
	if err := os.Rename(result.Path, target); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, result.Path); err != nil {
		t.Fatal(err)
	}
	if _, err := Desktop(options); err == nil {
		t.Fatal("followed config symlink")
	}
}
