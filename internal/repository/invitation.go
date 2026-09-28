package repository

import (
	"context"
	"errors"
	"time"

	"engram/internal/models"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var ErrInvitationUnavailable = errors.New("invitation is unavailable, expired, or already used")

// InvitationDB supports atomic invitation consumption with account creation.
type InvitationDB interface {
	Queryer
	Begin(context.Context) (pgx.Tx, error)
}
type InvitationStore struct{ db InvitationDB }

func NewInvitationStore(db InvitationDB) *InvitationStore { return &InvitationStore{db: db} }

type InvitationCreateInput struct {
	InvitationID                                 uuid.UUID
	Username, ProjectID, ProjectRole, SecretHash string
	InviterID                                    uuid.UUID
	ExpiresAt                                    time.Time
}

const invitationColumns = `invitation_id, username, project_id, project_role, inviter_id, expires_at, created_at, revoked_at, accepted_at`

func scanInvitation(row pgx.Row) (*models.Invitation, error) {
	var item models.Invitation
	err := row.Scan(&item.InvitationID, &item.Username, &item.ProjectID, &item.ProjectRole, &item.InviterID, &item.ExpiresAt, &item.CreatedAt, &item.RevokedAt, &item.AcceptedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInvitationUnavailable
	}
	if err != nil {
		return nil, err
	}
	return &item, nil
}
func (store *InvitationStore) Create(ctx context.Context, input InvitationCreateInput) (*models.Invitation, error) {
	return invitationTransaction(ctx, store.db, func(tx pgx.Tx) (*models.Invitation, error) {
		if err := lockInvitationAccess(ctx, tx, input.InviterID, input.ProjectID); err != nil {
			return nil, err
		}
		existing, err := GetUserAuthRecord(ctx, tx, input.Username)
		if err != nil {
			return nil, err
		}
		if existing != nil {
			return nil, ErrUsernameExists
		}
		item, err := scanInvitation(tx.QueryRow(ctx, `INSERT INTO invitations (invitation_id,username,project_id,project_role,inviter_id,secret_hash,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING `+invitationColumns, input.InvitationID, input.Username, input.ProjectID, input.ProjectRole, input.InviterID, input.SecretHash, input.ExpiresAt))
		if err != nil {
			return nil, err
		}
		return item, auditInvitation(ctx, tx, *item, "invitation.created")
	})
}
func (store *InvitationStore) List(ctx context.Context, offset int) ([]models.Invitation, error) {
	rows, err := store.db.Query(ctx, `SELECT `+invitationColumns+` FROM invitations ORDER BY created_at DESC, invitation_id LIMIT 100 OFFSET $1`, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []models.Invitation{}
	for rows.Next() {
		item, err := scanInvitation(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, *item)
	}
	return items, rows.Err()
}
func (store *InvitationStore) Inspect(ctx context.Context, hash string) (*models.Invitation, error) {
	return scanInvitation(store.db.QueryRow(ctx, `SELECT `+invitationColumns+` FROM invitations i WHERE secret_hash=$1 AND revoked_at IS NULL AND accepted_at IS NULL AND expires_at>clock_timestamp() AND EXISTS (SELECT 1 FROM users u WHERE u.user_id=i.inviter_id AND u.is_active AND u.role='admin') AND EXISTS (SELECT 1 FROM projects p WHERE p.project_id=i.project_id AND NOT p.is_archived)`, hash))
}
func (store *InvitationStore) Revoke(ctx context.Context, id, actorID uuid.UUID) (*models.Invitation, error) {
	return invitationTransaction(ctx, store.db, func(tx pgx.Tx) (*models.Invitation, error) {
		item, err := scanInvitation(tx.QueryRow(ctx, `UPDATE invitations SET revoked_at=clock_timestamp() WHERE invitation_id=$1 AND revoked_at IS NULL AND accepted_at IS NULL RETURNING `+invitationColumns, id))
		if err != nil {
			return nil, err
		}
		audited := *item
		audited.InviterID = actorID
		return item, auditInvitation(ctx, tx, audited, "invitation.revoked")
	})
}
func lockInvitationAccess(ctx context.Context, tx pgx.Tx, inviter uuid.UUID, project string) error {
	var active bool
	err := tx.QueryRow(ctx, `SELECT true FROM users WHERE user_id=$1 AND is_active AND role='admin' FOR SHARE`, inviter).Scan(&active)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrInvitationUnavailable
	}
	if err != nil {
		return err
	}
	err = tx.QueryRow(ctx, `SELECT true FROM projects WHERE project_id=$1 AND NOT is_archived FOR SHARE`, project).Scan(&active)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrInvitationUnavailable
	}
	return err
}
func auditInvitation(ctx context.Context, tx pgx.Tx, item models.Invitation, event string) error {
	_, err := CreateProjectAuditEvent(ctx, tx, ProjectAuditEventCreateInput{ProjectID: item.ProjectID, ActorUserID: &item.InviterID, EventType: event, TargetType: "invitation", Metadata: map[string]any{"invitation_id": item.InvitationID, "username": item.Username, "project_role": item.ProjectRole}})
	return err
}
func invitationTransaction[T any](ctx context.Context, db InvitationDB, run func(pgx.Tx) (T, error)) (T, error) {
	var empty T
	tx, err := db.Begin(ctx)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback(ctx)
	result, err := run(tx)
	if err != nil {
		return empty, err
	}
	if err = tx.Commit(ctx); err != nil {
		return empty, err
	}
	return result, nil
}
