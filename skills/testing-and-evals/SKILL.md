---
name: testing-and-evals
description: Use this skill when adding tests, extending eval scenarios, and validating memory quality regressions.
---

# Testing and Evals

## Use This Skill When
- Adding new behavior in API, repositories, providers, MCP, or UI.
- Extending memory quality and continuity validation.

## Test Strategy
- Unit tests for deterministic logic.
- Integration tests for API + DB + auth/visibility behavior.
- Ingestion tests for text/file intake, chunk persistence, and blended retrieval responses.
- Lifecycle-policy tests for autosave cadence, retention pruning, and timeline event behavior.
- Project-default contract tests for write flows that omit `project_id` (REST + MCP), including `resolved_project_id`/`used_default_project` assertions.
- Soft-delete contract tests for session/engram/collection delete + restore paths and default list filtering (`include_deleted` behavior).
- Collection-boundary tests for add/remove/update/delete behavior and cross-project engram move auto-detach semantics.
- Eval harness tests for recall, temporal correctness, abstention.
- Add chat continuity eval scenarios when chat logic changes.
- For MCP contract changes, include:
  - transport and JSON-RPC envelope coverage in `internal/api/mcp_stream_test.go` and route wiring in `internal/api/mcp_router_test.go`.
  - compatibility and tool contract coverage in `internal/mcp/compatibility_service_test.go` and the affected tool's tests.
  - typed client parser/transport coverage in `web/src/api/mcpClient.test.ts`.

## Required Commands
- `make check` once per change set includes instruction integrity, lint, formatting checks, backend tests, and EvalOps. Repeat affected checks after changes or failures, not as duplicate prerequisites.
- Use the surface-specific gates in `AGENT.md` (including `make web-check` for web changes).
- `make client-test` when client build or agent configuration behavior changes.
- `make check` and `make test-unit` are DB-free. Postgres-backed tests carry the `integration` build tag (`*_integration_test.go`) and run only via `make test-integration`, which uses `CONTINUWITTY_INVITATION_TEST_DATABASE_URL` when set or starts a disposable `pgvector/pgvector:pg16` container. They fail, not skip, without a database. CI runs them in the Go Integration Tests job.
- Obtain explicit approval before paid provider or model evaluations. Report required live checks as pending until run.
- `make acceptance-test-mock` when admin memory, MCP organization tools, or export/import memory management flows change.

## Regression Rule
Every bug fix gets at least one test that fails before and passes after the fix.
