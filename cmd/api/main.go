package main

import (
	"context"
	"engram/internal/config"
	"engram/internal/server"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
)

func main() {
	logger := slog.New(slog.NewTextHandler(os.Stderr, nil))
	settings, err := config.LoadSettings()
	if err != nil {
		logger.Error("configuration", "error", err)
		os.Exit(1)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := server.Run(ctx, settings, logger, server.Options{}); err != nil {
		logger.Error("server", "error", err)
		os.Exit(1)
	}
}
