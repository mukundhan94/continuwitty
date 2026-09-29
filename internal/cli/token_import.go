package cli

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"io"
	"path/filepath"
	"strings"

	"engram/internal/localstate"
	"engram/internal/mcptokenformat"
)

func (c commandIO) tokenCommand(ctx context.Context, args []string) error {
	if rootHelp(args) {
		_, err := io.WriteString(c.out, "Usage: continuwitty token import --output PATH\nImport an existing personal token from stdin. Create/revoke personal tokens at your server's /app/tokens page.\nFull host installations also support token create|list|revoke; see subcommand --help.\n")
		return err
	}
	if args[0] == "import" {
		return c.importToken(args[1:])
	}
	return c.runHostToken(ctx, args)
}

func (c commandIO) importToken(args []string) error {
	flags := flag.NewFlagSet("token import", flag.ContinueOnError)
	flags.SetOutput(c.diagnostics)
	output := flags.String("output", "", "new owner-only token file (required; never overwritten)")
	flags.Usage = func() {
		io.WriteString(c.diagnostics, "Usage: continuwitty token import --output PATH\nRead a personal token from stdin (for example, pbpaste | continuwitty token import --output PATH).\nChecks token format only; use integrate verify to check server access. No token is printed.\n")
		flags.PrintDefaults()
	}
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 || *output == "" {
		return errors.New("token import requires --output PATH and accepts the token only through stdin")
	}
	return c.saveImportedToken(*output)
}

func (c commandIO) saveImportedToken(output string) error {
	raw, err := io.ReadAll(io.LimitReader(c.in, 4097))
	if err != nil || len(raw) > 4096 {
		return errors.New("could not read token from stdin (maximum 4096 bytes)")
	}
	token := strings.TrimSpace(string(raw))
	if strings.ContainsAny(token, " \t\r\n") {
		return errors.New("stdin must contain exactly one MCP token")
	}
	if _, _, err := mcptokenformat.ParsePlaintextToken(token); err != nil {
		return errors.New("stdin does not contain a valid MCP token")
	}
	path, err := filepath.Abs(output)
	if err != nil {
		return err
	}
	if err := localstate.WriteNew(path, []byte(token+"\n")); err != nil {
		return err
	}
	return json.NewEncoder(c.out).Encode(map[string]any{"token_file": path, "server_verified": false})
}
