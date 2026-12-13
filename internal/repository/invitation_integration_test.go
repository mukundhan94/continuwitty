//go:build integration

package repository

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type invitationFixture struct {
	pool  *pgxpool.Pool
	store *InvitationStore
	input InvitationCreateInput
}

func invitationDatabase(t *testing.T) *pgxpool.Pool {
	t.Helper()
	url := os.Getenv("CONTINUWITTY_INVITATION_TEST_DATABASE_URL")
	if url == "" {
		t.Fatal("CONTINUWITTY_INVITATION_TEST_DATABASE_URL must point to a disposable Postgres database; run make test-integration")
	}
	pool, err := pgxpool.New(context.Background(), url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	initializeInvitationSchema(t, pool)
	return pool
}
func newInvitationFixture(t *testing.T, pool *pgxpool.Pool) invitationFixture {
	t.Helper()
	id := uuid.New()
	project := "invite-" + id.String()
	mustInvitationSQL(t, pool, `INSERT INTO users(user_id,username,password_hash,role) VALUES($1,$2,'test-only','admin')`, []any{id, project})
	mustInvitationSQL(t, pool, `INSERT INTO projects(project_id,name,owner_user_id) VALUES($1,$1,$2)`, []any{project, id})
	input := InvitationCreateInput{InvitationID: uuid.New(), Username: "invited-" + uuid.NewString(), ProjectID: project, ProjectRole: "editor", InviterID: id, SecretHash: uuid.NewString(), ExpiresAt: time.Now().Add(time.Hour)}
	store := NewInvitationStore(pool)
	if _, err := store.Create(context.Background(), input); err != nil {
		t.Fatal(err)
	}
	return invitationFixture{pool, store, input}
}
func mustInvitationSQL(t *testing.T, pool *pgxpool.Pool, sql string, args []any) {
	t.Helper()
	if _, err := pool.Exec(context.Background(), sql, args...); err != nil {
		t.Fatal(err)
	}
}
func TestInvitationDatabaseConcurrentAcceptance(t *testing.T) {
	pool := invitationDatabase(t)
	f := newInvitationFixture(t, pool)
	errorsOut := make(chan error, 2)
	var wg sync.WaitGroup
	for range 2 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := f.store.Accept(context.Background(), f.input.SecretHash, "test-hash")
			errorsOut <- err
		}()
	}
	wg.Wait()
	close(errorsOut)
	successes := 0
	for err := range errorsOut {
		if err == nil {
			successes++
		} else if !errors.Is(err, ErrInvitationUnavailable) {
			t.Fatal(err)
		}
	}
	if successes != 1 {
		t.Fatalf("expected one acceptance, got %d", successes)
	}
	assertInvitationAccount(t, f)
}
func assertInvitationAccount(t *testing.T, f invitationFixture) {
	t.Helper()
	var role, project, member string
	var count int
	err := f.pool.QueryRow(context.Background(), `SELECT u.role,u.default_project_id,pm.role FROM users u JOIN project_members pm ON pm.user_id=u.user_id WHERE u.username=$1`, f.input.Username).Scan(&role, &project, &member)
	if err != nil {
		t.Fatal(err)
	}
	if [3]string{role, project, member} != [3]string{"viewer", f.input.ProjectID, "editor"} {
		t.Fatal("unexpected account or membership privileges")
	}
	err = f.pool.QueryRow(context.Background(), `SELECT count(*) FROM project_audit_events WHERE project_id=$1 AND event_type IN ('project.member.add','invitation.accepted')`, f.input.ProjectID).Scan(&count)
	if err != nil || count != 2 {
		t.Fatal("missing transactional audit events")
	}
}
func TestInvitationDatabaseUnavailableStates(t *testing.T) {
	pool := invitationDatabase(t)
	for _, state := range []string{"expired", "revoked", "archived project", "inactive inviter", "demoted inviter"} {
		t.Run(state, func(t *testing.T) {
			f := newInvitationFixture(t, pool)
			invalidateInvitation(t, f, state)
			if _, err := f.store.Inspect(context.Background(), f.input.SecretHash); !errors.Is(err, ErrInvitationUnavailable) {
				t.Fatalf("inspect: %v", err)
			}
			if _, err := f.store.Accept(context.Background(), f.input.SecretHash, "test-hash"); !errors.Is(err, ErrInvitationUnavailable) {
				t.Fatalf("accept: %v", err)
			}
			user, err := GetUserAuthRecord(context.Background(), pool, f.input.Username)
			if err != nil || user != nil {
				t.Fatal("unavailable invite created account")
			}
		})
	}
}
func invalidateInvitation(t *testing.T, f invitationFixture, state string) {
	t.Helper()
	switch state {
	case "expired":
		mustInvitationSQL(t, f.pool, `UPDATE invitations SET created_at=now()-interval '2 days',expires_at=now()-interval '1 day' WHERE invitation_id=$1`, []any{f.input.InvitationID})
	case "revoked":
		if _, err := f.store.Revoke(context.Background(), f.input.InvitationID, f.input.InviterID); err != nil {
			t.Fatal(err)
		}
	case "archived project":
		mustInvitationSQL(t, f.pool, `UPDATE projects SET is_archived=true WHERE project_id=$1`, []any{f.input.ProjectID})
	case "inactive inviter":
		mustInvitationSQL(t, f.pool, `UPDATE users SET is_active=false WHERE user_id=$1`, []any{f.input.InviterID})
	case "demoted inviter":
		mustInvitationSQL(t, f.pool, `UPDATE users SET role='viewer' WHERE user_id=$1`, []any{f.input.InviterID})
	}
}
func TestInvitationDatabaseConflictRollsBack(t *testing.T) {
	pool := invitationDatabase(t)
	f := newInvitationFixture(t, pool)
	mustInvitationSQL(t, pool, `INSERT INTO users(user_id,username,password_hash,role) VALUES($1,$2,'original','viewer')`, []any{uuid.New(), f.input.Username})
	if _, err := f.store.Accept(context.Background(), f.input.SecretHash, "replacement"); !errors.Is(err, ErrUsernameExists) {
		t.Fatalf("expected conflict: %v", err)
	}
	item, err := f.store.Inspect(context.Background(), f.input.SecretHash)
	if err != nil || item.AcceptedAt != nil {
		t.Fatal("failed transaction consumed invitation")
	}
	user, err := GetUserAuthRecord(context.Background(), pool, f.input.Username)
	if err != nil || user.PasswordHash != "original" {
		t.Fatal("existing account modified")
	}
}

func initializeInvitationSchema(t *testing.T, pool *pgxpool.Pool) {
	t.Helper()
	schema, err := os.ReadFile(filepath.Join("..", "..", "db", "init", "001_schema.sql"))
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if _, err = pool.Exec(context.Background(), string(schema)); err != nil {
			t.Fatal(err)
		}
	}
}
