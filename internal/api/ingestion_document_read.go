package api

import (
	"engram/internal/ingestion"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"net/http"
)

func readDocumentHandler(service IngestionService) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		actorID, _, ok := requireProjectActor(writer, request)
		if !ok {
			return
		}
		documentID, err := uuid.Parse(chi.URLParam(request, "document_id"))
		if err != nil {
			writeJSON(writer, http.StatusBadRequest, map[string]string{"detail": "Invalid document ID"})
			return
		}
		detail, err := service.ReadDocument(request.Context(), ingestion.ReadDocumentRequest{ActorUserID: actorID, DocumentID: documentID})
		if err != nil {
			writeIngestionRouteError(writer, err)
			return
		}
		writeJSON(writer, http.StatusOK, detail)
	}
}
