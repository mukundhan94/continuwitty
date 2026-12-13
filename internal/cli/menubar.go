//go:build !client

package cli

import (
	"context"
	"errors"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func runMenubar(ctx context.Context, args []string, out io.Writer) error {
	if len(args) > 0 {
		if isHelp(args[0]) {
			_, err := io.WriteString(out, "Usage: continuwitty menubar\nOpen the macOS menu bar companion. Install with Homebrew or run make menubar-build.\nClosing the companion leaves the server running.\n")
			return err
		}
		return errors.New("menubar does not accept arguments")
	}
	if runtime.GOOS != "darwin" {
		return errors.New("menubar requires macOS")
	}
	executable, err := os.Executable()
	if err != nil {
		return err
	}
	executable, err = filepath.EvalSymlinks(executable)
	if err != nil {
		return err
	}
	return openMenuBar(ctx, executable)
}

func openMenuBar(ctx context.Context, executable string) error {
	for _, app := range menuBarPaths(executable) {
		if info, err := os.Stat(filepath.Join(app, "Contents", "MacOS", "ContinuwittyMenu")); err == nil && !info.IsDir() {
			return exec.CommandContext(ctx, "/usr/bin/open", app).Run()
		}
	}
	return errors.New("menu bar app not found; upgrade the Homebrew formula or run make menubar-build")
}

func menuBarPaths(executable string) []string {
	prefix := filepath.Dir(filepath.Dir(executable))
	return []string{filepath.Join(prefix, "libexec", "Continuwitty.app"), filepath.Join(prefix, "bin", "Continuwitty.app"), "/Applications/Continuwitty.app"}
}
