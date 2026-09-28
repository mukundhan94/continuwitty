package api

import (
	"context"
	"engram/internal/models"
	"errors"
	"net/http"
	"strings"
)

func decodeUserDirectoryQuery(w http.ResponseWriter, r *http.Request, limit, offset int) (models.UserDirectoryQuery, bool) {
	query := models.UserDirectoryQuery{Query: strings.TrimSpace(r.URL.Query().Get("q")), Status: r.URL.Query().Get("status"), Limit: limit, Offset: offset}
	if query.Status == "" {
		query.Status = "all"
	}
	if len(query.Query) > 64 || !validDirectoryStatus(query.Status) {
		writeJSON(w, 400, map[string]string{"detail": "invalid directory filter"})
		return query, false
	}
	return query, true
}
func validDirectoryStatus(status string) bool {
	return status == "all" || status == "active" || status == "inactive"
}
func (d sessionAuthDependencies) queryUserDirectory(ctx context.Context, query models.UserDirectoryQuery) ([]models.UserRecord, error) {
	if d.searchUsers != nil {
		return d.searchUsers(ctx, query)
	}
	if query.Query != "" || query.Status != "all" {
		return nil, errors.New("directory filtering unavailable")
	}
	return d.listUsers(ctx, query.Limit, query.Offset)
}
