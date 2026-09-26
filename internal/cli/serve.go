package cli

import (
	"context"
	"errors"
	"flag"
	"io"
	"io/fs"
	"log/slog"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"

	"engram/internal/config"
	"engram/internal/server"
	"engram/web"
)

func runServe(ctx context.Context, args []string, diagnostics io.Writer) error {
	flags := flag.NewFlagSet("serve", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	host := flags.String("host", "127.0.0.1", "HTTP listen host")
	port := flags.Int("port", 8000, "HTTP port for web UI, API, and MCP")
	dir := flags.String("web-dir", "", "override bundled web UI directory")
	dataDir := flags.String("data-dir", "", "local state directory (default user config directory/continuwitty)")
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("serve does not accept positional arguments")
	}
	if *port < 1 || *port > 65535 {
		return errors.New("port must be between 1 and 65535")
	}
	var assets fs.FS
	var err error
	if *dir != "" {
		assets = os.DirFS(*dir)
	} else {
		assets, err = web.Assets()
	}
	if err != nil {
		return err
	}
	if _, err := fs.ReadFile(assets, "index.html"); err != nil {
		return errors.New("web UI index.html missing; run make cli-build")
	}
	settings, err := config.LoadSettings()
	if err != nil {
		return err
	}
	settings.APIHost, settings.APIPort = *host, *port
	if *dataDir == "" {
		base, err := os.UserConfigDir()
		if err != nil {
			return err
		}
		*dataDir = filepath.Join(base, "continuwitty")
	}
	if err := os.MkdirAll(*dataDir, 0700); err != nil {
		return err
	}
	if os.Getenv("AUDIT_LOG_PATH") == "" {
		settings.AuditLogPath = filepath.Join(*dataDir, "audit_events.jsonl")
	}
	if os.Getenv("LANGGRAPH_CHECKPOINT_PATH") == "" {
		settings.LanggraphCheckpointPath = filepath.Join(*dataDir, "checkpoints.sqlite")
	}
	logger := slog.New(slog.NewTextHandler(diagnostics, nil))
	return server.Run(ctx, settings, logger, func(api http.Handler) http.Handler { return withWebUI(api, assets) })
}

// withWebUI keeps API/auth endpoints intact while supporting React deep links.
func withWebUI(api http.Handler, assets fs.FS) http.Handler {
	files := http.FileServer(http.FS(assets))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if backendPath(r.URL.Path) || (r.Method != http.MethodGet && r.Method != http.MethodHead) {
			api.ServeHTTP(w, r)
			return
		}
		name := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
		if name != "." && name != "" {
			if info, err := fs.Stat(assets, name); err == nil && !info.IsDir() {
				files.ServeHTTP(w, r)
				return
			}
		}
		if path.Ext(name) != "" || name == "assets" || strings.HasPrefix(name, "assets/") {
			http.NotFound(w, r)
			return
		}
		index, err := fs.ReadFile(assets, "index.html")
		if err != nil {
			http.Error(w, "web UI unavailable", 500)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		if r.Method != http.MethodHead {
			_, _ = w.Write(index)
		}
	})
}

func backendPath(p string) bool {
	for _, prefix := range []string{"/api", "/oauth", "/.well-known", "/login/oidc", "/logout", "/healthz", "/ui"} {
		if p == prefix || strings.HasPrefix(p, prefix+"/") {
			return true
		}
	}
	return false
}
