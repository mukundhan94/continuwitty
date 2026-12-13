package repository

import (
	"context"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"strings"
	"testing"
	"time"
)

func TestReadDocumentUsesMembershipFilterAndStoredContent(t *testing.T) {
	actorID, documentID := uuid.New(), uuid.New()
	values := documentRecordRowValues(documentRecordRowFixture{DocumentID: documentID, OwnerUserID: actorID, ProjectID: "project", Title: "Guide", SourceType: "text", VisibilityScope: "private", CreatedAt: time.Now(), UpdatedAt: time.Now()})
	db := &fakeQueryer{queryRowResult: &fakeRow{values: append(values, "The complete indexed text")}}
	detail, err := ReadDocument(context.Background(), db, actorID, documentID)
	requireNoError(t, err)
	requireEqual(t, "The complete indexed text", detail.ContentText)
	requireEqual(t, documentID, detail.Document.DocumentID)
	requireEqual(t, actorID, db.queryRowArgs[0][0].(uuid.UUID))
	requireEqual(t, documentID, db.queryRowArgs[0][1].(uuid.UUID))
	for _, clause := range []string{"project_members", "pm.project_id = d.project_id", "revoked_at IS NULL", "owner_user_id", "document_id = $2"} {
		if !strings.Contains(db.queryRowSQL[0], clause) {
			t.Fatalf("missing access condition %s", clause)
		}
	}
}
func TestReadDocumentReturnsNoDetailsForHiddenOrMissingDocument(t *testing.T) {
	db := &fakeQueryer{queryRowResult: &fakeRow{err: pgx.ErrNoRows}}
	detail, err := ReadDocument(context.Background(), db, uuid.New(), uuid.New())
	requireNoError(t, err)
	if detail != nil {
		t.Fatal("unexpected document details")
	}
}

func TestListDocumentsCorrelatesMembershipWithTheDocumentProject(t *testing.T) {
	db := &fakeQueryer{queryRowsResult: &fakeRows{values: [][]any{}}}
	_, err := ListDocuments(context.Background(), db, DocumentListInput{ActorUserID: uuid.New(), Limit: 48})
	requireNoError(t, err)
	if !strings.Contains(db.querySQL[0], "pm.project_id = d.project_id") {
		t.Fatal("membership must match the document project, not any project")
	}
}
