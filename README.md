# Engram Vault (Local-First MVP)

Long LLM research runs produce valuable context that disappears between sessions. Engram Vault turns that context into durable, queryable "memory engrams" with full provenance so nothing is lost.

## macOS CLI

Install the development build from the public [Homebrew tap](https://github.com/mukundhan94/homebrew-continuwitty):

```bash
brew tap mukundhan94/continuwitty
brew install --HEAD mukundhan94/continuwitty/continuwitty
continuwitty serve
```

One command starts a private native Postgres database, API/MCP, and bundled web UI.
No Docker is required. Open http://127.0.0.1:8000/app/workspace and run
`continuwitty credentials` for the generated login. `token` and `integrate` commands
connect Claude Code, Codex, Copilot CLI, and VS Code. Every command has `--help`.

For source builds: `brew install postgresql@17 pgvector`, then `make cli-install`.
See [CLI setup](docs/local-cli.md) for tokens, agent integration, data storage,
Homebrew services, and current limitations.

For a shared server, see [team deployment](docs/team-deployment.md) for HTTPS,
persistent Postgres, remote token connections, and backup/recovery.

## Quick Start

Preferred local run mode (single terminal, starts DB + API + Web)

```bash
cp .env.example .env
make dev                 # starts DB + API + web in one terminal
```

Optional split-terminal mode

```bash
make api
make web
```

Use `make stack-up` as an occasional debugging mode when you specifically need the full containerized stack.

Open [localhost:5173](http://localhost:5173) (React chat) or [localhost:8000/healthz](http://localhost:8000/healthz) (API health).

Default credentials: `admin` / `admin123`

Prerequisites: Docker, Go 1.25+, Node 18+. See [docs/env-reference.md](docs/env-reference.md) for all env vars.

## Documentation

| Guide | Covers |
|-------|--------|
| [Plan.md](Plan.md) | Canonical roadmap and phase status |
| [AGENT.md](AGENT.md) | Contribution and maintenance contract |
| [migration/checkpoints/checkpoint.md](migration/checkpoints/checkpoint.md) | Milestone tracking and phase progress |
| [migration/migrate.md](migration/migrate.md) | Go migration plan and completion checklist |
| [todo.md](todo.md) | Forward-looking work items |
| [docs/api-reference.md](docs/api-reference.md) | REST endpoints, request/response schemas |
| [docs/mcp-guide.md](docs/mcp-guide.md) | MCP transport, auth, tools, hosted-user onboarding, and typed clients |
| [docs/claude-code-skill.md](docs/claude-code-skill.md) | Install and evaluate the Claude Code memory skill |
| [Remote macOS client](docs/client-cli.md) | Client edition, token import, and distribution status. |
| [docs/remote-onboarding-plan.md](docs/remote-onboarding-plan.md) | Home dashboard, personal tokens, remote setup, and client roadmap |
| [docs/testing-guide.md](docs/testing-guide.md) | Test suites, acceptance tests, eval harness |
| [docs/evalops-governance-v1.md](docs/evalops-governance-v1.md) | Phase 23 EvalOps governance contract and delta-gate operations |
| [docs/user-workflows.md](docs/user-workflows.md) | Docker stack, local validation, admin runbook, CLI |
| [docs/env-reference.md](docs/env-reference.md) | Environment variables and configuration |
| [docs/implementation-log.md](docs/implementation-log.md) | Detailed per-phase implementation history |
| [docs/architecture-playbook.md](docs/architecture-playbook.md) | Architecture diagrams and multi-model runbooks |
| [docs/mcp-client-integrations.md](docs/mcp-client-integrations.md) | LibreChat, Copilot, and Codex MCP config |
| [docs/go-migration-test-matrix.md](docs/go-migration-test-matrix.md) | Go migration parity gate mapping |
| [docs/go-rollout-playbook.md](docs/go-rollout-playbook.md) | Staged Go traffic rollout + rollback criteria |
| [docs/release-checklist-v1.md](docs/release-checklist-v1.md) | Versioned release checklist and required gates |
| [docs/release-rollback-runbook-v1.md](docs/release-rollback-runbook-v1.md) | Versioned rollback procedure for incidents |

## Architecture

```text
+---------------------------+         +-------------------------------+
| Research Agent / User     |         | React Chat Workbench          |
| (chat + ingest workflows) |         | (session + engram management) |
+-------------+-------------+         +---------------+---------------+
              |                                         |
              | REST API + MCP (JSON-RPC/SSE)           |
              v                                         v
       +-------------------------------------------------------+
       | Go Engram Vault API                                   |
       | - Provider adapters (OpenAI, Anthropic, Bedrock)      |
       | - Context assembly (engrams + document chunks)        |
       | - Embedding, retrieval, reranking                     |
       | - Memory lifecycle + admin management                 |
       +---------------------------+---------------------------+
                                   |
                                   | SQL + pgvector
                                   v
                    +-------------------------------------+
                    | Postgres + pgvector (local Docker)  |
                    +-------------------------------------+
```

## Data Flow

1. Capture run output (summary, decisions, claims, assumptions, questions).
2. Attach provenance (source URLs, timestamps, snippets).
3. Persist as `MemoryEngram` with retrieval embedding.
4. Query by semantic intent + metadata filters.
5. Build a compact rehydration bundle for future LLM sessions.

## Current Status

Phases 0-19, 21-23, and 29-34 implemented; Phase 20 is in progress. Go migration checkpoints are complete through CP188. See [migration/checkpoints/checkpoint.md](migration/checkpoints/checkpoint.md) for details.

**Completed:** foundation, schema, retrieval, durability, chat continuity, providers (OpenAI/Anthropic/Bedrock), MCP stream, React UI, acceptance testing, theme/UX, MCP developer experience, document ingestion (RAG), memory lifecycle, auto-metadata enrichment, MCP tokens, enterprise memory management.

**Current focus:** Phase 20 security closeout, then Phase 24 engram-link graph foundations.

## Repository Layout

```text
engram/
  README.md          # this file
  AGENT.md           # contribution contract
  Plan.md            # roadmap
  migration/         # migration plan + checkpoints
  todo.md            # work items
  Makefile           # dev commands (make help)
  docker-compose.yml # local stack
  .env.example       # env template
  docs/              # guides (see table above)
  agents/            # agent definitions (sentinel)
  skills/            # workflow skills for AI agents
  cmd/api/           # Go API entrypoint
  internal/          # Go backend packages
  db/init/           # schema SQL
  web/               # React frontend (Vite/TS)
    src/components/library/ # Default memory workspace and task-specific pages
    src/             # components, API clients, styles
  acceptance-tests/  # Playwright-BDD features
```

## Agents & Skills

Agent definitions: `agents/sentinel.md` (full-codebase code health sweep).

Skills (under `skills/`): engram-lifecycle, chat-rag-operator, mcp-http-stream-tools, mcp-token-authz, provider-openai, provider-anthropic, provider-bedrock, schema-migrations-and-backfill, testing-and-evals, release-and-maintenance, domain-module-layout, react-chat-ui-operator, frontend-style-system, dockerized-acceptance-testing, document-ingestion-rag, memory-lifecycle-policies, engram-auto-metadata-enrichment, codescene.

Skills are accessible to Claude Code (`.claude/` symlinks), OpenAI Codex (`AGENTS.md`), and GitHub Copilot (`.github/copilot-instructions.md`).

## Key Commands

```bash
make help          # list all targets
make dev           # DB + API + web (single terminal)
make test          # backend tests
make eval          # eval suite + delta regression gate
make lint          # go vet
make web-check     # frontend tests
make acceptance-test-mock   # acceptance tests (dockerized)
make stack-up      # full containerized stack
make stack-down    # tear down
make stack-smoke   # db + api container smoke check
make release-gate  # deterministic release candidate gate
```

## Success Checklist

- [x] Save a full research result as an engram in one API call
- [x] Each claim has URL + snippet + timestamp provenance
- [x] Retrieve engrams by semantic query + metadata filters
- [x] Generate LLM-ready rehydration bundles
- [x] Resume checkpointed agent runs by `thread_id`
- [x] Local UI login workflow for testing endpoints
- [x] Inspect stored provenance sources via API/UI
- [x] Multi-user auth with role-based access controls
- [x] EvalOps suite with continuity/citation-trust/memory-drift delta gates
- [x] CLI upload/search/rehydrate from terminal
- [x] Reranking and citation-packing for retrieval quality
- [x] Background consolidation maintenance jobs
- [x] Login rate limits and audit event logging
- [x] MCP JSON-RPC/SSE with chat/engram/user tools
- [x] Multi-provider chat (OpenAI, Anthropic, Bedrock)
- [x] Document ingestion with session-level pinning
- [x] Memory lifecycle policies (autosave, retention, timeline)
- [x] Auto-metadata enrichment across all engram create paths
- [x] MCP personal access tokens with scoped authorization
- [x] Enterprise memory management (projects, collections, admin)
- [ ] Cross-provider engram reuse validation
