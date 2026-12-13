//go:build !client

package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"strings"
	"time"
)

type adminClient struct {
	base string
	http *http.Client
}

func newAdminClient(base string) (*adminClient, error) {
	if _, err := endpointURL(base); err != nil {
		return nil, err
	}
	jar, err := cookiejar.New(nil)
	if err != nil {
		return nil, err
	}
	return &adminClient{strings.TrimRight(base, "/"), &http.Client{Timeout: 30 * time.Second, Jar: jar, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}, nil
}

func (c *adminClient) request(ctx context.Context, method, path string, payload any) (json.RawMessage, error) {
	var input io.Reader
	if payload != nil {
		raw, err := json.Marshal(payload)
		if err != nil {
			return nil, err
		}
		input = bytes.NewReader(raw)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.base+path, input)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, errors.New("cannot reach Continuwitty; start continuwitty serve or check --url")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("API returned HTTP %d for %s (check credentials and permissions)", resp.StatusCode, path)
	}
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxMessageBytes+1))
	if err != nil {
		return nil, err
	}
	if len(raw) > maxMessageBytes {
		return nil, errors.New("API response too large")
	}
	if len(raw) == 0 {
		return json.RawMessage("null"), nil
	}
	if !json.Valid(raw) {
		return nil, errors.New("API returned invalid JSON")
	}
	return raw, nil
}

func (c *adminClient) login(ctx context.Context, user, password string) error {
	raw, err := c.request(ctx, "GET", "/api/v1/session/csrf", nil)
	if err != nil {
		return err
	}
	var csrf struct {
		Token string `json:"csrf_token"`
	}
	if json.Unmarshal(raw, &csrf) != nil || csrf.Token == "" {
		return errors.New("API returned no CSRF token")
	}
	_, err = c.request(ctx, "POST", "/api/v1/session/login", map[string]string{"username": user, "password": password, "csrf_token": csrf.Token})
	return err
}

func localURL(raw string) bool {
	parsed, err := url.Parse(raw)
	if err != nil {
		return false
	}
	return parsed.Hostname() == "127.0.0.1" || parsed.Hostname() == "localhost" || parsed.Hostname() == "::1"
}
