package repository

import (
	"context"
	"errors"
	"sync"
	"testing"

	"engram/internal/models"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestUserDatabasePreservesLastAdministrator(t *testing.T) {
	pool := invitationDatabase(t)
	mustInvitationSQL(t, pool, `UPDATE users SET is_active=false WHERE role='admin'`, nil)
	first := uuid.New()
	mustInvitationSQL(t, pool, `INSERT INTO users(user_id,username,password_hash,role) VALUES($1,$2,'test-only','admin')`, []any{first, "admin-" + first.String()})
	inactive := false
	viewer := models.UserRoleViewer
	for _, input := range []UserUpdateInput{{IsActive: &inactive}, {Role: &viewer}} {
		if _, err := UpdateUserProtected(context.Background(), pool, first, input); !errors.Is(err, ErrLastActiveAdmin) {
			t.Fatalf("expected last-admin conflict: %v", err)
		}
	}
	second := uuid.New()
	mustInvitationSQL(t, pool, `INSERT INTO users(user_id,username,password_hash,role) VALUES($1,$2,'test-only','admin')`, []any{second, "admin-" + second.String()})
	assertConcurrentAdminRemoval(t, pool, first, second)
	var count int
	if err := pool.QueryRow(context.Background(), `SELECT count(*) FROM users WHERE role='admin' AND is_active`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("active administrator count: %d", count)
	}
}
func assertConcurrentAdminRemoval(t *testing.T, pool *pgxpool.Pool, first, second uuid.UUID) {
	t.Helper()
	inactive := false
	outcomes := make(chan error, 2)
	var wg sync.WaitGroup
	for _, id := range []uuid.UUID{first, second} {
		wg.Add(1)
		go func(id uuid.UUID) {
			defer wg.Done()
			_, err := UpdateUserProtected(context.Background(), pool, id, UserUpdateInput{IsActive: &inactive})
			outcomes <- err
		}(id)
	}
	wg.Wait()
	close(outcomes)
	successes := 0
	for err := range outcomes {
		if err == nil {
			successes++
		} else if !errors.Is(err, ErrLastActiveAdmin) {
			t.Fatal(err)
		}
	}
	if successes != 1 {
		t.Fatalf("expected exactly one update, got %d", successes)
	}
}
func TestUserDatabaseSearchBeforePagination(t *testing.T) {
	pool := invitationDatabase(t)
	prefix := "directory-" + uuid.NewString()
	for i := range 55 {
		mustInvitationSQL(t, pool, `INSERT INTO users(user_id,username,password_hash,role,is_active) VALUES($1,$2,'test-only','viewer',$3)`, []any{uuid.New(), prefix + "-" + uuid.NewString(), i%2 == 0})
	}
	for _, tc := range []struct {
		query  string
		status string
		offset int
		count  int
	}{
		{prefix, "all", 0, 50}, {prefix, "all", 50, 5}, {prefix, "inactive", 0, 27}, {prefix + "%", "all", 0, 0},
	} {
		page, err := SearchUsers(context.Background(), pool, models.UserDirectoryQuery{Query: tc.query, Status: tc.status, Limit: 50, Offset: tc.offset})
		if err != nil {
			t.Fatal(err)
		}
		if len(page) != tc.count {
			t.Fatalf("query %+v: got %d users", tc, len(page))
		}
	}

}
func TestAdministratorRemovalPolicy(t *testing.T) {
	inactive := false
	viewer := models.UserRoleViewer
	admin := models.UserRoleAdmin
	for _, tc := range []struct {
		current models.UserAuthRecord
		input   UserUpdateInput
		want    bool
	}{
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{IsActive: &inactive}, true},
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{Role: &viewer}, true},
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{Role: &admin}, false},
		{models.UserAuthRecord{Role: viewer, IsActive: true}, UserUpdateInput{IsActive: &inactive}, false},
		{models.UserAuthRecord{Role: admin, IsActive: false}, UserUpdateInput{Role: &viewer}, false},
	} {
		if removesActiveAdministrator(tc.current, tc.input) != tc.want {
			t.Fatalf("unexpected policy result: %+v", tc)
		}
	}
}
