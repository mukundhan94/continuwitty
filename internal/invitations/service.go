package invitations

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"regexp"
	"strings"
	"time"

	"engram/internal/auth"
	"engram/internal/models"
	"engram/internal/repository"

	"github.com/google/uuid"
)

var ErrInvalidInput = errors.New("use a valid username, project, viewer/editor role, and expiry of 1–7 days")
var ErrInvalidPassword = errors.New("password must contain 12–128 characters")
var usernamePattern = regexp.MustCompile(`^[a-zA-Z0-9_.-]{3,64}$`)

type Store interface {
	Create(context.Context, repository.InvitationCreateInput) (*models.Invitation, error)
	List(context.Context, int) ([]models.Invitation, error)
	Inspect(context.Context, string) (*models.Invitation, error)
	Revoke(context.Context, uuid.UUID, uuid.UUID) (*models.Invitation, error)
	Accept(context.Context, string, string) (*models.UserRecord, error)
}
type Service struct{ store Store }

func NewService(store Store) *Service { return &Service{store: store} }

type CreateRequest struct {
	Username      string `json:"username"`
	ProjectID     string `json:"project_id"`
	ProjectRole   string `json:"project_role"`
	ExpiresInDays int    `json:"expires_in_days"`
}
type Created struct {
	Invitation *models.Invitation `json:"invitation"`
	Token      string             `json:"token"`
}

func (s *Service) Create(ctx context.Context, actor uuid.UUID, input CreateRequest) (*Created, error) {
	input.Username = strings.TrimSpace(input.Username)
	input.ProjectID = strings.TrimSpace(input.ProjectID)
	if input.ExpiresInDays == 0 {
		input.ExpiresInDays = 7
	}
	if !validRequest(input) {
		return nil, ErrInvalidInput
	}
	secret := make([]byte, 32)
	if _, err := rand.Read(secret); err != nil {
		return nil, err
	}
	token := base64.RawURLEncoding.EncodeToString(secret)
	item, err := s.store.Create(ctx, repository.InvitationCreateInput{InvitationID: uuid.New(), Username: input.Username, ProjectID: input.ProjectID, ProjectRole: input.ProjectRole, InviterID: actor, SecretHash: secretHash(token), ExpiresAt: time.Now().UTC().Add(time.Duration(input.ExpiresInDays) * 24 * time.Hour)})
	if err != nil {
		return nil, err
	}
	return &Created{Invitation: item, Token: token}, nil
}
func validRequest(input CreateRequest) bool {
	return usernamePattern.MatchString(input.Username) && input.ProjectID != "" && len(input.ProjectID) <= 200 && (input.ProjectRole == "viewer" || input.ProjectRole == "editor") && input.ExpiresInDays >= 1 && input.ExpiresInDays <= 7
}
func (s *Service) List(ctx context.Context, offset int) ([]models.Invitation, error) {
	return s.store.List(ctx, offset)
}
func (s *Service) Revoke(ctx context.Context, id, actor uuid.UUID) (*models.Invitation, error) {
	return s.store.Revoke(ctx, id, actor)
}
func (s *Service) Inspect(ctx context.Context, token string) (*models.Invitation, error) {
	if !validToken(token) {
		return nil, repository.ErrInvitationUnavailable
	}
	return s.store.Inspect(ctx, secretHash(token))
}
func (s *Service) Accept(ctx context.Context, token, password string) (*models.UserRecord, error) {
	if len(password) < 12 || len(password) > 128 {
		return nil, ErrInvalidPassword
	}
	if _, err := s.Inspect(ctx, token); err != nil {
		return nil, err
	}
	hash, err := auth.HashPassword(password, nil)
	if err != nil {
		return nil, err
	}
	return s.store.Accept(ctx, secretHash(token), hash)
}
func validToken(token string) bool {
	if len(token) != 43 {
		return false
	}
	raw, err := base64.RawURLEncoding.DecodeString(token)
	return err == nil && len(raw) == 32
}
func secretHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}
