package localdb

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
)

type Database struct {
	URL     string
	cmd     *exec.Cmd
	done    chan struct{}
	waitErr error
	socket  string
	log     *os.File
	once    sync.Once
	stopErr error
}

func initialize(ctx context.Context, bin, dir string) error {
	raw, err := os.ReadFile(filepath.Join(dir, "PG_VERSION"))
	if err == nil {
		if strings.TrimSpace(string(raw)) != "17" {
			return errors.New("existing cluster is not Postgres 17; migrate it before starting")
		}
		return nil
	}
	if !errors.Is(err, os.ErrNotExist) {
		return err
	}
	if _, err := os.Stat(dir); err == nil {
		return errors.New("incomplete Postgres directory found; preserve it and inspect before retrying")
	}
	staging, err := os.MkdirTemp(filepath.Dir(dir), "postgres-init-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(staging)
	command := exec.CommandContext(ctx, filepath.Join(bin, "initdb"), "-D", staging, "-U", "continuwitty", "--auth-local=trust", "--auth-host=reject", "--encoding=UTF8", "--locale=C")
	if output, err := command.CombinedOutput(); err != nil {
		return fmt.Errorf("initdb: %w: %s", err, output)
	}
	return os.Rename(staging, dir)
}

// Start requires the caller to hold the local state lock until Close returns.
func Start(ctx context.Context, bin, stateDir string) (*Database, error) {
	dir := filepath.Join(stateDir, "postgres")
	if err := initialize(ctx, bin, dir); err != nil {
		return nil, err
	}
	socket, err := os.MkdirTemp("/tmp", "cw-pg-")
	if err != nil {
		return nil, err
	}
	log, err := os.OpenFile(filepath.Join(stateDir, "postgres.log"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
	if err != nil {
		os.RemoveAll(socket)
		return nil, err
	}
	command := exec.Command(filepath.Join(bin, "postgres"), "-D", dir, "-k", socket, "-h", "", "-p", "5432")
	command.Stdout = log
	command.Stderr = log
	database := &Database{cmd: command, done: make(chan struct{}), socket: socket, log: log}
	if err := command.Start(); err != nil {
		log.Close()
		os.RemoveAll(socket)
		return nil, err
	}
	go func() { database.waitErr = command.Wait(); close(database.done) }()
	database.URL = connectionURL(socket, "continuwitty")
	if err := database.ready(ctx); err != nil {
		_ = database.Close()
		return nil, err
	}
	return database, nil
}

func connectionURL(socket, db string) string {
	u := url.URL{Scheme: "postgresql", User: url.User("continuwitty"), Path: "/" + db}
	query := url.Values{"host": {socket}, "port": {"5432"}, "sslmode": {"disable"}}
	u.RawQuery = query.Encode()
	return u.String()
}

func (db *Database) ready(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	tick := time.NewTicker(100 * time.Millisecond)
	defer tick.Stop()
	for {
		select {
		case <-ctx.Done():
			return fmt.Errorf("Postgres did not become ready: %w (see postgres.log)", ctx.Err())
		case <-db.done:
			return fmt.Errorf("Postgres exited: %v (see postgres.log; an orphaned instance may still own the cluster)", db.waitErr)
		case <-tick.C:
			conn, err := pgx.Connect(ctx, connectionURL(db.socket, "postgres"))
			if err != nil {
				continue
			}
			err = ensureDatabase(ctx, conn)
			_ = conn.Close(context.Background())
			return err
		}
	}
}

func ensureDatabase(ctx context.Context, conn *pgx.Conn) error {
	var exists bool
	if err := conn.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname='continuwitty')").Scan(&exists); err != nil {
		return err
	}
	if !exists {
		_, err := conn.Exec(ctx, "CREATE DATABASE continuwitty")
		return err
	}
	return nil
}

func (db *Database) Done() <-chan struct{} { return db.done }

func (db *Database) Close() error {
	db.once.Do(func() {
		defer db.log.Close()
		defer os.RemoveAll(db.socket)
		select {
		case <-db.done:
			return
		default:
		}
		if err := db.cmd.Process.Signal(os.Interrupt); err != nil && !errors.Is(err, os.ErrProcessDone) {
			db.stopErr = err
		}
		select {
		case <-db.done:
		case <-time.After(10 * time.Second):
			_ = db.cmd.Process.Kill()
			<-db.done
			db.stopErr = errors.New("Postgres needed forced shutdown; recovery will run on next start")
		}
	})
	return db.stopErr
}

var _ io.Closer = (*Database)(nil)
