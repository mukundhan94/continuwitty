package localdb

import (
	"context"
	"github.com/jackc/pgx/v5"
	"os"
	"path/filepath"
	"testing"
)

func TestNativePostgresPersistsAndStops(t *testing.T) {
	bin := os.Getenv("CONTINUWITTY_TEST_POSTGRES_BIN")
	if bin == "" {
		t.Skip("set CONTINUWITTY_TEST_POSTGRES_BIN for native integration test")
	}
	bin, err := Binaries(bin)
	if err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	for attempt := 0; attempt < 2; attempt++ {
		db, err := Start(context.Background(), bin, dir)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = db.Close() })
		conn, err := pgx.Connect(context.Background(), db.URL)
		if err != nil {
			db.Close()
			t.Fatal(err)
		}
		var hosts string
		if err = conn.QueryRow(context.Background(), "SHOW listen_addresses").Scan(&hosts); err != nil || hosts != "" {
			t.Fatalf("TCP should be disabled: %q %v", hosts, err)
		}
		if attempt == 0 {
			_, err = conn.Exec(context.Background(), "CREATE EXTENSION vector; CREATE TABLE persisted(value text); INSERT INTO persisted VALUES ('agent context')")
			if err != nil {
				t.Fatal(err)
			}
		}
		var saved string
		if err = conn.QueryRow(context.Background(), "SELECT value FROM persisted").Scan(&saved); err != nil || saved != "agent context" {
			t.Fatalf("persistence: %q %v", saved, err)
		}
		conn.Close(context.Background())
		if err = db.Close(); err != nil {
			t.Fatal(err)
		}
		if err = db.Close(); err != nil {
			t.Fatal(err)
		}
		if _, err = os.Stat(db.socket); !os.IsNotExist(err) {
			t.Fatal("socket not cleaned up")
		}
		if _, err = os.Stat(filepath.Join(dir, "postgres", "postmaster.pid")); !os.IsNotExist(err) {
			t.Fatal("postgres did not stop")
		}
	}
}

func TestRefusesDifferentMajorAndPartialCluster(t *testing.T) {
	for _, version := range []string{"16", ""} {
		dir := filepath.Join(t.TempDir(), "postgres")
		os.Mkdir(dir, 0700)
		if version != "" {
			os.WriteFile(filepath.Join(dir, "PG_VERSION"), []byte(version), 0600)
		}
		if err := initialize(context.Background(), "/missing", dir); err == nil {
			t.Fatal("accepted incompatible directory")
		}
	}
}
