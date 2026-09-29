// Package mcptokenformat parses bearer token syntax without server dependencies.
package mcptokenformat

import (
	"engram/internal/models"
	"github.com/google/uuid"
	"strings"
)

// ParsePlaintextToken splits an MCP token into identifier and secret.
func ParsePlaintextToken(raw string) (uuid.UUID, string, error) {
	text := strings.TrimSpace(raw)
	prefix := models.MCPTokenPrefix + "_"
	if !strings.HasPrefix(text, prefix) {
		return uuid.UUID{}, "", errTokenPrefixMismatch
	}

	payload := strings.TrimPrefix(text, prefix)
	parts := strings.SplitN(payload, "_", 2)
	if len(parts) != 2 {
		return uuid.UUID{}, "", errTokenPayloadFormatMismatch
	}

	tokenIDHex := parts[0]
	tokenSecret := parts[1]
	if len(tokenIDHex) != 32 {
		return uuid.UUID{}, "", errTokenIdentifierLengthMismatch
	}
	tokenID, err := uuid.Parse(tokenIDHex)
	if err != nil {
		return uuid.UUID{}, "", errTokenIdentifierInvalid
	}
	if strings.TrimSpace(tokenSecret) == "" {
		return uuid.UUID{}, "", errTokenSecretMissing
	}
	return tokenID, tokenSecret, nil
}
