//go:build !client

package cli

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestWebRouting(t *testing.T) {
	assets := fstest.MapFS{"index.html": {Data: []byte("<html>app</html>")}, "assets/app.js": {Data: []byte("javascript")}}
	handler := withWebUI(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Header().Set("X-Backend", "yes"); w.WriteHeader(418) }), assets)
	for _, tc := range []struct {
		method, path string
		status       int
		backend      bool
	}{
		{"GET", "/", 200, false}, {"GET", "/app/workspace", 200, false}, {"GET", "/login", 200, false},
		{"GET", "/assets/app.js", 200, false}, {"GET", "/assets/missing.js", 404, false}, {"GET", "/assets", 404, false},
		{"GET", "/api/v1/me", 418, true}, {"GET", "/api/missing", 418, true}, {"POST", "/login", 418, true},
		{"GET", "/login/oidc/callback", 418, true}, {"GET", "/oauth/authorize", 418, true}, {"GET", "/.well-known/oauth-authorization-server", 418, true},
		{"GET", "/healthz", 418, true}, {"HEAD", "/app/workspace", 200, false},
	} {
		t.Run(tc.method+tc.path, func(t *testing.T) {
			w := httptest.NewRecorder()
			handler.ServeHTTP(w, httptest.NewRequest(tc.method, tc.path, nil))
			if w.Code != tc.status || (w.Header().Get("X-Backend") == "yes") != tc.backend {
				t.Fatalf("status=%d backend=%s", w.Code, w.Header().Get("X-Backend"))
			}
			if tc.method == "HEAD" && w.Body.Len() != 0 {
				t.Fatal("HEAD returned body")
			}
			if tc.path == "/app/workspace" && tc.method == "GET" && !strings.Contains(w.Body.String(), "<html>") {
				t.Fatal("missing SPA fallback")
			}
		})
	}
}
