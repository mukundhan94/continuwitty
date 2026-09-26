package cli

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"time"
)

type verificationStep struct {
	ID         string `json:"id"`
	Label      string `json:"label"`
	Status     string `json:"status"`
	DurationMS int64  `json:"duration_ms"`
	Code       string `json:"code,omitempty"`
	Detail     string `json:"detail"`
}

type verificationReport struct {
	ProtocolVerified bool               `json:"protocol_verified"`
	ToolCount        int                `json:"tool_count"`
	ClientObserved   bool               `json:"client_observed"`
	Message          string             `json:"message"`
	CheckedAt        string             `json:"checked_at"`
	DurationMS       int64              `json:"duration_ms"`
	Endpoint         string             `json:"endpoint"`
	ProtocolVersion  string             `json:"protocol_version,omitempty"`
	Steps            []verificationStep `json:"steps"`
}

func newVerificationReport(base string) verificationReport {
	return verificationReport{CheckedAt: time.Now().UTC().Format(time.RFC3339), Endpoint: safeVerificationEndpoint(base), Steps: []verificationStep{
		{ID: "token_file", Label: "Private token file", Status: "skipped"},
		{ID: "server", Label: "Server reachable", Status: "skipped"},
		{ID: "authentication", Label: "Token accepted", Status: "skipped"},
		{ID: "initialize", Label: "MCP initialization", Status: "skipped"},
		{ID: "notification", Label: "Initialization notification", Status: "skipped"},
		{ID: "tools", Label: "Tool discovery", Status: "skipped"},
		{ID: "configuration", Label: "Agent configuration", Status: "uninspected", Detail: "Not inspected by this test."},
		{ID: "activity", Label: "Agent activity", Status: "unobserved", Detail: "This diagnostic is not evidence that an agent connected."},
	}}
}

// Display only the origin; a custom base path may contain private identifiers.
func safeVerificationEndpoint(raw string) string {
	if _, err := endpointURL(raw); err != nil {
		return "Invalid endpoint (redacted)"
	}
	u, _ := url.Parse(raw)
	return u.Scheme + "://" + u.Host
}

func (r *verificationReport) step(index int, action func() error) error {
	start := time.Now()
	err := action()
	r.Steps[index].DurationMS = time.Since(start).Milliseconds()
	r.Steps[index].Status = "passed"
	if err != nil {
		r.Steps[index].Status = "failed"
	}
	return err
}

type verificationIssue struct{ code, detail string }

func (r *verificationReport) fail(index int, issue verificationIssue) error {
	r.Steps[index].Status = "failed"
	r.Steps[index].Code = issue.code
	r.Steps[index].Detail = issue.detail
	r.Message = issue.detail
	return errors.New(issue.detail)
}

type verificationTransport struct {
	base    http.RoundTripper
	status  int
	failure error
}

func (t *verificationTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	resp, err := t.base.RoundTrip(req)
	t.failure = err
	t.status = 0
	if resp != nil {
		t.status = resp.StatusCode
	}
	return resp, err
}

func (t *verificationTransport) issue(ctx context.Context, fallback string) verificationIssue {
	if errors.Is(ctx.Err(), context.DeadlineExceeded) {
		return verificationIssue{"timeout", "Request timed out. Check the server or retry with a longer --timeout."}
	}
	if ctx.Err() != nil {
		return verificationIssue{"cancelled", "Verification was cancelled. Retry when ready."}
	}
	if t.failure != nil {
		return verificationIssue{"unavailable", "Server unavailable. Start Continuwitty and check the endpoint."}
	}
	switch t.status {
	case 401, 403:
		return verificationIssue{"authentication_rejected", "Token access rejected. Check expiry, revocation, and server permissions."}
	case 429:
		return verificationIssue{"rate_limited", "Server rate limit reached. Wait before retrying."}
	}
	if t.status < 200 || t.status >= 300 {
		return verificationIssue{"http_error", "Unexpected HTTP response. Check the endpoint and server logs."}
	}
	return verificationIssue{"protocol_error", fallback}
}

func (r *verificationReport) initialize(ctx context.Context, v protocolVerifier, transport *verificationTransport) error {
	var reply []byte
	err := r.step(3, func() error {
		var err error
		reply, err = v.exchange(ctx, `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"continuwitty-verify","version":"1"}}}`)
		return err
	})
	r.Steps[1].DurationMS = r.Steps[3].DurationMS
	if transport.status == 0 {
		r.Steps[3].Status = "skipped"
		issue := transport.issue(ctx, "No HTTP response received.")
		return r.fail(1, issue)
	}
	r.Steps[1].Status = "passed"
	if err != nil {
		r.Steps[3].Status = "skipped"
		issue := transport.issue(ctx, "Invalid MCP response. Check component versions and endpoint compatibility.")
		if transport.status == 401 || transport.status == 403 {
			return r.fail(2, issue)
		}
		return r.fail(3, issue)
	}
	r.Steps[2].Status = "passed"
	if !validHandshake(reply) {
		return r.fail(3, verificationIssue{"protocol_mismatch", "Unsupported MCP protocol or missing tool capability. Check component versions."})
	}
	r.ProtocolVersion = "2024-11-05"
	return nil
}

func (r *verificationReport) protocol(ctx context.Context, endpoint, token string) error {
	transport := &verificationTransport{base: http.DefaultTransport}
	client := &http.Client{Transport: transport, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	v := protocolVerifier{client, endpoint, token}
	if err := r.initialize(ctx, v, transport); err != nil {
		return err
	}
	if err := r.step(4, func() error {
		_, err := v.exchange(ctx, `{"jsonrpc":"2.0","method":"notifications/initialized"}`)
		return err
	}); err != nil {
		issue := transport.issue(ctx, "Initialization notification failed. Check server compatibility.")
		return r.fail(4, issue)
	}
	if err := r.step(5, func() error {
		result, err := v.exchange(ctx, `{"jsonrpc":"2.0","id":2,"method":"tools/list"}`)
		if err != nil {
			return err
		}
		r.ToolCount, err = verifiedToolCount(result)
		return err
	}); err != nil {
		issue := transport.issue(ctx, "No valid tool list received. Check component versions and token tool restrictions.")
		return r.fail(5, issue)
	}
	r.ProtocolVerified = true
	r.Message = "MCP test passed. Advertised tools do not prove permission to run every tool. Agent configuration and live activity have not been verified."
	return nil
}
