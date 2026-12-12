# Engram Vault - Testing Guide

> Testing reference for backend, frontend, and acceptance suites.
> See [AGENT.md](../AGENT.md) section 9 for testing policy.

---

## Quick Commands

```bash
make test              # Run DB-free Go backend tests (excludes the integration tag)
make test-unit         # Same DB-free Go suite
make test-integration  # Integration-tagged Postgres tests only, against disposable pgvector
make eval              # Run EvalOps suite + delta regression gate
make eval-report       # Refresh eval artifacts without enforcing delta gate
make lint              # go vet
make format-check      # Go formatting verification
make instruction-check # Contributor metadata, references, catalog, and discovery links
make check             # instruction-check + lint + format-check + tests + eval gate
make web-check         # frontend lint + test + build
make stack-smoke       # containerized db+api smoke check
make release-gate      # deterministic release candidate gate
make release-live-provider-gate # optional live-provider release gate
```

---

## Instruction Integrity

`make instruction-check` runs `cmd/checkinstructions`. The checker reads local
files without starting agents, calling models, or accessing the network. Go may
need an initial module download to build it. Its regression tests run in the
normal Go suite. It validates:

- Contributor skill YAML: required string metadata, directory/name agreement,
  optional argument-hint string and invocation booleans. Unknown fields are
  allowed so client-specific metadata is preserved.
- Canonical skill catalog entries and the three discovery links resolving to
  shared `skills/` and `agents/` directories.
- The two explicit Claude imports.
- Literal repository path references in inline code and local Markdown links
  in the root instruction files, `agents/*.md`, and `skills/*/SKILL.md`.
- Literal `make` targets against the root Makefile.

This is a bounded repository convention checker, not a full Markdown or Make
parser. It skips path patterns/placeholders and external links. Make arguments
starting with flags, variables, or placeholders end target checking. It does
not validate symbol names, model compliance, or installed-client discovery.
See [client discovery checks](agent-discovery.md) for the latter.

## Checked-in CI Gates

| Existing job | Local gate used by CI | Coverage |
| --- | --- | --- |
| Go Unit Tests | `make check` | Instruction integrity, vet, formatting, Go tests, deterministic EvalOps and delta gate. |
| Web Unit Tests | `make web-check` | Lint, frontend tests, TypeScript compilation and production build. |
| Acceptance Tests | `make acceptance-test-mock-docker` | Containerized mock acceptance suite against the shipped image (`deploy/team/Dockerfile`, embedded web UI). |
| Release Smoke (Compose Profile) | `make release-smoke-docker` | Health, version, metrics and embedded web UI probes against the shipped image. |
| macOS remote-client | `make client-test` and `make client-package` | Client race/dependency checks and both architecture packages. |
| macOS native-cli | Existing native lifecycle, menu bar, build, and smoke steps | Native CLI and embedded server checks. |

The `security` workflow (`.github/workflows/security.yml`) adds three jobs:

| Job | What it runs | Blocking |
| --- | --- | --- |
| Go Vulnerability Report | `govulncheck ./...` (pinned v1.7.0) with the `go.mod` toolchain | No: reachable findings become a warning and the full report goes to the job summary; tool errors fail the job. |
| Web Dependency Audit | `npm audit --omit=dev` in `web/` | Only on critical advisories (one audit run); the full report goes to the job summary. |
| Secret Scan (Changed Commits) | gitleaks 8.30.1 over the pull request's commits (`base..head`), or the pushed range on `main` | Yes. History before the range is not scanned; scan policy comes from the target branch. |

The secret scan uses the default gitleaks rules and ignores `gitleaks:allow`
comments. Its policy files (`.gitleaks.toml`, `.gitleaksignore`) are read from
the target branch, so a change to them takes effect only after it merges.
`.gitleaksignore` lists commit-bound fingerprints for verified fake test
fixtures only; add one only after confirming the value is not a real secret.
Run the same scan locally with
`gitleaks git . --ignore-gitleaks-allow --log-opts="origin/main..HEAD" --redact`.
Locally, gitleaks reads the policy files from your checkout, so the result
matches CI only while they are unchanged from `origin/main`.

Job names are retained for existing status-check consumers. Hosted execution
and branch protection must be checked after an approved push; local checks do
not establish that a workflow ran on GitHub.

The release-live-provider job remains explicitly disabled.
The dispatch input does not enable the disabled live-provider job. CodeScene
remains a local pre-commit check, not an enforced CI job. Required credentials
and approval must be arranged before enabling a paid provider gate.

Postgres-backed tests carry the `integration` build tag, so `make test`,
`make test-unit`, and `make check` never run them. `make test-integration` runs
only the tagged tests: it uses `CONTINUWITTY_INVITATION_TEST_DATABASE_URL` when set,
otherwise starts a disposable `pgvector/pgvector:pg16` container and removes it
afterwards. The tests fail rather than skip without a database. Point the variable
only at a disposable database: the tests modify users and leave fixtures behind.
CI runs the target in the Go Integration Tests job against a pgvector service
container. To run one test directly:

```sh
go test -tags integration ./internal/repository -run '^TestInvitationDatabase' -count=1 -v
```

Native Postgres lifecycle tests in the macOS workflow do not establish
invitation transaction coverage.

## Backend Test Suite

Go backend tests live under:

- `cmd/**/*_test.go`
- `internal/**/*_test.go`

Primary gate:

```bash
go test ./... -count=1
```

Notes:

- Repository semantics are primarily covered under `internal/repository`.
- API/auth/router behavior is primarily covered under `internal/api`.
- MCP transport and compatibility behavior is primarily covered under `internal/mcp`.

---

## EvalOps Suite (Phase 23)

Deterministic suite dimensions:

- continuity
- citation_trust
- memory_drift
- graph_trace

Primary commands:

```bash
make eval
make eval-report
```

Artifacts:

- `data/evals/latest.json`
- `data/evals/history.jsonl`
- `data/evals/trend-report.md`

Baseline:

- `evals/baselines/eval-suite-v1.json`

---

## Frontend Test Suite

Tests live under `web/src/**/*.test.ts(x)`.

Primary gate:

```bash
make web-check
```

---

## Acceptance Tests (Playwright-BDD)

### Local Runner

```bash
make acceptance-sync
make acceptance-bddgen
make acceptance-typecheck
make acceptance-test
make acceptance-test-mock
```

### Dockerized Runner

```bash
make acceptance-test-docker
make acceptance-test-mock-docker
```

### Live Provider Runners

```bash
make acceptance-test-bedrock-live
make acceptance-test-bedrock-live-docker
make acceptance-test-triage-live
make acceptance-test-triage-live-docker
```

Notes:

- Default execution filters to `not @bedrock-live` for deterministic local runs.
- `make acceptance-bddgen` regenerates Playwright specs from `.feature` files.
- Failure screenshots are persisted to `acceptance-tests/artifacts/`.
- Generated specs are written to `acceptance-tests/.features-gen/`.

---

## Release Gates

Deterministic release gate (required):

```bash
make release-gate
```

Optional live-provider gate (release candidates):

```bash
make release-live-provider-gate
```

For full process details, see:

- [release-checklist-v1.md](release-checklist-v1.md)
- [release-rollback-runbook-v1.md](release-rollback-runbook-v1.md)
