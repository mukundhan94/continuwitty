package invitations

import (
	"context"
	"errors"
	"strings"
	"testing"

	"engram/internal/auth"
	"engram/internal/models"
	"engram/internal/repository"

	"github.com/google/uuid"
)

type fakeStore struct {
	Store
	input      repository.InvitationCreateInput
	inspected  string
	accepted   string
	inspectErr error
}

func (f *fakeStore) Create(_ context.Context, input repository.InvitationCreateInput) (*models.Invitation, error) {
	f.input = input
	return &models.Invitation{InvitationID: input.InvitationID}, nil
}
func (f *fakeStore) Inspect(_ context.Context, hash string) (*models.Invitation, error) {
	f.inspected = hash
	return &models.Invitation{}, f.inspectErr
}
func (f *fakeStore) Accept(_ context.Context, secret, password string) (*models.UserRecord, error) {
	f.accepted = password
	if secret != f.inspected {
		return nil, errors.New("hash mismatch")
	}
	return &models.UserRecord{}, nil
}
func TestInvitationSecretsAndPasswordHashing(t *testing.T) {
	store := &fakeStore{}
	service := NewService(store)
	input := CreateRequest{Username: " teammate ", ProjectID: " team ", ProjectRole: "editor"}
	first, err := service.Create(context.Background(), uuid.New(), input)
	if err != nil {
		t.Fatal(err)
	}
	if !validToken(first.Token) {
		t.Fatal("invalid generated secret")
	}
	if store.input.SecretHash != secretHash(first.Token) {
		t.Fatal("store only a hash of a random secret")
	}
	if store.input.Username != "teammate" || store.input.ProjectID != "team" {
		t.Fatal("normalize input")
	}
	second, err := service.Create(context.Background(), uuid.New(), input)
	if err != nil || first.Token == second.Token {
		t.Fatal("secrets must be unique")
	}
}
func TestInvitationPasswordHashing(t *testing.T) {
	store := &fakeStore{}
	service := NewService(store)
	password := "Unique-test-password-123"
	if _, err := service.Accept(context.Background(), strings.Repeat("a", 43), password); err != nil {
		t.Fatal(err)
	}
	if store.accepted == password || !auth.VerifyPassword(password, store.accepted) {
		t.Fatal("persist a password hash")
	}
}

func TestInvitationValidation(t *testing.T) {
	for _, input := range []CreateRequest{
		{Username: "bad name", ProjectID: "team", ProjectRole: "viewer", ExpiresInDays: 7},
		{Username: "user", ProjectRole: "viewer", ExpiresInDays: 7},
		{Username: "user", ProjectID: "team", ProjectRole: "owner", ExpiresInDays: 7},
		{Username: "user", ProjectID: "team", ProjectRole: "admin", ExpiresInDays: 7},
		{Username: "user", ProjectID: "team", ProjectRole: "editor", ExpiresInDays: 8},
		{Username: "user", ProjectID: "team", ProjectRole: "editor", ExpiresInDays: -1},
	} {
		if _, err := NewService(&fakeStore{}).Create(context.Background(), uuid.New(), input); !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("invalid request accepted: %+v", input)
		}
	}
}
func TestInvitationAcceptanceRejectsInvalidCredentialsBeforeWriting(t *testing.T) {
	for _, password := range []string{"short", strings.Repeat("x", 129)} {
		if _, err := NewService(&fakeStore{}).Accept(context.Background(), "token", password); !errors.Is(err, ErrInvalidPassword) {
			t.Fatal("invalid password accepted")
		}
	}
	store := &fakeStore{inspectErr: repository.ErrInvitationUnavailable}
	service := NewService(store)
	if _, err := service.Accept(context.Background(), strings.Repeat("a", 43), "Long-password-123"); !errors.Is(err, repository.ErrInvitationUnavailable) {
		t.Fatal("unavailable invitation accepted")
	}
	if store.accepted != "" {
		t.Fatal("must not create an account")
	}
	if _, err := service.Inspect(context.Background(), "malformed"); !errors.Is(err, repository.ErrInvitationUnavailable) {
		t.Fatal("malformed secret accepted")
	}
}
