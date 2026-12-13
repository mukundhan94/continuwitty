package ingestion

import (
	"context"
	"engram/internal/models"
	"engram/internal/repository"
	"errors"
	"github.com/google/uuid"
	"testing"
)

func TestReadDocumentHidesMissingOrInaccessibleRecords(t *testing.T) {
	service := NewService(nil, 8, 1000, 1000)
	actor, document := uuid.New(), uuid.New()
	service.deps.readDocument = func(_ context.Context, _ repository.Queryer, actorID, documentID uuid.UUID) (*models.DocumentDetail, error) {
		if actorID != actor || documentID != document {
			t.Fatal("actor scope was lost")
		}
		return nil, nil
	}
	_, err := service.ReadDocument(context.Background(), ReadDocumentRequest{ActorUserID: actor, DocumentID: document})
	var serviceError ServiceError
	if !errors.As(err, &serviceError) || serviceError.StatusCode != 404 {
		t.Fatalf("expected hidden/missing response, got %v", err)
	}
}
