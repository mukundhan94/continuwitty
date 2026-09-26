package ingestion

import (
	"context"
	"engram/internal/models"
	"github.com/google/uuid"
)

// ReadDocumentRequest identifies the actor and requested document.
type ReadDocumentRequest struct {
	ActorUserID uuid.UUID
	DocumentID  uuid.UUID
}

func (service *Service) ReadDocument(ctx context.Context, request ReadDocumentRequest) (*models.DocumentDetail, error) {
	detail, err := service.deps.readDocument(ctx, service.db, request.ActorUserID, request.DocumentID)
	if err != nil {
		return nil, err
	}
	if detail == nil {
		return nil, newServiceError("Document not found", 404)
	}
	return detail, nil
}
