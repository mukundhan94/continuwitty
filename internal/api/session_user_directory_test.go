package api

import (
	"context"
	"engram/internal/models"
	"engram/internal/repository"
	"github.com/google/uuid"
	"net/http/httptest"
	"testing"
)

func TestUserDirectoryFilters(t *testing.T) {
	for _, query := range []string{"?q=alex&status=inactive", "?q=alex&status=active", ""} {
		response := httptest.NewRecorder()
		input, ok := decodeUserDirectoryQuery(response, httptest.NewRequest("GET", "/"+query, nil), 50, 100)
		if !ok {
			t.Fatal("valid query rejected")
		}
		if input.Limit != 50 || input.Offset != 100 {
			t.Fatal("invalid parsed directory query")
		}
	}
	response := httptest.NewRecorder()
	_, ok := decodeUserDirectoryQuery(response, httptest.NewRequest("GET", "/?status=unknown", nil), 50, 0)
	if ok || response.Code != 400 {
		t.Fatal("invalid status accepted")
	}
}
func TestUserDirectoryUsesFullSearch(t *testing.T) {
	expected := models.UserDirectoryQuery{Query: "person", Status: "active", Limit: 50, Offset: 50}
	deps := sessionAuthDependencies{searchUsers: func(_ context.Context, input models.UserDirectoryQuery) ([]models.UserRecord, error) {
		if input != expected {
			t.Fatal("filters lost")
		}
		return []models.UserRecord{}, nil
	}}
	if _, err := deps.queryUserDirectory(context.Background(), expected); err != nil {
		t.Fatal(err)
	}
}
func TestLastAdministratorUpdateReturnsConflict(t *testing.T) {
	deps := sessionAuthDependencies{updateUser: func(context.Context, uuid.UUID, SessionUserUpdateInput) (*models.UserRecord, error) {
		return nil, repository.ErrLastActiveAdmin
	}}
	result := httptest.NewRecorder()
	deps.executeUpdateUserOperation(result, httptest.NewRequest("PATCH", "/", nil), &models.UserAuthRecord{}, updateUserOperationRequest{})
	if result.Code != 409 {
		t.Fatalf("expected 409, got %d", result.Code)
	}
}
