//go:build client

package cli

import (
	"bytes"
	"context"
	"strings"
	"testing"
)

func TestClientCommandsHaveHelp(t *testing.T) {
	for _, args := range [][]string{{"--help"}, {"mcp", "--help"}, {"integrate", "--help"}, {"integrate", "verify", "--help"}, {"token", "--help"}, {"token", "import", "--help"}, {"help", "token", "import"}} {
		var output bytes.Buffer
		err := Run(context.Background(), args, strings.NewReader(""), &output, &output, func(string) string { return "" }, "test")
		if err != nil || !strings.Contains(output.String(), "Usage") {
			t.Fatalf("help failed for %v: %v", args, err)
		}
	}
}

func TestClientRefusesHostCommands(t *testing.T) {
	for _, args := range [][]string{{"serve"}, {"memory"}, {"menubar"}, {"credentials"}, {"token", "create"}, {"token", "list"}, {"token", "revoke"}} {
		var output bytes.Buffer
		err := Run(context.Background(), args, strings.NewReader(""), &output, &output, func(string) string { return "" }, "test")
		if err == nil || output.Len() != 0 {
			t.Fatalf("host command accepted: %v", args)
		}
	}
}
