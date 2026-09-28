package repository

import (
	"context"
	"errors"

	"engram/internal/models"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var ErrLastActiveAdmin = errors.New("at least one active administrator must remain")

// UserMutationDB supplies a transaction for administrator preservation.
type UserMutationDB interface {
	Begin(context.Context) (pgx.Tx, error)
}

// UpdateUserProtected serializes account changes before checking the last admin.
func UpdateUserProtected(ctx context.Context, db UserMutationDB, id uuid.UUID, input UserUpdateInput) (*models.UserRecord, error) {
	tx, err := db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	// Shared across all account status/role changes; each check sees prior commits.
	if _, err = tx.Exec(ctx, `SELECT pg_advisory_xact_lock(7097241601)`); err != nil {
		return nil, err
	}
	current, err := GetUserAuthRecordByID(ctx, tx, id)
	if err != nil || current == nil {
		return nil, err
	}
	if err = ensureActiveAdministratorRemains(ctx, tx, *current, input); err != nil {
		return nil, err
	}
	updated, err := UpdateUser(ctx, tx, id, input)
	if err != nil {
		return nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	return updated, nil
}
func ensureActiveAdministratorRemains(ctx context.Context, db Queryer, current models.UserAuthRecord, input UserUpdateInput) error {
	if !removesActiveAdministrator(current, input) {
		return nil
	}
	var another bool
	err := db.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE role='admin' AND is_active AND user_id<>$1)`, current.UserID).Scan(&another)
	if err != nil {
		return err
	}
	if !another {
		return ErrLastActiveAdmin
	}
	return nil
}
func removesActiveAdministrator(current models.UserAuthRecord, input UserUpdateInput) bool {
	if current.Role != models.UserRoleAdmin || !current.IsActive {
		return false
	}
	if input.IsActive != nil && !*input.IsActive {
		return true
	}
	return input.Role != nil && *input.Role != models.UserRoleAdmin
}

// SearchUsers searches the full directory before pagination. Query text is literal.
func SearchUsers(ctx context.Context, db Queryer, input models.UserDirectoryQuery) ([]models.UserRecord, error) {
	rows, err := db.Query(ctx, `SELECT user_id,username,role,is_active,default_project_id,created_at
 FROM users WHERE ($1='' OR strpos(lower(username),lower($1))>0)
 AND ($2='all' OR is_active=($2='active'))
 ORDER BY created_at ASC,user_id ASC LIMIT $3 OFFSET $4`, input.Query, input.Status, input.Limit, input.Offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	users := []models.UserRecord{}
	for rows.Next() {
		record, err := scanUserRecord(rows)
		if err != nil {
			return nil, err
		}
		users = append(users, *record)
	}
	return users, rows.Err()
}
