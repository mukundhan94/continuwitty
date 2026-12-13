package localstate

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLockAndPersistentSecrets(t *testing.T) {
	dir := t.TempDir()
	unlock, err := Lock(dir)
	if err != nil {
		t.Fatal(err)
	}
	if second, err := Lock(dir); err == nil {
		second()
		t.Fatal("double lock accepted")
	}
	first, err := Ensure(dir)
	if err != nil {
		t.Fatal(err)
	}
	second, err := Ensure(dir)
	if err != nil || first != second {
		t.Fatal("secrets changed")
	}
	if len(first.Password) < 32 || first.Password == first.TokenPepper {
		t.Fatal("weak secrets")
	}
	info, _ := os.Stat(filepath.Join(dir, "credentials.json"))
	if info.Mode().Perm() != 0600 {
		t.Fatal("credentials not private")
	}
	unlock()
	unlock2, err := Lock(dir)
	if err != nil {
		t.Fatal(err)
	}
	unlock2()
}

func TestSecretsRefuseOverwriteAndUnsafeFiles(t *testing.T) {
	path := filepath.Join(t.TempDir(), "token")
	if err := WriteNew(path, []byte("old")); err != nil {
		t.Fatal(err)
	}
	if err := WriteNew(path, []byte("new")); err == nil {
		t.Fatal("overwrote token")
	}
	os.Chmod(path, 0644)
	if _, err := ReadSecret(path); err == nil {
		t.Fatal("accepted shared token")
	}
	link := path + "-link"
	os.Symlink(path, link)
	if _, err := ReadSecret(link); err == nil {
		t.Fatal("accepted symlink")
	}
}
