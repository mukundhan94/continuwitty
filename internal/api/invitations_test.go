package api

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"engram/internal/invitations"
	"engram/internal/models"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

func TestInvitationAdministrationRequiresActiveAdmin(t *testing.T) {
	for _, role := range []models.UserRole{models.UserRoleAnalyst, models.UserRoleViewer, ""} {
		actor := models.UserAuthRecord{UserID: uuid.New(), Role: role, IsActive: true}
		router := chi.NewRouter()
		MountInvitationRoutes(router, invitations.NewService(nil), SessionAuthDependencies{LookupUserByID: func(context.Context, uuid.UUID) (*models.UserAuthRecord, error) { return &actor, nil }})
		for _, endpoint := range []struct{ method, path string }{{"GET", "/api/v1/invitations"}, {"POST", "/api/v1/invitations"}, {"POST", "/api/v1/invitations/" + uuid.NewString() + "/revoke"}} {
			req := httptest.NewRequest(endpoint.method, endpoint.path, nil)
			expected := 401
			if role != "" {
				req = WithAdminActor(req, AdminActor{UserID: actor.UserID})
				expected = 403
			}
			result := httptest.NewRecorder()
			router.ServeHTTP(result, req)
			if result.Code != expected {
				t.Fatalf("%s %s role %s: %d", endpoint.method, endpoint.path, role, result.Code)
			}
			if result.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("invitation responses must not be cached")
			}
		}
	}
}
func TestPublicInvitationRoutesRejectMissingSecret(t *testing.T) {
	router := chi.NewRouter()
	MountInvitationRoutes(router, invitations.NewService(nil), SessionAuthDependencies{})
	for _, path := range []string{"inspect", "accept"} {
		response := httptest.NewRecorder()
		router.ServeHTTP(response, httptest.NewRequest("POST", "/api/v1/invitations/"+path, nil))
		if response.Code != 400 && response.Code != 404 {
			t.Fatalf("unexpected status %d", response.Code)
		}
	}
}

func TestPublicInvitationPayloadIsBounded(t *testing.T) {
	router := chi.NewRouter()
	MountInvitationRoutes(router, invitations.NewService(nil), SessionAuthDependencies{})
	body := `{"token":"` + strings.Repeat("a", 9000) + `"}`
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest("POST", "/api/v1/invitations/inspect", strings.NewReader(body)))
	if response.Code != 400 {
		t.Fatalf("oversized body status: %d", response.Code)
	}
}
