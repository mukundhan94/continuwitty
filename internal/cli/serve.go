//go:build !client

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
	"engram/internal/localdb"
	"engram/internal/localstate"
	"engram/internal/server"
	"engram/web"
	"fmt"
)

func runServe(ctx context.Context, args []string, diagnostics io.Writer) error {
	flags := flag.NewFlagSet("serve", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	host := flags.String("host", "127.0.0.1", "HTTP listen host (127.0.0.1: this Mac only; 0.0.0.0: allow LAN access; invite with a reachable hostname or LAN IP)")
	port := flags.Int("port", 8000, "HTTP port for web UI, API, and MCP")
	dir := flags.String("web-dir", "", "override bundled web UI directory")
	postgresBin := flags.String("postgres-bin", "", "Postgres 17 bin directory (default Homebrew dependency)")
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
	assets, err := loadAssets(*dir)
	if err != nil {
		return err
	}
	settings, err := config.LoadSettings()
	if err != nil {
		return err
	}
	settings.APIHost, settings.APIPort = *host, *port
	directory, err := localstate.Directory(*dataDir)
	if err != nil {
		return err
	}
	*dataDir = directory
	unlock, err := localstate.Lock(directory)
	if err != nil {
		return err
	}
	defer unlock()
	managed := os.Getenv("DATABASE_URL") == ""
	var database *localdb.Database
	if managed {
		database, err = startManagedDatabase(ctx, *postgresBin, directory, &settings)
		if err != nil {
			return err
		}
		defer func() {
			if err := database.Close(); err != nil {
				fmt.Fprintln(diagnostics, err)
			}
		}()
		settings.DatabaseURL = database.URL
		fmt.Fprintln(diagnostics, "Local login: run continuwitty credentials --data-dir", directory)
	}
	if os.Getenv("AUDIT_LOG_PATH") == "" {
		settings.AuditLogPath = filepath.Join(*dataDir, "audit_events.jsonl")
	}
	if os.Getenv("LANGGRAPH_CHECKPOINT_PATH") == "" {
		settings.LanggraphCheckpointPath = filepath.Join(*dataDir, "checkpoints.sqlite")
	}
	logger := slog.New(slog.NewTextHandler(diagnostics, nil))
	parent := ctx
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	watchDatabase(ctx, database, cancel)

	err = server.Run(ctx, settings, logger, server.Options{Wrap: func(api http.Handler) http.Handler { return withWebUI(api, assets) }, HardenLocalCredentials: managed})
	if databaseExited(database, parent) {
		return errors.New("managed Postgres exited; inspect postgres.log")
	}
	return err
}

// withWebUI keeps API/auth endpoints intact while supporting React deep links.
func withWebUI(api http.Handler, assets fs.FS) http.Handler {
	files := http.FileServer(http.FS(assets))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if backendRequest(r) {
			api.ServeHTTP(w, r)
			return
		}
		name := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
		if assetExists(assets, name) {
			files.ServeHTTP(w, r)
			return
		}
		if assetPath(name) {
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

func applyLocalCredentials(settings *config.Settings, credentials localstate.Credentials) {
	settings.UIDemoUsername = credentials.Username
	settings.UIDemoPassword = credentials.Password
	settings.UIDemoPasswordHash = ""
	if os.Getenv("APP_SESSION_SECRET") == "" {
		settings.AppSessionSecret = credentials.SessionSecret
	}
	if os.Getenv("MCP_TOKEN_PEPPER") == "" {
		settings.MCPTokenPepper = credentials.TokenPepper
	}
	if os.Getenv("OAUTH_CLIENT_SECRET_PEPPER") == "" {
		settings.OAuthClientSecretPepper = credentials.OAuthPepper
	}
}

func loadAssets(dir string) (fs.FS, error) {
	var assets fs.FS
	var err error
	if dir != "" {
		assets = os.DirFS(dir)
	} else {
		assets, err = web.Assets()
	}
	if err != nil {
		return nil, err
	}
	if _, err := fs.ReadFile(assets, "index.html"); err != nil {
		return nil, errors.New("web UI index.html missing; run make cli-build")
	}
	return assets, nil
}

func startManagedDatabase(ctx context.Context, postgresBin, directory string, settings *config.Settings) (*localdb.Database, error) {
	bin, err := localdb.Binaries(postgresBin)
	if err != nil {
		return nil, err
	}
	credentials, err := localstate.Ensure(directory)
	if err != nil {
		return nil, err
	}
	applyLocalCredentials(settings, credentials)
	database, err := localdb.Start(ctx, bin, directory)
	if err != nil {
		return nil, err
	}
	return database, nil
}

func watchDatabase(ctx context.Context, database *localdb.Database, cancel context.CancelFunc) {
	if database == nil {
		return
	}
	go func() {
		select {
		case <-database.Done():
			cancel()
		case <-ctx.Done():
		}
	}()
}

func databaseExited(database *localdb.Database, parent context.Context) bool {
	if database == nil || parent.Err() != nil {
		return false
	}
	select {
	case <-database.Done():
		return true
	default:
		return false
	}
}

func backendRequest(r *http.Request) bool {
	if backendPath(r.URL.Path) {
		return true
	}
	return r.Method != http.MethodGet && r.Method != http.MethodHead
}

func assetExists(assets fs.FS, name string) bool {
	if name == "." || name == "" {
		return false
	}
	info, err := fs.Stat(assets, name)
	if err != nil {
		return false
	}
	return !info.IsDir()
}

func assetPath(name string) bool {
	return path.Ext(name) != "" || name == "assets" || strings.HasPrefix(name, "assets/")
}
