//go:build !client

package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"engram/internal/localstate"
)

func TestMemoryCaptureIsPrivateAndPreservesProject(t *testing.T) {
	method, path, payload, err := memoryRequest("create", memoryInput{Title: "Decision", Body: "Use Postgres", Project: "payments"})
	if err != nil {
		t.Fatal(err)
	}
	if method != "POST" || path != "/api/v1/engrams" {
		t.Fatalf("wrong route: %s %s", method, path)
	}
	object := payload.(map[string]any)
	for key, expected := range map[string]string{"visibility_scope": "private", "project_id": "payments", "detailed_summary_markdown": "Use Postgres"} {
		if object[key] != expected {
			t.Fatalf("wrong %s: %#v", key, object[key])
		}
	}
}

func TestMemoryInputValidation(t *testing.T) {
	for _, input := range []memoryInput{{}, {Title: "Title"}, {Body: "Text"}} {
		if _, _, _, err := memoryRequest("create", input); err == nil {
			t.Fatal("accepted incomplete capture")
		}
	}
	if _, _, _, err := memoryRequest("search", memoryInput{}); err == nil {
		t.Fatal("accepted empty search")
	}
}

func TestMemoryInputRejectsInvalidJSONAndOversize(t *testing.T) {
	for _, input := range []string{"invalid", "{}{}", strings.Repeat("x", maxMessageBytes+1)} {
		if _, err := readMemoryInput("create", strings.NewReader(input)); err == nil {
			t.Fatal("accepted invalid input")
		}
	}
}

func TestMemoryRecentEscapesProject(t *testing.T) {
	_, path, _, err := memoryRequest("recent", memoryInput{Project: "project&limit=200"})
	if err != nil {
		t.Fatal(err)
	}
	parsed, _ := url.Parse(path)
	if parsed.Query().Get("project_id") != "project&limit=200" || parsed.Query().Get("limit") != "20" {
		t.Fatal("unsafe query encoding")
	}
}

func TestMemoryLocalCredentialsAndSession(t *testing.T) {
	dir := t.TempDir()
	credentials, err := localstate.Ensure(dir)
	if err != nil {
		t.Fatal(err)
	}
	server := memoryTestServer(t, credentials)
	defer server.Close()
	var output bytes.Buffer
	err = Run(context.Background(), []string{"memory", "create", "--url", server.URL, "--data-dir", dir}, strings.NewReader(`{"title":"Decision","body":"Context"}`), &output, io.Discard, func(string) string { return "" }, "test")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(output.String(), "created") {
		t.Fatal(output.String())
	}
	if strings.Contains(output.String(), credentials.Password) {
		t.Fatal("credentials leaked")
	}
}

func TestMemoryRejectsRemoteCredentialsAndHelpDoesNotLogin(t *testing.T) {
	if _, err := localAdmin(context.Background(), memoryOptions{base: "https://example.com"}, func(string) string { return "" }); err == nil {
		t.Fatal("accepted remote server")
	}
	for _, args := range [][]string{{"memory", "--help"}, {"memory", "create", "--help"}, {"menubar", "--help"}} {
		var out bytes.Buffer
		if err := Run(context.Background(), args, strings.NewReader(""), &out, &out, func(string) string { return "" }, "test"); err != nil {
			t.Fatal(err)
		}
		if out.Len() == 0 {
			t.Fatal("missing help")
		}
	}
}

func memoryTestServer(t *testing.T, credentials localstate.Credentials) *httptest.Server {
	t.Helper()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/v1/session/csrf":
			io.WriteString(w, `{"csrf_token":"csrf"}`)
		case "/api/v1/session/login":
			var input map[string]string
			json.NewDecoder(r.Body).Decode(&input)
			assertMemoryLogin(t, input, credentials)
			http.SetCookie(w, &http.Cookie{Name: "session", Value: "authenticated", Path: "/"})
			io.WriteString(w, `{}`)
		case "/api/v1/engrams":
			cookie, err := r.Cookie("session")
			if err != nil || cookie.Value != "authenticated" {
				t.Error("session missing")
			}
			var input map[string]any
			json.NewDecoder(r.Body).Decode(&input)
			if input["visibility_scope"] != "private" {
				t.Error("capture was not private")
			}
			io.WriteString(w, `{"engram_id":"created"}`)
		default:
			t.Errorf("unexpected request %s", r.URL.Path)
		}
	}))
	return server
}

func assertMemoryLogin(t *testing.T, input map[string]string, credentials localstate.Credentials) {
	t.Helper()
	for key, expected := range map[string]string{"username": credentials.Username, "password": credentials.Password, "csrf_token": "csrf"} {
		if input[key] != expected {
			t.Errorf("incorrect login field %s", key)
		}
	}
}

func TestMemoryGetUsesAuthenticatedRehydrationRoute(t *testing.T) {
	id := "00112233-4455-6677-8899-aabbccddeeff"
	method, path, payload, err := memoryRequest("get", memoryInput{ID: id})
	if err != nil {
		t.Fatal(err)
	}
	if method != "GET" {
		t.Fatal(method)
	}
	if path != "/api/v1/engrams/"+id+"/rehydrate" {
		t.Fatal(path)
	}
	if payload != nil {
		t.Fatal("unexpected payload")
	}
	for _, invalid := range []string{"", "../../session/logout", "not-a-uuid"} {
		if _, _, _, err := memoryRequest("get", memoryInput{ID: invalid}); err == nil {
			t.Fatal("accepted invalid id")
		}
	}
}
