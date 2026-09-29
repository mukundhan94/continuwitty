//go:build !client

package cli

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"github.com/google/uuid"
	"io"
	"net/url"
	"strings"
)

type memoryInput struct {
	Title   string `json:"title"`
	Body    string `json:"body"`
	Project string `json:"project_id"`
	Query   string `json:"query"`
	ID      string `json:"engram_id"`
}

type memoryOptions struct {
	action, base, dir string
}

func (c commandIO) runMemory(ctx context.Context, args []string) error {
	if rootHelp(args) {
		_, err := io.WriteString(c.out, "Usage: continuwitty memory <create|search|recent|projects|get> [--url URL] [--data-dir PATH]\nReads a JSON object from stdin for create/search/recent/get. Fields: title, body, project_id, query, engram_id.\nCreates private engrams. Uses managed local credentials; requires a running local server.\nOutputs API JSON. Empty project_id uses the server's default project on create.\n")
		return err
	}
	if !memoryAction(args[0]) {
		return fmt.Errorf("unknown memory command %q", args[0])
	}
	f := flag.NewFlagSet("memory "+args[0], flag.ContinueOnError)
	f.SetOutput(c.diagnostics)
	base := f.String("url", defaultURL(c.getenv), "local API base URL")
	dir := f.String("data-dir", "", "managed local state directory")
	if err := f.Parse(args[1:]); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if f.NArg() != 0 {
		return errors.New("unexpected positional arguments")
	}
	return c.executeMemory(ctx, memoryOptions{args[0], *base, *dir})
}

func (c commandIO) executeMemory(ctx context.Context, options memoryOptions) error {
	input, err := readMemoryInput(options.action, c.in)
	if err != nil {
		return err
	}
	method, path, payload, err := memoryRequest(options.action, input)
	if err != nil {
		return err
	}
	client, err := localAdmin(ctx, options, c.getenv)
	if err != nil {
		return err
	}
	raw, err := client.request(ctx, method, path, payload)
	if err != nil {
		return err
	}
	return json.NewEncoder(c.out).Encode(raw)
}

func memoryAction(action string) bool {
	switch action {
	case "create", "search", "recent", "projects", "get":
		return true
	}
	return false
}

func readMemoryInput(action string, in io.Reader) (memoryInput, error) {
	var input memoryInput
	if action == "projects" {
		return input, nil
	}
	raw, err := io.ReadAll(io.LimitReader(in, maxMessageBytes+1))
	if err != nil {
		return input, err
	}
	if len(raw) > maxMessageBytes {
		return input, errors.New("memory input exceeds 8 MiB")
	}
	if len(strings.TrimSpace(string(raw))) == 0 {
		raw = []byte("{}")
	}
	err = json.Unmarshal(raw, &input)
	return input, err
}

func localAdmin(ctx context.Context, options memoryOptions, getenv func(string) string) (*adminClient, error) {
	if !localURL(options.base) {
		return nil, errors.New("memory commands require a local managed server")
	}
	client, err := newAdminClient(options.base)
	if err != nil {
		return nil, err
	}
	user, password, err := (tokenOptions{base: options.base, dataDir: options.dir}).credentials(getenv)
	if err != nil {
		return nil, err
	}
	if err := client.login(ctx, user, password); err != nil {
		return nil, err
	}
	return client, nil
}

func memoryRequest(action string, input memoryInput) (string, string, any, error) {
	switch action {
	case "get":
		return getMemoryRequest(input)
	case "create":
		return createMemoryRequest(input)
	case "search":
		return searchMemoryRequest(input)
	case "recent":
		query := url.Values{"limit": {"20"}}
		if input.Project != "" {
			query.Set("project_id", input.Project)
		}
		return "GET", "/api/v1/engrams?" + query.Encode(), nil, nil
	case "projects":
		return "GET", "/api/v1/projects?limit=200", nil, nil
	}
	return "", "", nil, errors.New("unsupported memory action")
}

func createMemoryRequest(input memoryInput) (string, string, any, error) {
	if strings.TrimSpace(input.Title) == "" || strings.TrimSpace(input.Body) == "" {
		return "", "", nil, errors.New("title and body are required")
	}
	return "POST", "/api/v1/engrams", map[string]any{"title": input.Title, "detailed_summary_markdown": input.Body, "project_id": input.Project, "visibility_scope": "private"}, nil
}

func getMemoryRequest(input memoryInput) (string, string, any, error) {
	id, err := uuid.Parse(input.ID)
	if err != nil {
		return "", "", nil, errors.New("engram_id must be a UUID")
	}
	return "GET", "/api/v1/engrams/" + id.String() + "/rehydrate", nil, nil
}

func searchMemoryRequest(input memoryInput) (string, string, any, error) {
	if strings.TrimSpace(input.Query) == "" {
		return "", "", nil, errors.New("query is required")
	}
	payload := map[string]any{"query": input.Query, "top_k": 20}
	if input.Project != "" {
		payload["project_id"] = input.Project
	}
	return "POST", "/api/v1/engrams/query", payload, nil
}
