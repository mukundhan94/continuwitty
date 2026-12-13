package main

import (
	"context"
	"engram/internal/cli"
	"fmt"
	"os"
	"os/signal"
	"syscall"
)

var version = "dev"

func main() {
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	if err := cli.Run(ctx, os.Args[1:], os.Stdin, os.Stdout, os.Stderr, os.Getenv, version); err != nil {
		fmt.Fprintln(os.Stderr, "continuwitty:", err)
		os.Exit(1)
	}
}
