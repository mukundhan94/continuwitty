// Package agentconfig manages opt-in MCP client configuration without exposing tokens.
package agentconfig

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"syscall"

	"engram/internal/localstate"
	"github.com/google/uuid"
)

type Entry struct {
	Command string   `json:"command"`
	Args    []string `json:"args"`
}

type DesktopOptions struct {
	Home    string
	Entry   Entry
	Replace bool
	Preview bool
}

type DesktopResult struct {
	WouldChange bool   `json:"would_change"`
	Path        string `json:"path"`
	Entry       Entry  `json:"entry"`
	Changed     bool   `json:"changed"`
	Backup      string `json:"backup,omitempty"`
	Preview     bool   `json:"preview"`
}

func Desktop(options DesktopOptions) (DesktopResult, error) {
	path := filepath.Join(options.Home, "Library", "Application Support", "Claude", "claude_desktop_config.json")
	result := DesktopResult{Path: path, Entry: options.Entry, Preview: options.Preview}
	if options.Preview {
		return previewDesktop(options, result)
	}
	unlock, err := lockConfig(filepath.Dir(path))
	if err != nil {
		return result, err
	}
	defer unlock()
	original, err := readConfig(path)
	if err != nil {
		return result, err
	}
	next, changed, err := mergeDesktop(original, options)
	if err != nil {
		return result, err
	}
	if !changed {
		return result, nil
	}
	result.Backup, err = replaceConfig(path, original, next)
	result.Changed = err == nil
	return result, err
}

func previewDesktop(options DesktopOptions, result DesktopResult) (DesktopResult, error) {
	original, err := readConfig(result.Path)
	if err != nil {
		return result, err
	}
	_, result.WouldChange, err = mergeDesktop(original, options)
	return result, err
}

func readConfig(path string) ([]byte, error) {
	info, err := os.Lstat(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() {
		return nil, errors.New("client config must be a regular file, not a symlink")
	}
	if info.Size() > 4*1024*1024 {
		return nil, errors.New("client config exceeds 4 MiB")
	}
	return os.ReadFile(path)
}

func mergeDesktop(original []byte, options DesktopOptions) ([]byte, bool, error) {
	root, err := desktopRoot(original)
	if err != nil {
		return nil, false, err
	}
	servers, err := desktopServers(root)
	if err != nil {
		return nil, false, err
	}
	entry, _ := json.Marshal(options.Entry)
	if prior, exists := servers["continuwitty"]; exists {
		if sameJSON(prior, entry) {
			return original, false, nil
		}
		if !options.Replace {
			return nil, false, errors.New("Continuwitty entry already exists; use --replace after reviewing --dry-run")
		}
	}
	servers["continuwitty"] = entry
	root["mcpServers"], _ = json.Marshal(servers)
	next, err := json.MarshalIndent(root, "", "  ")
	return append(next, '\n'), true, err
}

func desktopServers(root map[string]json.RawMessage) (map[string]json.RawMessage, error) {
	servers := map[string]json.RawMessage{}
	if raw, exists := root["mcpServers"]; exists {
		if json.Unmarshal(raw, &servers) != nil {
			return nil, errors.New("mcpServers must be an object")
		}
		if servers == nil {
			return nil, errors.New("mcpServers must be an object")
		}
	}
	return servers, nil
}

func sameJSON(a, b []byte) bool {
	var x, y any
	if json.Unmarshal(a, &x) != nil {
		return false
	}
	if json.Unmarshal(b, &y) != nil {
		return false
	}
	return reflect.DeepEqual(x, y)
}

func lockConfig(dir string) (func(), error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	path := filepath.Join(dir, ".continuwitty-config.lock")
	file, err := os.OpenFile(path, os.O_CREATE|os.O_RDWR|syscall.O_NOFOLLOW, 0600)
	if err != nil {
		return nil, err
	}
	if err := syscall.Flock(int(file.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		file.Close()
		return nil, errors.New("another Continuwitty setup is modifying this config")
	}
	return func() { _ = syscall.Flock(int(file.Fd()), syscall.LOCK_UN); _ = file.Close() }, nil
}

func replaceConfig(path string, original, next []byte) (string, error) {
	backup := ""
	if original != nil {
		backup = path + ".continuwitty-backup-" + uuid.NewString()
		if err := localstate.WriteNew(backup, original); err != nil {
			return "", err
		}
	}
	current, err := readConfig(path)
	if err != nil {
		return backup, err
	}
	if !bytes.Equal(current, original) {
		return backup, errors.New("client config changed during setup; retry")
	}
	temp, err := os.CreateTemp(filepath.Dir(path), ".continuwitty-config-*")
	if err != nil {
		return backup, err
	}
	defer os.Remove(temp.Name())
	_, writeErr := temp.Write(next)
	syncErr := temp.Sync()
	closeErr := temp.Close()
	if err := errors.Join(writeErr, syncErr, closeErr); err != nil {
		return backup, err
	}
	if err := os.Rename(temp.Name(), path); err != nil {
		return backup, fmt.Errorf("save client config: %w", err)
	}
	return backup, nil
}

func desktopRoot(original []byte) (map[string]json.RawMessage, error) {
	root := map[string]json.RawMessage{}
	if original == nil {
		return root, nil
	}
	if json.Unmarshal(original, &root) != nil {
		return nil, errors.New("invalid Claude Desktop JSON; config was not modified")
	}
	if root == nil {
		return nil, errors.New("Claude Desktop config must be an object")
	}
	return root, nil
}
