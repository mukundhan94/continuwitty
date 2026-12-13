package mcp

import (
	"context"
	"testing"

	"engram/internal/mcptokens"
	"engram/internal/models"
	"engram/internal/repository"
	"github.com/google/uuid"
)

func TestBearerTokenRejectsExpiryRevocationAndInactiveOwner(t *testing.T) {
	for _, state := range []string{"expired", "revoked", "inactive owner"} {
		t.Run(state, func(t *testing.T) {
			fixture := newBearerResolverFixture(t)
			record := fixture.tokenRecord()
			user := fixture.userRecord()
			switch state {
			case "expired":
				record.ExpiresAt = fixture.now
			case "revoked":
				record.RevokedAt = &fixture.now
			case "inactive owner":
				user.IsActive = false
			}
			fixture.resolver.deps.tokenIsActive = mcptokens.TokenIsActive
			fixture.resolver.deps.getTokenByID = func(context.Context, repository.Queryer, uuid.UUID) (*models.MCPTokenRecord, error) {
				return &record, nil
			}
			fixture.resolver.deps.getUserByID = func(context.Context, repository.Queryer, uuid.UUID) (*models.UserAuthRecord, error) {
				return &user, nil
			}
			_, err := fixture.resolve()
			requireAuthError(t, err, 401)
			if fixture.touchCalled {
				t.Fatal("rejected credentials must not update last-used time")
			}
		})
	}
}
