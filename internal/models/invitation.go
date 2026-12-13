package models

import (
	"time"

	"github.com/google/uuid"
)

// Invitation is public metadata; the secret hash is never serialized.
type Invitation struct {
	InvitationID uuid.UUID  `json:"invitation_id"`
	Username     string     `json:"username"`
	ProjectID    string     `json:"project_id"`
	ProjectRole  string     `json:"project_role"`
	InviterID    uuid.UUID  `json:"inviter_id"`
	ExpiresAt    time.Time  `json:"expires_at"`
	CreatedAt    time.Time  `json:"created_at"`
	RevokedAt    *time.Time `json:"revoked_at"`
	AcceptedAt   *time.Time `json:"accepted_at"`
}
