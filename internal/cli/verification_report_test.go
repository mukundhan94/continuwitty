package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"engram/internal/localstate"
	"engram/internal/mcptokens"
	"github.com/google/uuid"
)

func TestVerificationReportSteps(t *testing.T) {
	for _, failure := range []string{"", "auth", "handshake", "notification", "empty", "json", "rpc"} {
		t.Run(failure, func(t *testing.T) { checkReportSteps(t, failure) })
	}
}

func checkReportSteps(t *testing.T, failure string) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var request envelope
		_ = json.NewDecoder(r.Body).Decode(&request)
		if request.Method == "tools/call" {
			t.Error("diagnostic called a tool")
		}
		verificationFixture(w, request, failure)
	}))
	defer server.Close()
	report := newVerificationReport(server.URL)
	err := report.protocol(context.Background(), server.URL, "secret")
	assertReportOutcome(t, report, err, failure)
	if report.Steps[1].Status != "passed" {
		t.Fatal("HTTP reachability not recorded")
	}
	if report.ClientObserved || report.Steps[6].Status != "uninspected" {
		t.Fatal("claimed client knowledge")
	}
	raw, _ := json.Marshal(report)
	if strings.Contains(string(raw), "private backend detail") {
		t.Fatal("backend content leaked")
	}
}

func assertReportOutcome(t *testing.T, report verificationReport, err error, failure string) {
	expected := failure == ""
	if report.ProtocolVerified != expected {
		t.Fatal("wrong protocol outcome")
	}
	if (err == nil) != expected {
		t.Fatalf("wrong error outcome: %v", err)
	}
	if expected && report.ToolCount != 1 {
		t.Fatal("missing tool count")
	}
}

func TestVerificationReportFailureJSON(t *testing.T) {
	var out bytes.Buffer
	c := commandIO{out: &out, diagnostics: io.Discard, getenv: func(string) string { return "" }}
	err := c.runVerify(context.Background(), []string{"--json", "--token-file", filepath.Join(t.TempDir(), "missing")})
	if err == nil {
		t.Fatal("missing token succeeded")
	}
	report := decodeVerificationReport(t, out.Bytes())
	if report.Steps[0].Code != "token_file_invalid" || report.Steps[3].Status != "skipped" {
		t.Fatal("incorrect failure/skip status")
	}
	if report.CheckedAt == "" || report.Endpoint == "" {
		t.Fatal("missing report metadata")
	}
}

func TestVerificationReportHTTPFailures(t *testing.T) {
	for status, code := range map[int]string{401: "authentication_rejected", 403: "authentication_rejected", 429: "rate_limited", 500: "http_error", 302: "http_error"} {
		t.Run(code+http.StatusText(status), func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(status) }))
			defer server.Close()
			report := newVerificationReport(server.URL)
			if err := report.protocol(context.Background(), server.URL, "secret"); err == nil {
				t.Fatal("failure succeeded")
			}
			found := slices.ContainsFunc(report.Steps, func(step verificationStep) bool { return step.Code == code })
			if !found {
				t.Fatalf("missing code %s", code)
			}
		})
	}
}

func TestVerificationReportTimeoutAndRedaction(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { time.Sleep(50 * time.Millisecond) }))
	defer server.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Millisecond)
	defer cancel()
	report := newVerificationReport(server.URL)
	if err := report.protocol(ctx, server.URL, "secret"); err == nil {
		t.Fatal("timeout succeeded")
	}
	if report.Steps[1].Code != "timeout" {
		t.Fatal("timeout not classified")
	}
	for _, raw := range []string{"https://user:secret@example.com", "https://example.com?secret=value", "https://example.com/private-secret"} {
		if strings.Contains(safeVerificationEndpoint(raw), "secret") {
			t.Fatal("endpoint detail leaked")
		}
	}
}

func TestVerificationReportSuccessJSON(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var request envelope
		_ = json.NewDecoder(r.Body).Decode(&request)
		verificationFixture(w, request, "")
	}))
	defer server.Close()
	token := mcptokens.BuildPlaintextToken(uuid.New(), strings.Repeat("s", 32))
	path := filepath.Join(t.TempDir(), "token")
	if err := localstate.WriteNew(path, []byte(token)); err != nil {
		t.Fatal(err)
	}
	var out bytes.Buffer
	c := commandIO{out: &out, diagnostics: io.Discard, getenv: func(string) string { return "" }}
	if err := c.runVerify(context.Background(), []string{"--json", "--token-file", path, "--url", server.URL}); err != nil {
		t.Fatal(err)
	}
	report := decodeVerificationReport(t, out.Bytes())
	for _, step := range report.Steps[:6] {
		if step.Status != "passed" {
			t.Fatalf("step %s not passed", step.ID)
		}
	}
	if strings.Contains(out.String(), token) {
		t.Fatal("token leaked")
	}
}

func decodeVerificationReport(t *testing.T, raw []byte) verificationReport {
	t.Helper()
	var report verificationReport
	if err := json.Unmarshal(raw, &report); err != nil {
		t.Fatal(err)
	}
	return report
}

func TestVerificationReportOffline(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	server.Close()
	report := newVerificationReport(server.URL)
	if err := report.protocol(context.Background(), server.URL, "secret"); err == nil {
		t.Fatal("offline succeeded")
	}
	if report.Steps[1].Code != "unavailable" {
		t.Fatal("wrong offline guidance")
	}
	if report.Steps[5].Status != "skipped" {
		t.Fatal("tool discovery should be skipped")
	}
}
