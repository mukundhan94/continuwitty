package api

import (
	"context"
	"engram/internal/ingestion"
	"engram/internal/models"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestReadDocumentRequiresActorAndValidID(t *testing.T) {
	for _, tc := range []struct {
		name, id      string
		authenticated bool
		status        int
	}{
		{"unauthenticated", uuid.NewString(), false, 401},
		{"invalid identifier", "invalid", true, 400},
		{"missing or hidden", uuid.NewString(), true, 404},
	} {
		t.Run(tc.name, func(t *testing.T) {
			router := chi.NewRouter()
			MountIngestionRoutes(router, fakeIngestionService{}, IngestionRouteOptions{})
			request := httptest.NewRequest("GET", "/api/v1/ingestion/documents/"+tc.id, nil)
			if tc.authenticated {
				request = WithAdminActor(request, AdminActor{UserID: uuid.New(), Role: "viewer"})
			}
			response := httptest.NewRecorder()
			router.ServeHTTP(response, request)
			if response.Code != tc.status {
				t.Fatalf("status %d: %s", response.Code, response.Body.String())
			}
		})
	}
}
func TestReadDocumentPassesActorAndReturnsFullStoredText(t *testing.T) {
	actorID, documentID := uuid.New(), uuid.New()
	service := fakeIngestionService{readDocumentFn: func(_ context.Context, request ingestion.ReadDocumentRequest) (*models.DocumentDetail, error) {
		if request.ActorUserID != actorID || request.DocumentID != documentID {
			t.Fatal("incorrect actor or document")
		}
		return &models.DocumentDetail{Document: models.DocumentRecord{DocumentID: documentID}, ContentText: "Complete stored text"}, nil
	}}
	router := chi.NewRouter()
	MountIngestionRoutes(router, service, IngestionRouteOptions{})
	request := WithAdminActor(httptest.NewRequest("GET", "/api/v1/ingestion/documents/"+documentID.String(), nil), AdminActor{UserID: actorID, Role: "viewer"})
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), "Complete stored text") {
		t.Fatalf("%d: %s", response.Code, response.Body.String())
	}
}
