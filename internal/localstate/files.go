// Package localstate owns private local CLI state and secrets.
package localstate

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"syscall"
)

type Credentials struct {
	Username      string `json:"username"`
	Password      string `json:"password"`
	SessionSecret string `json:"session_secret"`
	TokenPepper   string `json:"token_pepper"`
	OAuthPepper   string `json:"oauth_pepper"`
}

func Directory(override string) (string, error) {
	if override != "" {
		return filepath.Abs(override)
	}
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(base, "continuwitty"), nil
}

func PrivateDirectory(dir string) error {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	info, err := os.Lstat(dir)
	if err != nil {
		return err
	}
	if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return errors.New("state directory must be a real directory")
	}
	return os.Chmod(dir, 0700)
}

// Lock prevents two server instances from owning the same local state.
func Lock(dir string) (func(), error) {
	if err := PrivateDirectory(dir); err != nil {
		return nil, err
	}
	file, err := os.OpenFile(filepath.Join(dir, "serve.lock"), os.O_CREATE|os.O_RDWR, 0600)
	if err != nil {
		return nil, err
	}
	if err := syscall.Flock(int(file.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		file.Close()
		return nil, errors.New("another server is using this data directory")
	}
	return func() { _ = syscall.Flock(int(file.Fd()), syscall.LOCK_UN); _ = file.Close() }, nil
}

func Load(dir string) (Credentials, error) {
	var value Credentials
	raw, err := ReadSecret(filepath.Join(dir, "credentials.json"))
	if err != nil {
		return value, err
	}
	if err := json.Unmarshal(raw, &value); err != nil {
		return value, errors.New("invalid local credentials file")
	}
	if value.Username == "" || value.Password == "" || value.SessionSecret == "" || value.TokenPepper == "" || value.OAuthPepper == "" {
		return value, errors.New("incomplete local credentials file")
	}
	return value, nil
}

// Ensure must run under the state lock. Existing credentials are never rotated.
func Ensure(dir string) (Credentials, error) {
	value, err := Load(dir)
	if err == nil {
		return value, nil
	}
	if !errors.Is(err, os.ErrNotExist) {
		return value, err
	}
	secrets := make([]string, 4)
	for i := range secrets {
		var b [32]byte
		if _, err := rand.Read(b[:]); err != nil {
			return value, err
		}
		secrets[i] = hex.EncodeToString(b[:])
	}
	value = Credentials{Username: "admin", Password: secrets[0], SessionSecret: secrets[1], TokenPepper: secrets[2], OAuthPepper: secrets[3]}
	raw, err := json.MarshalIndent(value, "", "  ")
	if err != nil {
		return value, err
	}
	return value, WriteNew(filepath.Join(dir, "credentials.json"), append(raw, '\n'))
}

func ReadSecret(path string) ([]byte, error) {
	info, err := os.Lstat(path)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() || info.Mode().Perm()&0077 != 0 {
		return nil, fmt.Errorf("%s must be a regular file readable only by its owner (chmod 600)", path)
	}
	return os.ReadFile(path)
}

func WriteNew(path string, data []byte) error {
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	file, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, writeErr := file.Write(data)
	syncErr := file.Sync()
	closeErr := file.Close()
	if err := errors.Join(writeErr, syncErr, closeErr); err != nil {
		_ = os.Remove(path)
		return err
	}
	return nil
}
