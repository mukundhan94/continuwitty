package api

import (
	"errors"
	"net/http"

	"engram/internal/invitations"
	"engram/internal/models"
	"engram/internal/repository"

	"github.com/go-chi/chi/v5"
)

type invitationRoutes struct {
	service *invitations.Service
	auth    sessionAuthDependencies
}

func MountInvitationRoutes(router chi.Router, service *invitations.Service, auth SessionAuthDependencies) {
	if service == nil {
		return
	}
	routes := invitationRoutes{service: service, auth: newSessionAuthDependencies(auth)}
	router.Route("/api/v1/invitations", func(r chi.Router) {
		r.Use(func(next http.Handler) http.Handler {
			return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.Header().Set("Cache-Control", "no-store")
				r.Body = http.MaxBytesReader(w, r.Body, 8192)
				next.ServeHTTP(w, r)
			})
		})
		r.Get("/", routes.admin(routes.list))
		r.Post("/", routes.admin(routes.create))
		r.Post("/{invitation_id}/revoke", routes.admin(routes.revoke))
		r.Post("/inspect", routes.public(false))
		r.Post("/accept", routes.public(true))
	})
}
func (r invitationRoutes) admin(next func(http.ResponseWriter, *http.Request, *models.UserAuthRecord)) http.HandlerFunc {
	return func(w http.ResponseWriter, req *http.Request) {
		actor, ok := r.auth.requireAdminAPIActor(w, req)
		if ok {
			next(w, req, actor)
		}
	}
}
func (r invitationRoutes) create(w http.ResponseWriter, req *http.Request, actor *models.UserAuthRecord) {
	var input invitations.CreateRequest
	if !decodeJSONAllowEmpty(w, req, &input) {
		return
	}
	item, err := r.service.Create(req.Context(), actor.UserID, input)
	invitationResponse(w, http.StatusCreated, item, err)
}
func (r invitationRoutes) list(w http.ResponseWriter, req *http.Request, _ *models.UserAuthRecord) {
	offset, ok := parseOptionalIntQuery(w, req, "offset", intQuerySpec{Default: 0, Min: 0, Max: 1000000})
	if !ok {
		return
	}
	items, err := r.service.List(req.Context(), offset)
	invitationResponse(w, http.StatusOK, items, err)
}
func (r invitationRoutes) revoke(w http.ResponseWriter, req *http.Request, actor *models.UserAuthRecord) {
	id, ok := parsePathUUID(w, req, "invitation_id")
	if !ok {
		return
	}
	item, err := r.service.Revoke(req.Context(), id, actor.UserID)
	invitationResponse(w, http.StatusOK, item, err)
}
func (r invitationRoutes) public(accept bool) http.HandlerFunc {
	return func(w http.ResponseWriter, req *http.Request) {
		var input struct {
			Token    string `json:"token"`
			Password string `json:"password"`
		}
		if !decodeJSONAllowEmpty(w, req, &input) {
			return
		}
		if accept {
			user, err := r.service.Accept(req.Context(), input.Token, input.Password)
			invitationResponse(w, http.StatusCreated, user, err)
			return
		}
		item, err := r.service.Inspect(req.Context(), input.Token)
		invitationResponse(w, http.StatusOK, item, err)
	}
}
func invitationResponse(w http.ResponseWriter, status int, value any, err error) {
	if err == nil {
		writeJSON(w, status, value)
		return
	}
	switch {
	case errors.Is(err, invitations.ErrInvalidInput), errors.Is(err, invitations.ErrInvalidPassword):
		writeJSON(w, 400, map[string]string{"detail": err.Error()})
	case errors.Is(err, repository.ErrInvitationUnavailable):
		writeJSON(w, 404, map[string]string{"detail": repository.ErrInvitationUnavailable.Error()})
	case errors.Is(err, repository.ErrUsernameExists):
		writeJSON(w, 409, map[string]string{"detail": "username already exists; ask an administrator to grant project access to the existing account"})
	default:
		writeJSON(w, 500, map[string]string{"detail": "internal error"})
	}
}
