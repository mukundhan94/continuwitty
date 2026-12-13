// Package localdb manages a private native Postgres process for the macOS CLI.
package localdb

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

// DefaultBin is set by the Homebrew formula to its versioned dependency path.
var DefaultBin string

func Binaries(override string) (string, error) {
	if runtime.GOOS != "darwin" {
		return "", errors.New("managed Postgres is supported on macOS; set DATABASE_URL for an external database")
	}
	candidates := []string{override, DefaultBin, "/opt/homebrew/opt/postgresql@17/bin", "/usr/local/opt/postgresql@17/bin"}
	for _, dir := range candidates {
		if dir == "" {
			continue
		}
		if err := validateBinaries(dir); err == nil {
			return dir, nil
		} else if override != "" {
			return "", err
		}
	}
	return "", errors.New("Postgres 17 with pgvector is required: brew install postgresql@17 pgvector (or pass --postgres-bin)")
}

func validateBinaries(dir string) error {
	for _, name := range []string{"initdb", "postgres", "pg_config"} {
		info, err := os.Stat(filepath.Join(dir, name))
		if err != nil || info.IsDir() || info.Mode().Perm()&0111 == 0 {
			return fmt.Errorf("missing executable %s in %s", name, dir)
		}
	}
	version, err := exec.Command(filepath.Join(dir, "postgres"), "--version").Output()
	if err != nil {
		return err
	}
	if !strings.HasPrefix(strings.TrimSpace(string(version)), "postgres (PostgreSQL) 17.") {
		return errors.New("managed database requires Postgres 17; major upgrades must be migrated explicitly")
	}
	share, err := exec.Command(filepath.Join(dir, "pg_config"), "--sharedir").Output()
	if err != nil {
		return err
	}
	if _, err := os.Stat(filepath.Join(strings.TrimSpace(string(share)), "extension", "vector.control")); err != nil {
		return errors.New("pgvector is missing for Postgres 17: brew install pgvector")
	}
	return nil
}
