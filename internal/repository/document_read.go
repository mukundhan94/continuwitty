package repository

import (
	"context"
	"errors"
	"fmt"

	"engram/internal/models"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// ReadDocument returns stored text using the same membership policy as listing.
// Missing and inaccessible documents are intentionally indistinguishable.
func ReadDocument(ctx context.Context, db Queryer, actorID, documentID uuid.UUID) (*models.DocumentDetail, error) {
	access := buildMembershipReadClause(membershipReadClauseInput{ownerColumn: "d.owner_user_id", visibilityColumn: "d.visibility_scope", projectColumn: "d.project_id", actorPlaceholder: "$1", includeOwnerless: false})
	row := db.QueryRow(ctx, fmt.Sprintf(`SELECT document_id, owner_user_id, project_id,
 title, source_type, source_name, mime_type, visibility_scope, content_hash,
 chunk_count, created_at, updated_at, content_text
 FROM documents d WHERE d.document_id = $2 AND (%s)`, access), actorID, documentID)
	detail := models.DocumentDetail{}
	record, err := scanDocumentRecord(row, &detail.ContentText)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	detail.Document = record
	return &detail, nil
}
