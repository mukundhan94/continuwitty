package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"engram/internal/mcptokens"
	"github.com/google/uuid"
)

func invokeImport(input string, args ...string) (string, error) {
	var output bytes.Buffer
	err := Run(context.Background(), append([]string{"token", "import"}, args...), strings.NewReader(input), &output, &output, func(string) string { return "" }, "test")
	return output.String(), err
}

func TestImportTokenPrivateAndNonOverwriting(t *testing.T) {
	path := filepath.Join(t.TempDir(), "nested", "team.token")
	token := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	output, err := invokeImport(token+"\n", "--output", path)
	if err != nil {
		t.Fatal(err)
	}
	var result struct {
		TokenFile string `json:"token_file"`
		Verified  bool   `json:"server_verified"`
	}
	if err := json.Unmarshal([]byte(output), &result); err != nil {
		t.Fatal(err)
	}
	if result.TokenFile != path {
		t.Fatal("incorrect token path")
	}
	if result.Verified || strings.Contains(output, token) {
		t.Fatal("import leaked a token or claimed server verification")
	}
	assertImportedFile(t, path, token)
	if _, err := invokeImport(token, "--output", path); err == nil {
		t.Fatal("overwrote existing token")
	}
	assertImportedFile(t, path, token)
}

func assertImportedFile(t *testing.T, path, token string) {
	t.Helper()
	info, err := os.Stat(path)
	if err != nil || info.Mode().Perm() != 0600 {
		t.Fatal("token file is not owner-only")
	}
	raw, err := os.ReadFile(path)
	if err != nil || string(raw) != token+"\n" {
		t.Fatal("token contents changed")
	}
}

func TestImportRejectsInvalidInputWithoutWriting(t *testing.T) {
	token := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	for _, input := range []string{"", "raw-secret-invalid", strings.Repeat("s", 4097), token + "\n" + token} {
		path := filepath.Join(t.TempDir(), "team.token")
		output, err := invokeImport(input, "--output", path)
		if err == nil || output != "" {
			t.Fatal("accepted invalid input or printed it")
		}
		if _, err := os.Lstat(path); !os.IsNotExist(err) {
			t.Fatal("invalid import created a file")
		}
	}
}

func TestImportRejectsSymlink(t *testing.T) {
	dir := t.TempDir()
	target, link := filepath.Join(dir, "target"), filepath.Join(dir, "link")
	if err := os.WriteFile(target, []byte("preserve"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, link); err != nil {
		t.Fatal(err)
	}
	token := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	if _, err := invokeImport(token, "--output", link); err == nil {
		t.Fatal("accepted symlink")
	}
	raw, _ := os.ReadFile(target)
	if string(raw) != "preserve" {
		t.Fatal("modified symlink target")
	}
}
