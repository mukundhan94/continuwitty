//go:build !client

package cli

import (
	"encoding/json"
	"engram/internal/localstate"
	"errors"
	"flag"
	"io"
)

func runCredentials(args []string, out, diagnostics io.Writer) error {
	flags := flag.NewFlagSet("credentials", flag.ContinueOnError)
	flags.SetOutput(diagnostics)
	dir := flags.String("data-dir", "", "local state directory")
	flags.Usage = func() {
		io.WriteString(diagnostics, "Usage: continuwitty credentials [--data-dir DIR]\nPrint the managed local web login credentials. Treat the output as a secret.\n")
		flags.PrintDefaults()
	}
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("credentials does not accept positional arguments")
	}
	directory, err := localstate.Directory(*dir)
	if err != nil {
		return err
	}
	value, err := localstate.Load(directory)
	if err != nil {
		return err
	}
	return json.NewEncoder(out).Encode(map[string]string{"username": value.Username, "password": value.Password})
}
