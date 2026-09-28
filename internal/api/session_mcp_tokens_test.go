package api

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"engram/internal/models"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

func TestPersonalTokenLifetimeAndAuthentication(t *testing.T) {
	for _, tc := range []struct {
		name   string
		role   models.UserRole
		active bool
		days   int
		status int
	}{
		{"analyst one year", models.UserRoleAnalyst, true, 365, 201},
		{"viewer one year", models.UserRoleViewer, true, 365, 201},
		{"personal over one year", models.UserRoleAnalyst, true, 366, 400},
		{"admin compatibility", models.UserRoleAdmin, true, 3650, 201},
		{"inactive", models.UserRoleAnalyst, false, 365, 401},
	} {
		t.Run(tc.name, func(t *testing.T) {
			actor := models.UserAuthRecord{UserID: uuid.New(), Role: tc.role, IsActive: tc.active}
			deps := personalTokenTestDependencies(actor)
			called := false
			deps.createTokenForOwner = func(_ context.Context, owner uuid.UUID, payload models.MCPTokenCreateRequest, _ string) (*models.MCPTokenCreateResponse, error) {
				called = true
				if owner != actor.UserID || payload.ExpiresInDays != tc.days {
					t.Fatal("token must belong to authenticated user with requested expiry")
				}
				return &models.MCPTokenCreateResponse{TokenID: uuid.New()}, nil
			}
			body, _ := json.Marshal(models.MCPTokenCreateRequest{Name: "My agent", Scope: "write", ExpiresInDays: tc.days})
			req := WithAdminActor(httptest.NewRequest("POST", "/", strings.NewReader(string(body))), AdminActor{UserID: actor.UserID})
			result := httptest.NewRecorder()
			deps.handleCreateMCPToken(result, req)
			if result.Code != tc.status {
				t.Fatalf("status %d: %s", result.Code, result.Body.String())
			}
			if called != (tc.status == 201) {
				t.Fatal("unexpected token issuance")
			}
		})
	}
}

func TestPersonalTokenManagementUsesAuthenticatedOwner(t *testing.T) {
	owner := models.UserAuthRecord{UserID: uuid.New(), Role: models.UserRoleAnalyst, IsActive: true}
	other := models.UserAuthRecord{UserID: uuid.New(), Role: models.UserRoleViewer, IsActive: true}
	tokenID := uuid.New()
	for _, actor := range []models.UserAuthRecord{owner, other} {
		deps := personalTokenOwnershipDependencies(t, actor, models.MCPTokenRecord{OwnerUserID: owner.UserID, TokenID: tokenID})
		router := chi.NewRouter()
		router.Get("/", deps.handleListMCPTokens)
		router.Post("/{token_id}", deps.handleRevokeMCPToken)
		list := httptest.NewRecorder()
		router.ServeHTTP(list, WithAdminActor(httptest.NewRequest("GET", "/", nil), AdminActor{UserID: actor.UserID}))
		var tokens []models.MCPTokenSummary
		if list.Code != 200 || json.Unmarshal(list.Body.Bytes(), &tokens) != nil {
			t.Fatal("list failed")
		}
		if (len(tokens) == 1) != (actor.UserID == owner.UserID) {
			t.Fatal("tokens leaked between owners")
		}
		revoked := httptest.NewRecorder()
		router.ServeHTTP(revoked, WithAdminActor(httptest.NewRequest("POST", "/"+tokenID.String(), nil), AdminActor{UserID: actor.UserID}))
		expected := http.StatusNotFound
		if actor.UserID == owner.UserID {
			expected = http.StatusOK
		}
		if revoked.Code != expected {
			t.Fatalf("revoke status: %d", revoked.Code)
		}
	}
}

func TestPersonalTokenManagementRejectsAnonymousAndInactiveUsers(t *testing.T) {
	actor := models.UserAuthRecord{UserID: uuid.New(), IsActive: false}
	deps := personalTokenTestDependencies(actor)
	for _, handler := range []http.HandlerFunc{deps.handleCreateMCPToken, deps.handleListMCPTokens, deps.handleRevokeMCPToken} {
		for _, authenticated := range []bool{false, true} {
			req := httptest.NewRequest("POST", "/", nil)
			if authenticated {
				req = WithAdminActor(req, AdminActor{UserID: actor.UserID})
			}
			result := httptest.NewRecorder()
			handler(result, req)
			if result.Code != 401 {
				t.Fatalf("expected unauthorized, got %d", result.Code)
			}
		}
	}
}

func personalTokenTestDependencies(actor models.UserAuthRecord) sessionAuthDependencies {
	return sessionAuthDependencies{
		mcpTokenPepper: "test-only-pepper",
		lookupUserByID: func(_ context.Context, id uuid.UUID) (*models.UserAuthRecord, error) {
			if id != actor.UserID {
				return nil, nil
			}
			return &actor, nil
		},
	}
}

func personalTokenOwnershipDependencies(t *testing.T, actor models.UserAuthRecord, token models.MCPTokenRecord) sessionAuthDependencies {
	t.Helper()
	deps := personalTokenTestDependencies(actor)
	deps.listTokenSummaries = func(_ context.Context, ownerID uuid.UUID, _, _ int) ([]models.MCPTokenSummary, error) {
		if ownerID != actor.UserID {
			t.Fatal("list must use current actor")
		}
		if ownerID == token.OwnerUserID {
			return []models.MCPTokenSummary{{TokenID: token.TokenID}}, nil
		}
		return []models.MCPTokenSummary{}, nil
	}
	deps.revokeTokenForOwner = func(_ context.Context, id, ownerID uuid.UUID) (*models.MCPTokenSummary, error) {
		if ownerID != actor.UserID || id != token.TokenID {
			t.Fatal("revoke must use current actor and requested token")
		}
		if ownerID != token.OwnerUserID {
			return nil, nil
		}
		return &models.MCPTokenSummary{TokenID: token.TokenID}, nil
	}
	return deps
}
