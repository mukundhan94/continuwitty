package repository

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
)

func TestUpdateAdminEngramRejectsStaleSnapshotBeforeWriting(t *testing.T) {
	fixture := buildUpdateAdminEngramFixture()
	db := buildUpdateAdminEngramFakeQueryer(fixture)
	stale := fixture.CreatedAt.Add(-time.Second)
	fixture.Input.ExpectedUpdatedAt = &stale
	record, err := UpdateAdminEngram(context.Background(), db, fixture.Input)
	if !errors.Is(err, ErrEngramStale) || record != nil {
		t.Fatalf("expected stale conflict, got %v, %v", record, err)
	}
	requireEqual(t, 1, len(db.queryRowSQL))
}

func TestUpdateAdminEngramConcurrentWriteDoesNotReplaceSources(t *testing.T) {
	fixture := buildUpdateAdminEngramFixture()
	db := buildUpdateAdminEngramFakeQueryer(fixture)
	setupUpdateAdminEngramStubs(t, fixture)
	// Another writer changes updated_at while embeddings are being computed.
	db.queryRowResults[1] = &fakeRow{err: pgx.ErrNoRows}
	record, err := UpdateAdminEngram(context.Background(), db, fixture.Input)
	if !errors.Is(err, ErrEngramStale) || record != nil {
		t.Fatalf("expected stale conflict, got %v, %v", record, err)
	}
	requireEqual(t, 2, len(db.queryRowSQL))
	requireEqual(t, 1, len(db.querySQL)) // Only the original source read; no deletion.
	if !strings.Contains(db.queryRowSQL[1], "AND updated_at = $13") {
		t.Fatal("update must compare the version in SQL")
	}
	version := db.queryRowArgs[1][12].(*time.Time)
	if !version.Equal(fixture.CreatedAt) {
		t.Fatalf("unexpected guarded version: %v", version)
	}
}
