package server

import (
	"context"
	"engram/internal/models"
	"engram/internal/repository"
	"github.com/jackc/pgx/v5/pgxpool"
)

func searchUsersDependency(pool *pgxpool.Pool) func(context.Context, models.UserDirectoryQuery) ([]models.UserRecord, error) {
	return func(ctx context.Context, input models.UserDirectoryQuery) ([]models.UserRecord, error) {
		return repository.SearchUsers(ctx, pool, input)
	}
}
