package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAgentDiscoveryFindsHomeInstall(t *testing.T) {
	home := t.TempDir()
	path := filepath.Join(home, ".local", "bin", "cw-test-client")
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("#!/bin/sh\n"), 0700); err != nil {
		t.Fatal(err)
	}
	if got := discoverExecutable("cw-test-client", home); got != path {
		t.Fatal(got)
	}
	app := filepath.Join(home, "Applications", "Fixture.app")
	if err := os.MkdirAll(app, 0700); err != nil {
		t.Fatal(err)
	}
	if got := discoverApp("Fixture.app", home); got != app {
		t.Fatal(got)
	}
}

func TestAgentListNeedsNoToken(t *testing.T) {
	var output bytes.Buffer
	err := Run(context.Background(), []string{"integrate", "list"}, strings.NewReader(""), &output, &output, func(string) string { return "" }, "test")
	if err != nil {
		t.Fatal(err)
	}
	var records []agentInstallation
	if err := json.Unmarshal(output.Bytes(), &records); err != nil {
		t.Fatal(err)
	}
	if len(records) != 5 {
		t.Fatal("missing supported clients")
	}
}
