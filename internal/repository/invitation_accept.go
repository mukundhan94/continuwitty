package repository

import (
	"context"

	"engram/internal/models"

	"github.com/jackc/pgx/v5"
)

// Accept locks and consumes the invitation in the same transaction as membership.
func (store *InvitationStore) Accept(ctx context.Context, hash, passwordHash string) (*models.UserRecord, error) {
	return invitationTransaction(ctx, store.db, func(tx pgx.Tx) (*models.UserRecord, error) {
		item, err := scanInvitation(tx.QueryRow(ctx, `SELECT `+invitationColumns+` FROM invitations WHERE secret_hash=$1 AND revoked_at IS NULL AND accepted_at IS NULL AND expires_at>clock_timestamp() FOR UPDATE`, hash))
		if err != nil {
			return nil, err
		}
		if err = lockInvitationAccess(ctx, tx, item.InviterID, item.ProjectID); err != nil {
			return nil, err
		}
		user, err := CreateUser(ctx, tx, CreateUserInput{Username: item.Username, PasswordHash: passwordHash, Role: models.UserRoleViewer, IsActive: true})
		if err != nil {
			return nil, err
		}
		if err = completeInvitation(ctx, tx, *item, *user); err != nil {
			return nil, err
		}
		user.DefaultProjectID = &item.ProjectID
		return user, nil
	})
}
func completeInvitation(ctx context.Context, tx pgx.Tx, item models.Invitation, user models.UserRecord) error {
	_, err := tx.Exec(ctx, `INSERT INTO project_members(project_id,user_id,role,added_by_user_id) VALUES($1,$2,$3,$4)`, item.ProjectID, user.UserID, item.ProjectRole, item.InviterID)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `UPDATE users SET default_project_id=$1 WHERE user_id=$2`, item.ProjectID, user.UserID)
	if err != nil {
		return err
	}
	result, err := tx.Exec(ctx, `UPDATE invitations SET accepted_at=clock_timestamp(),accepted_user_id=$1 WHERE invitation_id=$2 AND expires_at>clock_timestamp()`, user.UserID, item.InvitationID)
	if err != nil {
		return err
	}
	if result.RowsAffected() != 1 {
		return ErrInvitationUnavailable
	}
	_, err = CreateProjectAuditEvent(ctx, tx, ProjectAuditEventCreateInput{ProjectID: item.ProjectID, ActorUserID: &item.InviterID, EventType: "project.member.add", TargetType: "user", TargetUserID: &user.UserID, Metadata: map[string]any{"role": item.ProjectRole, "invitation_id": item.InvitationID}})
	if err != nil {
		return err
	}
	return auditInvitation(ctx, tx, item, "invitation.accepted")
}
