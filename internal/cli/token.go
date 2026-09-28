package cli

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"engram/internal/localstate"
	"github.com/google/uuid"
)

type repeated []string

func (v *repeated) String() string { return strings.Join(*v, ",") }
func (v *repeated) Set(value string) error {
	if strings.TrimSpace(value) == "" {
		return errors.New("value cannot be empty")
	}
	*v = append(*v, value)
	return nil
}

type tokenOptions struct {
	action, base, dataDir, user, passwordEnv, name, scope, output, id string
	days, limit, offset                                               int
	projects, tools                                                   repeated
}

func runToken(ctx context.Context, args []string, in io.Reader, out, diagnostics io.Writer, getenv func(string) string) error {
	if len(args) == 0 || isHelp(args[0]) {
		_, err := io.WriteString(out, "Usage: continuwitty token <create|list|revoke> [flags]\nUse 'token create --help' for scopes, project restrictions, and secret output.\n")
		return err
	}
	options, err := parseToken(args, diagnostics, getenv)
	if errors.Is(err, flag.ErrHelp) {
		return nil
	}
	if err != nil {
		return err
	}
	if err = options.validate(); err != nil {
		return err
	}
	client, err := newAdminClient(options.base)
	if err != nil {
		return err
	}
	user, password, err := options.credentials(getenv)
	if err != nil {
		return err
	}
	if err = client.login(ctx, user, password); err != nil {
		return err
	}
	return options.execute(ctx, client, out)
}

func (options tokenOptions) execute(ctx context.Context, client *adminClient, out io.Writer) error {
	if options.action == "create" {
		return options.create(ctx, client, out)
	}
	path := "/api/v1/mcp/tokens"
	method := "GET"
	var payload any
	if options.action == "revoke" {
		path += "/" + options.id + "/revoke"
		method = "POST"
		payload = map[string]string{"reason": "CLI revocation"}
	} else {
		path += fmt.Sprintf("?limit=%d&offset=%d", options.limit, options.offset)
	}
	raw, err := client.request(ctx, method, path, payload)
	if err != nil {
		return err
	}
	return json.NewEncoder(out).Encode(raw)
}

func parseToken(args []string, diagnostics io.Writer, getenv func(string) string) (tokenOptions, error) {
	o := tokenOptions{action: args[0]}
	if !validTokenAction(o.action) {
		return o, fmt.Errorf("unknown token command %q", o.action)
	}
	f := flag.NewFlagSet("token "+o.action, flag.ContinueOnError)
	f.SetOutput(diagnostics)
	f.Usage = func() {
		fmt.Fprintf(diagnostics, "Usage: continuwitty token %s [flags]\nAuthenticates as the local managed administrator, or --username with --password-env.\n", o.action)
		f.PrintDefaults()
	}
	f.StringVar(&o.base, "url", defaultURL(getenv), "API base URL")
	f.StringVar(&o.dataDir, "data-dir", "", "managed local state directory")
	f.StringVar(&o.user, "username", "", "API account username")
	f.StringVar(&o.passwordEnv, "password-env", "CONTINUWITTY_PASSWORD", "environment variable containing account password")
	switch o.action {
	case "create":
		f.StringVar(&o.name, "name", "", "token name, 3–120 characters (required)")
		f.StringVar(&o.scope, "scope", "read", "read or write (write includes read)")
		f.IntVar(&o.days, "expires-in", 90, "expiry in days, 1–365 (admin API permits up to 3650)")
		f.Var(&o.projects, "project", "restrict to a project ID; repeat for multiple projects")
		f.Var(&o.tools, "tool", "restrict to a tool name; repeat for multiple tools")
		f.StringVar(&o.output, "output", "", "save secret to a new owner-only file; otherwise print JSON with secret once")
	case "revoke":
		f.StringVar(&o.id, "id", "", "token UUID to revoke (required)")
	case "list":
		f.IntVar(&o.limit, "limit", 200, "page size, 1–500")
		f.IntVar(&o.offset, "offset", 0, "pagination offset")
	}
	err := f.Parse(args[1:])
	if err == nil && f.NArg() != 0 {
		err = errors.New("unexpected positional arguments")
	}
	return o, err
}

