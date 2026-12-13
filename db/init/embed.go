package schema

import _ "embed"

// SQL is the canonical bootstrap schema, bundled for standalone installations.
//
//go:embed 001_schema.sql
var SQL []byte
