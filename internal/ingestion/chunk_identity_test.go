package ingestion

import (
	"context"
	"testing"

	"engram/internal/models"
	"engram/internal/repository"
	"github.com/google/uuid"
)

func TestDocumentChunksAreScopedToDocumentIdentity(t *testing.T) {
	service := NewService(nil, 256, 1024, 20000)
	service.deps.ensureProjectExists = func(_ context.Context, _ repository.Queryer, input repository.ProjectEnsureInput) (*models.ProjectRecord, error) {
		return &models.ProjectRecord{ProjectID: input.ProjectID}, nil
	}
	original := chunkBuildRequest{actorUserID: uuid.New(), projectID: "first", title: "Guide", normalizedText: "Identical reference text shared between documents.", chunkSizeChars: 24, chunkOverlapChars: 4}
	_, documentID, first, err := service.buildChunksForDocument(context.Background(), original)
	if err != nil {
		t.Fatal(err)
	}
	if len(first) < 2 {
		t.Fatal("expected multiple chunks")
	}
	_, repeatedID, repeated, err := service.buildChunksForDocument(context.Background(), original)
	if err != nil {
		t.Fatal(err)
	}
	if documentID != repeatedID {
		t.Fatal("re-ingestion changed document identity")
	}
	requireEqualStringSlice(t, collectChunkIDs(first), collectChunkIDs(repeated))
	variants := map[string]chunkBuildRequest{}
	other := original
	other.projectID = "second"
	variants["project"] = other
	other = original
	other.actorUserID = uuid.New()
	variants["owner"] = other
	other = original
	other.title = "Another guide"
	variants["title"] = other
	for name, request := range variants {
		t.Run(name, func(t *testing.T) {
			_, id, chunks, err := service.buildChunksForDocument(context.Background(), request)
			if err != nil {
				t.Fatal(err)
			}
			if id == documentID {
				t.Fatal("distinct document reused identity")
			}
			requireEqualStringSlice(t, collectChunkTexts(first), collectChunkTexts(chunks))
			requireDistinctChunkIDs(t, first, chunks)
		})
	}
}

func requireDistinctChunkIDs(t *testing.T, first, chunks []ChunkDraft) {
	t.Helper()
	existing := map[uuid.UUID]bool{}
	for _, chunk := range first {
		existing[chunk.ChunkID] = true
	}
	for _, chunk := range chunks {
		if existing[chunk.ChunkID] {
			t.Fatalf("chunk %s collided across documents", chunk.ChunkID)
		}
	}
}