func (o tokenOptions) validate() error {
	switch o.action {
	case "create":
		return o.validateCreate()
	case "revoke":
		if _, err := uuid.Parse(o.id); err != nil {
			return errors.New("--id must be a token UUID")
		}
	case "list":
		if !inRange(o.limit, 1, 500) || !inRange(o.offset, 0, 1000000) {
			return errors.New("invalid list pagination")
		}
	}
	return nil
}

func (o tokenOptions) credentials(getenv func(string) string) (string, string, error) {
	if o.user != "" {
		password := getenv(o.passwordEnv)
		if password == "" {
			return "", "", fmt.Errorf("set %s to the account password", o.passwordEnv)
		}
		return o.user, password, nil
	}
	if !localURL(o.base) {
		return "", "", errors.New("remote servers require --username and --password-env; local credentials are never sent remotely")
	}
	dir, err := localstate.Directory(o.dataDir)
	if err != nil {
		return "", "", err
	}
	credentials, err := localstate.Load(dir)
	if err != nil {
		return "", "", fmt.Errorf("load managed credentials (start serve first, or supply --username): %w", err)
	}
	return credentials.Username, credentials.Password, nil
}

func (o tokenOptions) create(ctx context.Context, client *adminClient, out io.Writer) error {
	raw, err := client.request(ctx, "POST", "/api/v1/mcp/tokens", map[string]any{"name": o.name, "scope": o.scope, "expires_in_days": o.days, "allowed_project_ids": o.projects, "allowed_tools": o.tools})
	if err != nil {
		return err
	}
	if o.output == "" {
		return json.NewEncoder(out).Encode(raw)
	}
	var result map[string]any
	if err := json.Unmarshal(raw, &result); err != nil {
		return err
	}
	secret, ok := result["token"].(string)
	if !ok || secret == "" {
		return errors.New("API response contained no token")
	}
	path, err := filepath.Abs(o.output)
	if err != nil {
		return err
	}
	if err = localstate.WriteNew(path, []byte(secret+"\n")); err != nil {
		id, _ := result["token_id"].(string)
		_, revokeErr := client.request(ctx, "POST", "/api/v1/mcp/tokens/"+id+"/revoke", map[string]string{"reason": "CLI token file save failed"})
		return errors.Join(err, revokeErr)
	}
	delete(result, "token")
	result["token_file"] = path
	return json.NewEncoder(out).Encode(result)
}

func defaultURL(getenv func(string) string) string {
	if value := getenv("CONTINUWITTY_URL"); value != "" {
		return value
	}
	return "http://127.0.0.1:8000"
}
func isHelp(value string) bool { return value == "--help" || value == "-h" || value == "help" }

func (o tokenOptions) validateCreate() error {
	if len(strings.TrimSpace(o.name)) < 3 || len(o.name) > 120 {
		return errors.New("--name must be 3–120 characters")
	}
	if o.scope != "read" && o.scope != "write" {
		return errors.New("--scope must be read or write")
	}
	if !inRange(o.days, 1, 3650) {
		return errors.New("--expires-in must be 1–3650 days")
	}
	return validateNewOutput(o.output)
}

func validateNewOutput(output string) error {
	if output == "" {
		return nil
	}
	if _, err := os.Lstat(output); !errors.Is(err, os.ErrNotExist) {
		return errors.New("--output must be a new file; existing files are never overwritten")
	}
	return nil
}

func inRange(value, minimum, maximum int) bool { return value >= minimum && value <= maximum }

func validTokenAction(action string) bool {
	switch action {
	case "create", "list", "revoke":
		return true
	}
	return false
}
