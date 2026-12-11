# Engram Vault - Project Checkpoints

> **Frozen historical record (archived 2026-12-11).** Not maintained. The current backlog is [todo.md](../../../../todo.md); completed work is recorded in [docs/implementation-log.md](../../../implementation-log.md).

> Milestone tracking and phase progress.
> See [Plan.md](../../Plan.md) for full roadmap. See [todo.md](../../../../todo.md) for pending work. See [refactor.md](../../refactor.md) for refactoring checkpoints.

---

## Local CLI checkpoint (2026-09-26)

- Shared runtime extracted to `internal/server`; existing `cmd/api` remains usable.
- Added CLI server with embedded UI/schema, local state directory, loopback default,
  graceful shutdown, and stdio MCP bridge to the authenticated backend.
- Cross-process memory write/read and running outside the checkout verified.
- Validation: backend quality gate, 147 frontend tests, 28 Docker acceptance
  scenarios, bundled build, and CLI/runtime race tests passed.
- Postgres is still required; Homebrew publishing and autonomous task coordination remain pending.

## Current State Summary

- **Phases 0-15 completed:** foundation, schema/storage, retrieval/rehydration, durability, chat continuity, providers, MCP, UI, acceptance, theme/UX hardening.
- **Phase 16 completed:** MCP developer tooling and typed clients (compatibility surface, typed clients, and CLI smoke utility complete).
- **Phase 17 completed:** document ingestion and RAG-ready retrieval, including session-level document pinning.
- **Phase 18 completed:** memory lifecycle policies (autosave/retention controls, timeline APIs/UI, and explicit consolidation merge/group semantics).
- **Phase 19 completed:** collaboration + sharing model (project memberships, membership-enforced visibility, share/unshare APIs + MCP tools, and DB-backed audit trail + admin UI controls).
- **Phase 20 completed:** OIDC login/session hardening plus centralized audit sink baseline, callback-state consumption hardening, and expanded OIDC/provider negative-path audit coverage.
- **Phase 21 completed:** observability/reliability foundation with request telemetry middleware, expanded `/api/v1/metrics` health categories (provider failures, stream outcomes, lifecycle traces), and provider fallback/circuit strategy.
- **Phase 22 completed:** release automation and deployment profile hardening with staged CI gates, compose profile matrix (`dev`/`acceptance`/`release-smoke`), and versioned release checklist/rollback runbook.
- **Phase 23 completed:** EvalOps + governance hardening with versioned prompt/tool/eval metadata, deterministic continuity/citation/memory-drift suite (extended in Phase 28 with `graph_trace`), delta regression gates, and historical trend artifacts.
- **Phase 24 completed:** graph foundation with `engram_links`/`engram_link_events`, indexed traversal paths, and repository baseline for create/list/update/archive/traversal.
- **Phase 25 completed:** link REST + MCP operations (`create/list/update/archive/suggest/trace`) and hybrid link suggestion pipeline.
- **Phase 26 completed (backend baseline):** graph-aware chat context assembly with bounded linked recall and trace metadata (`used_engram_link_ids`, `engram_trace_paths`).
- **Phase 27 completed:** web graph traceability UX with linked-recall controls, linked-memory panel (relation/weight/age), and suggestion accept/reject workflow.
- **Phase 28 completed:** temporal decay/reinforcement, graph hygiene recommendation API, graph-trace EvalOps coverage, scheduled hygiene auto-archival execution, and configurable noisy-link suppression controls.
- **Phase 29 completed:** optional deterministic auto-metadata enrichment and MCP conversation-only persistence path.
- **Phase 30 completed:** MCP PAT lifecycle APIs/UI plus scoped bearer authorization for external agents.
- **Phase 31 completed:** project defaults + enterprise memory management + MCP organization (backend/API/MCP/web/tests/docs/skills complete with acceptance mock validation).
- **Phase 32 completed:** `cw>` query protocol + federated linked recall shipped with parser/runtime metadata (`cw_plan_applied`), cross-project traversal/ranking/context packing, and retrieval-audit telemetry (`retrieval_audit`) across REST/MCP send + stream payloads.
- **Phase 33 completed:** portable export/import stash workflow with REST + MCP + web transfer flows, owner/admin authorization, and source-fidelity round-trip coverage.
- **Phase 34 completed:** security audit remediation for production-safe config defaults, distributed login/MCP throttling, protected OAuth registration, and security regression coverage.
- **Phase 35 completed:** memory engagement tracking baseline (engram access counters/events, chat success-path access recording hooks, and non-blocking telemetry failure handling).
- **Phase 36 completed:** explicit feedback loop shipped (storage, API/MCP feedback submission, rerank feedback signal integration) with calibrated engagement/freshness weighting and latency benchmark notes.
- **Phase 37 completed:** freshness maintenance plus consolidation schema/repository/admin-API/MCP parity shipped (refresh/list/action API + MCP tools + tests), with deterministic acceptance + precision/recall benchmark coverage for grouping criteria.
- **Phase 38 completed:** contradiction warning baseline, contradiction-alert persistence/review workflows, and warning-quality benchmark coverage are shipped (trace metadata + chat/send/stream/MCP warning parity, contradiction-alert storage + refresh/list/resolve repository workflows, admin/API/MCP maintenance routes, and deterministic precision/recall acceptance coverage enabled in default `@mock` runs).
- **Phase 39 completed:** temporal query + cost-aware context assembly shipped with engagement filters (`access_count_min`, `freshness_score_min`), recall/timeline windows (`last_accessed_after/before`, `freshness_computed_after/before`), trace-aware constraints (`relation_type`, `trace_depth`), and bounded `context_token_budget` controls across REST/MCP chat send paths with retrieval-audit budget diagnostics (`context_token_budget`, `context_token_estimate`, `context_token_truncated`).
- **Phase 40 completed:** autonomous memory suggestions now include schema/model/repository foundations, admin REST + MCP curation maintenance parity (`engram.curation_refresh_links`, `engram.curation_list`, `engram.curation_action`), deterministic generation hooks from consolidation/contradiction refresh workflows plus scheduled and on-demand link-hygiene link-suggestion persistence, `status=applied` downstream orchestration for consolidation/contradiction/link payloads, mock acceptance coverage for curation generation/action flows, and benchmark baselines for curation action/sync latency.
- **Phase 41 completed:** explicit feedback enrichment now supports optional `relevance_score`, optional `session_id`, and optional `integration_depth` attribution across REST/MCP feedback submission with persisted `feedback_count` and `avg_relevance_feedback` aggregate tracking.
- **Phase 42 completed:** session-authority scoring baseline shipped with bounded `source_session_quality_score` schema/indexing, authority-aware rerank integration, and deterministic feedback-driven authority calibration on relevance-scored feedback events.
- **Phase 43 completed:** authority-aware query filtering now supports `source_session_quality_min` across REST/MCP/repository contracts with validation and catalog metadata parity.
- **Phases 44-78 completed:** authority fallback transparency shipped (`source_session_quality_score` in query responses) and query quality controls now include `avg_relevance_feedback_min`, `avg_relevance_feedback_max`, `contradiction_count_min`, `contradiction_count_max`, `contradiction_feedback_ratio_min`, `contradiction_feedback_ratio_max`, `feedback_count_min`, `feedback_count_max`, `useful_count_min`, `useful_count_max`, `access_count_max`, `freshness_score_max`, `source_session_quality_max`, `useful_feedback_ratio_min`, `useful_feedback_ratio_max`, `distance_min`, `distance_max`, `dense_score_min`, `dense_score_max`, `lexical_overlap_score_min`, `lexical_overlap_score_max`, `feedback_signal_score_min`, `feedback_signal_score_max`, `engagement_signal_score_min`, `engagement_signal_score_max`, `freshness_signal_score_min`, `freshness_signal_score_max`, `authority_signal_score_min`, `authority_signal_score_max`, `composite_rank_score_min`, and `composite_rank_score_max` filters plus result diagnostics for `feedback_count`, `contradiction_count`, `contradiction_feedback_ratio`, `access_count`, `freshness_score`, `useful_count`, `avg_relevance_feedback`, `useful_feedback_ratio`, composite/component rerank scores (`composite_rank_score`, `dense_score`, `lexical_overlap_score`, `feedback_signal_score`, `engagement_signal_score`, `freshness_signal_score`, `authority_signal_score`), explicit `rank_position`, repository score-band filter hardening coverage, operationalized benchmark runs/artifacts, and optional workflow-dispatched CI benchmark execution with artifact upload, with explicit cross-surface min/max range-coherence validation.
- **Technical debt follow-ups completed (2026-03-01):** OIDC rollout validation now includes centralized audit-sink regression coverage for callback failure events, and cross-provider engram reuse validation now has explicit chat fallback coverage asserting identical engram-context reuse and provenance metadata across provider/model switches.
- **UI polish follow-up completed (2026-03-04):** marketing/workspace UX refresh refined tokenized gradients/radii, flow-loop animation timing, favicon delivery, and light-theme palette contrast to reduce excessive brightness while keeping the established visual language.
- **Go migration initiated (2026-02-22):** phased Python/FastAPI → Go migration started with dedicated progress tracker in `checkpoint-go-migration.md` (CP1 complete: module scaffold + config parity tests; CP2 complete: DB bootstrap/transaction parity tests; CP3 complete: API scaffold + health/version route parity tests; CP4 complete: auth hashing/CSRF parity tests; CP5 complete: user models/repository parity tests; CP6 complete: embeddings local/fallback parity tests; CP7 complete: engram repository helper/query parity tests; CP8 complete: DB read-path parity for `list_engrams`/`query_engrams`; CP9 complete: rehydration/source read-path parity; CP10 complete: engram write-path repository flows; CP11 complete: chat session repository baseline; CP12 complete: project repository baseline; CP13 complete: chat message/session pinning repository continuation; CP14 complete: document repository baseline; CP15 complete: MCP token repository baseline; CP16 complete: OAuth repository baseline; CP17 complete: collection repository baseline; CP18 complete: memory-admin session repository baseline; CP19 complete: memory-admin engram repository baseline; CP20 complete: memory-admin engram update/source-replacement repository parity; CP21 complete: memory-admin service baseline; CP22 complete: memory-admin API route baseline; CP23 complete: dependency-aware memory-admin API integration baseline; CP24 complete: runtime dependency wiring with migration-time actor/project resolver bridges; CP25 complete: context-first admin actor hardening baseline; CP26 complete: session-cookie actor middleware baseline with DB-backed canonicalization; CP27 complete: session login/logout/csrf route baseline with `/api/v1/me`; CP28 complete: session hardening baseline for TTL/issued-at validation and secure cookie attributes; CP29 complete: UI/login parity baseline (`/`, `/login`, `/logout`, `/ui`) on hardened sessions; CP30 complete: login guard + auth audit parity baseline in Go runtime/UI flow; CP31 complete: distributed limiter parity baseline with `rate_limit_state` store wiring and local fallback hardening; CP32 complete: UI/admin auth integration hardening with `/ui/admin` role-gating parity and auth/session code-health uplift; CP33 complete: role-aware `/api/v1/users` API parity + auth/session route health uplift; CP34 complete: session-auth engram route parity (`/api/v1/engrams*`) with strict >9.5 code-health gate; CP35 complete: non-checkpoint code-health uplift for `internal/auth/session.go` from 9.38 to 9.68; CP36 complete: non-checkpoint code-health uplift for `internal/repository/user.go` from 9.38 to 10.0; CP37 complete: non-checkpoint code-health uplift for `internal/embeddings/service.go` from 9.09 to 9.68; CP38 complete: non-checkpoint code-health uplift for `internal/repository/oauth.go` from 9.38 to 10.0; CP39 complete: non-checkpoint code-health uplift for `internal/repository/chat_test.go` from 9.09 to 10.0; CP40 complete: non-checkpoint code-health uplift for `internal/repository/chat.go` from 9.02 to 9.68; CP41 complete: non-checkpoint code-health uplift for `internal/repository/oauth_test.go` from 9.38 to 10.0; CP42 complete: non-checkpoint code-health uplift for `internal/repository/collection_test.go` from 9.09 to 10.0; CP43 complete: non-checkpoint code-health uplift for `internal/repository/document_test.go` from 8.72 to 9.68; CP44 complete: non-checkpoint code-health uplift for `internal/repository/document.go` from 8.81 to 9.68; CP45 complete: non-checkpoint code-health uplift for `internal/repository/chat_pinning.go` from 8.81 to 9.68; CP46 complete: non-checkpoint code-health uplift for `internal/repository/engram_write_test.go` from 9.26 to 10.0; CP47 complete: non-checkpoint code-health uplift for `internal/repository/admin_engram_update_test.go` from 9.25 to 10.0; CP48 complete: non-checkpoint code-health uplift for `internal/repository/admin_engram_test.go` from 9.38 to 10.0; CP49 complete: non-checkpoint code-health uplift for `internal/admin/service_test.go` from 9.38 to 10.0; CP50 complete: non-checkpoint code-health uplift for `internal/admin/service.go` from 8.54 to 9.68; CP51 complete: non-checkpoint code-health uplift for `internal/repository/chat_pinning_test.go` from 9.38 to 9.51).
- **Go migration current checkpoint (2026-03-01):** CP189 completed in `checkpoint-go-migration.md` with Phase 22 release automation closure (CI backend/web/acceptance/release-smoke gates, optional workflow-dispatched live-provider release gate, compose profile matrix, and versioned release checklist/rollback docs) validated with compose config checks plus `go test ./...`.

---

## Active Phase Progress

### Phase 20 Progress Tracker

- [x] Added optional OIDC login/session mapping (`/login/oidc`, `/login/oidc/callback`) with verified ID-token flow in Go runtime.
- [x] Added OIDC runtime config validation + redaction behavior (`OIDC_*` settings).
- [x] Added/updated tests for OIDC login start/callback routes and config validation.
- [x] Added centralized audit sink strategy and implementation path beyond JSONL/stdout baseline.
- [x] Extend security regression and acceptance coverage for OIDC/provider negative paths.

#### Phase 20 Implemented So Far

1. OIDC runtime provider module with discovery, auth URL generation, code exchange, ID-token validation, nonce enforcement, and claim-to-username mapping.
2. Session UI OIDC routes with pending state/nonce storage in signed session cookies and final session-authenticated login mapping.
3. Config and env updates for `OIDC_ENABLED`, issuer/client/redirect/scopes/username-claim controls with validation/redaction coverage.
4. Audit runtime supports optional centralized sink delivery with `AUDIT_SINK_URL`, `AUDIT_SINK_AUTH_TOKEN`, `AUDIT_SINK_REQUIRED`, and `AUDIT_SINK_TIMEOUT_SECONDS`.
5. Route and config test coverage for OIDC happy-path + not-enabled behavior, plus audit sink validation and delivery semantics.
6. OIDC callback hardening now consumes pending nonce/state on validated callback attempts and records explicit failure audits for provider verification and identity-to-user mapping failures.

### Phase 21 Progress Tracker

- [x] Added structured request telemetry middleware with per-request domain/route/status/duration logging.
- [x] Added process-local in-memory request metrics recorder and `/api/v1/metrics` route.
- [x] Added router/middleware tests for metrics aggregation and route pattern tracking.
- [x] Add stream-health and provider-failure category metrics.
- [x] Add trace hooks for chat/session/message lifecycle.
- [x] Add provider fallback/circuit-breaker strategy and regression coverage.

### Phase 23 Progress Tracker

- [x] Added deterministic EvalOps suite for `continuity`, `citation_trust`, and `memory_drift`.
- [x] Added governance version metadata in chat responses, stream payloads, MCP initialize policy, and version endpoint.
- [x] Added baseline + previous-run delta regression gate for eval scores.
- [x] Added run history persistence and markdown trend reporting.
- [x] Integrated eval gate into `make check`, `make release-gate`, and CI Go backend checks.
- [x] Extended EvalOps in Phase 28 with `graph_trace` dimension coverage while preserving v1 governance contracts.

### Phase 24 Progress Tracker

- [x] Added `engram_links` table with lifecycle metadata and guardrail constraints.
- [x] Added optional `engram_link_events` table for link lifecycle/audit transitions.
- [x] Added project/source/target/status/relation/recency indexes for graph retrieval paths.
- [x] Added repository baseline methods for create/list/update/archive and depth-limited traversal.
- [x] Added visibility-safe traversal/list filters and score-aware ordering.
- [x] Complete runtime integration proof and phase closeout docs.

### Phase 25 Progress Tracker

- [x] Added session-auth REST link routes (`create/list/update/archive/suggest/trace`).
- [x] Added MCP link tools (`engram.link_*`, `engram.trace_path`) with token-policy project scoping.
- [x] Added hybrid suggestion service (semantic + source overlap + lexical continuity + recency).
- [x] Added regression coverage for REST, MCP dispatch, repository access, and runtime wiring.

### Phase 26 Progress Tracker

- [x] Added graph-aware recall in chat context assembler (default depth `1`, bounded traversal).
- [x] Added configurable recall controls: `link_recall_enabled`, `link_recall_depth`, `link_recall_max_neighbors`.
- [x] Added linked-context response metadata: `used_engram_link_ids`, `engram_trace_paths`.
- [x] Added REST + MCP send-message override support for link-recall controls.
- [x] Added unit/integration coverage and CodeScene-safe refactors for new graph recall paths.

### Phase 27 Progress Tracker

- [x] Added chat-composer linked-recall controls (enable toggle, depth, max neighbors).
- [x] Added transcript traceability strip from `used_engram_link_ids` + `engram_trace_paths`.
- [x] Added web API/client/hook typing and state propagation for linked trace metadata in send/stream flows.
- [x] Added linked engram relationship panel with relation type, weight, and age.
- [x] Added link suggestion accept/reject workflow in the web UI.
- [x] Added richer "this answer used" explainability chain unifying links and citations.

### Phase 28 Progress Tracker

- [x] Added temporal decay to effective link-quality scoring in graph-aware context assembly.
- [x] Added successful-session link reinforcement (`temporal_weight` boost + `last_reinforced_at` updates).
- [x] Added suggested-link promotion to `active` when reinforced through successful usage.
- [x] Added graph hygiene recommendation engine + route (`/api/v1/engrams/{engram_id}/links/hygiene`) for duplicate/conflict/stale-low-value detection.
- [x] Added graph-focused eval coverage (`trace correctness`, `relevance impact`, `drift tolerance`) via `graph_trace` fixtures and checks (`used_engram_link_count`, `required_trace_targets`).
- [x] Added scheduled hygiene execution/auto-archival policy around recommendation outputs (per-source cadence with stale-low-value recommendation archival on successful reinforcement paths).
- [x] Added configurable noisy-link suppression thresholds (policy defaults + bounded request overrides) with chat context suppression filtering.

### Phase 31 Progress Tracker

- [x] `Plan.md` updated with Phase 31 status and near-term execution order.
- [x] Added first-class `projects` table and per-user default project persistence.
- [x] Added default-project fallback when `project_id` is missing in engram create paths.
- [x] Added admin memory router (`/api/v1/admin/memory`) for session/engram/collection management.
- [x] Added MCP organization tools for project, engram, collection, and session lifecycle operations.
- [x] Added dedicated admin memory UI page with routing (`/admin/memory`).
- [x] Hardened `/api/v1/engrams*` with authenticated actor-scoped visibility.
- [x] Added backend/web/acceptance tests for Phase 31 behavior.
- [x] Update `AGENT.md` + skills docs and append final phase-closeout validation evidence.
- [x] Validation evidence: `make acceptance-test-mock` (2026-03-01) -> `20 passed`, including `@phase31 @memory-admin` scenarios.

#### Planned Phase 31 User-Facing Areas

- **Project defaults:** set default project once and reuse it when `project_id` is omitted; preserve explicit `project_id` when provided.
- **Memory management page:** separate admin route for listing, editing, moving, deleting, and restoring sessions/engrams; project-bounded collections.
- **MCP organization tools:** agent-driven memory organization from chat/tool calls with scoped authorization.

#### Phase 31 Implemented So Far

1. Schema: `projects` table, `users.default_project_id` FK, soft-delete metadata, `engram_collections`/`engram_collection_items`, idempotent project backfill.
2. Backend: `internal/projects/`, `internal/admin/`, and `internal/api/admin_memory*.go` wired through `cmd/api/main.go`.
3. API: engrams require auth, default-project resolution, `resolved_project_id`/`used_default_project` in responses.
4. MCP: project/engram/collection/session tools with dotted aliases for backward compatibility.
5. Web: routing (`/`, `/admin/memory`), default-project controls, admin page list/filter/edit/move/delete/restore workflows.
6. Tests: backend integration, MCP extensions, web unit/integration, acceptance mock coverage.

### Phase 32 Progress Tracker

- [x] Added `cw>` directive parser and normalized query-plan contract (`internal/chat/query_protocol.go`).
- [x] Integrated parser into runtime preparation so directive prefixes are removed from persisted/context query text.
- [x] Added additive `cw_plan_applied` metadata in chat send/stream payloads and MCP send responses.
- [x] Added parser/runtime tests for directive forms and metadata propagation.
- [x] Added access-aware federated cross-project graph traversal/read baseline in link repository visibility and traversal SQL.
- [x] Added ranking/context-packing fusion tuning for federated traversal candidates with resilient rehydration backfill in retrieval assembly.
- [x] Added blocked-node filtering telemetry/audit signals and cross-project integration coverage.

### Phase 35 Progress Tracker

- [x] Updated roadmap alignment in `Plan.md` with explicit mapping from `docs/memory-improvements.md` into Phases 35-40.
- [x] Added schema baseline for engagement telemetry:
  - `engrams.access_count`, `engrams.last_accessed_at`, `engrams.useful_count`, `engrams.contradiction_count`
  - `engram_access_events` table + access-focused indexes.
- [x] Added repository write path (`RecordEngramAccessEvents`) to append events and update aggregate counters.
- [x] Added chat runtime integration for successful send/stream flows with non-blocking failure behavior:
  - records used engram accesses post-success lifecycle completion.
  - emits lifecycle trace metadata for recorder success/failure.
- [x] Added tests:
  - repository tests for event normalization/persistence and aggregate update invocation.
  - chat service tests for send/stream access recording, dedupe behavior, and side-effect failure isolation.
- [x] Validation:
  - `go test ./...` passed.
  - CodeScene `pre_commit_code_health_safeguard` quality gates passed.
- [x] Code health uplift:
  - refactored active chat service surface into focused helper modules and validated `10.0` scores for all touched chat service code files.
- [x] Added target-state guide:
  - `docs/continuwitty-target-state.md` documents full-phase ContinuWitty value, role workflows, KPI framework, and rollout model.

### Phase 36 Progress Tracker

- [x] Added explicit feedback storage + aggregation:
  - `engram_feedback` table.
  - aggregate updates for `useful_count` and `contradiction_count`.
- [x] Added feedback submission surfaces:
  - REST: `POST /api/v1/engrams/{engram_id}/feedback`.
  - MCP: `engram.feedback` / `engram_feedback`.
- [x] Added feedback-aware retrieval rerank signal.
- [x] Added engagement/freshness weighting calibration and phase latency benchmark notes:
  - composite rerank now includes engagement (`access_count`) and freshness (`freshness_score`) factors with deterministic weights.
  - latency benchmark notes captured in `docs/phase36-relevance-calibration.md`.

### Phase 37 Progress Tracker

- [x] Added schema baseline for freshness maintenance:
  - `engrams.freshness_score`.
  - `engrams.freshness_last_computed_at`.
- [x] Added repository maintenance path:
  - `RefreshEngramFreshnessScores` with half-life decay and optional project scope.
- [x] Added admin API trigger route:
  - `POST /api/v1/admin/memory/engrams/freshness/refresh`.
- [x] Added MCP maintenance trigger tool:
  - `engram.refresh_freshness` / `engram_refresh_freshness` (admin-only).
- [x] Added consolidation suggestion schema/services baseline:
  - `engram_consolidation_suggestions` schema + indexes.
  - repository refresh/list routines for exact-duplicate suggestions.
  - repository/model regression coverage.
- [x] Added admin memory REST consolidation tooling baseline:
  - `POST /api/v1/admin/memory/engrams/consolidation/refresh`.
  - `GET /api/v1/admin/memory/engrams/consolidation/suggestions`.
- [x] Added MCP consolidation tooling parity baseline:
  - `engram.refresh_consolidation` / `engram_refresh_consolidation`.
  - `engram.consolidation_list` / `engram_consolidation_list`.
- [x] Added admin memory REST consolidation action baseline:
  - `POST /api/v1/admin/memory/engrams/consolidation/suggestions/{suggestion_id}/action`.
- [x] Added MCP consolidation action parity:
  - `engram.consolidation_action` / `engram_consolidation_action`.
- [x] Added acceptance/benchmark coverage for grouping criteria:
  - deterministic `@phase37` acceptance scenario for refresh/list/action quality checks.
  - documented precision/recall benchmark fixture and thresholds in `docs/phase37-consolidation-benchmark.md`.

### Phase 38 Progress Tracker

- [x] Added contradiction-trace metadata in link recall assembly:
  - `engram_trace_paths[].has_contradiction`
  - `engram_trace_paths[].contradicting_link_ids`
- [x] Added contradiction warning synthesis in chat context assembly:
  - `contradiction_warnings` with severity guidance (`high`/`medium`/`low`).
- [x] Added send/stream/MCP payload parity for contradiction warnings:
  - chat send response.
  - stream `meta` + `done` payloads.
  - MCP `chat.send_message` response parity adapter.
- [x] Added regression coverage for contradiction warning generation and propagation.
- [x] Added contradiction alert persistence repository baseline:
  - schema + indexes in `engram_contradiction_alerts`.
  - deterministic refresh/list/resolve repository primitives with project scoping.
  - repository/model test coverage for refresh/list/resolve + status parsing.
- [x] Added contradiction review tooling via API/MCP:
  - admin routes for refresh/list/resolve contradiction alerts.
  - MCP tool parity:
    - `engram.refresh_contradictions`
    - `engram.contradiction_list`
    - `engram.contradiction_resolve`
  - regression coverage across admin routes, adapters, MCP parser/dispatch paths.
- [x] Added contradiction warning synthesis latency benchmark baseline:
  - chat benchmark coverage for `buildContradictionWarnings` at 50/200 path workloads.
  - benchmark results + runbook documented in `docs/phase38-contradiction-benchmark.md`.
- [x] Added warning-quality benchmark coverage:
  - deterministic acceptance precision/recall scenario for contradiction refresh/list/resolve flow in `acceptance-tests/features/phase38-contradiction-mock.feature`.
  - contradiction-link create path fixed by aliasing source/target CTE relations in `internal/repository/engram_links.go`, enabling scenario inclusion in default `@mock` suite.

### Phase 39 Progress Tracker

- [x] Added temporal query filters beyond created-at bounds:
  - `access_count_min`
  - `freshness_score_min`
  - repository + MCP parser/catalog/test coverage updated for new filters.
- [x] Added recall/timeline temporal windows:
  - `last_accessed_after` / `last_accessed_before`
  - `freshness_computed_after` / `freshness_computed_before`
  - REST decode validation + MCP parser/catalog parity + repository predicates.
- [x] Added trace-aware query constraints:
  - `relation_type`
  - `trace_depth` (depth-1 trace constraint baseline)
  - REST/MCP parser/catalog parity + repository `engram_links` filter support.
- [x] Added bounded cost-aware context controls in chat send paths:
  - optional `context_token_budget` in REST/MCP send-message payloads.
  - bounded context-section assembly with deterministic estimated-token truncation.
- [x] Added retrieval-audit budget diagnostics:
  - `context_token_budget`
  - `context_token_estimate`
  - `context_token_truncated`
- [x] Added regression coverage for context-budget normalization/truncation and REST/MCP forwarding.
- [x] Add trace-aware temporal filters and expanded contract coverage.
- [x] Expand benchmark coverage for complex temporal/engagement/trace filter combinations.
  - repository benchmark suite now includes:
    - `BenchmarkBuildEngramQueryWhereComplexTemporalEngagementTrace`
    - `BenchmarkBuildEngramQueryWhereComplexFilterMatrix`
  - benchmark artifact: `docs/phase39-query-benchmark.md`.

### Phase 40 Progress Tracker

- [x] Added `memory_curation_suggestions` schema baseline:
  - new table + status/type checks.
  - project/status and session/type indexes.
- [x] Added curation suggestion model contracts:
  - suggestion type/status enums + parse helpers.
  - persisted record payload shape.
- [x] Added repository persistence baseline:
  - `CreateMemoryCurationSuggestion`
  - `ListMemoryCurationSuggestions`
  - `ApplyMemoryCurationSuggestionAction`
- [x] Added repository regression coverage for create/list/action and invalid status paths.
- [x] Added API + MCP routes/tools for memory curation suggestion workflows.
  - REST admin routes:
    - `POST /api/v1/admin/memory/engrams/{engram_id}/links/curation/refresh`
    - `GET /api/v1/admin/memory/engrams/curation/suggestions`
    - `POST /api/v1/admin/memory/engrams/curation/suggestions/{suggestion_id}/action`
  - MCP tools:
    - `engram.curation_refresh_links`
    - `engram.curation_list`
    - `engram.curation_action`
  - Added route/service/dispatch/catalog/token-policy regression coverage.
  - `engram.curation_refresh_links` catalog metadata now exposes optional scoped `project_id` in `tools/list` schema.
- [x] Added deterministic suggestion-generation workflow hooks.
  - consolidation refresh now rebuilds `consolidate` curation suggestions.
  - contradiction refresh now rebuilds `contradiction` curation suggestions.
  - admin link-curation refresh now persists deduped `link` curation suggestions from on-demand hygiene recommendations.
  - scheduled link-hygiene execution now persists `link` curation suggestions for non-auto-archived recommendations.
  - scheduled link-hygiene suggestion persistence dedupes pending rows by payload identity (`link_id`, `target_engram_id`, `suggested_action`).
  - stale `suggested` rows are reset per type/project before regeneration.
- [x] Added curation apply-action orchestration for actionable suggestion types.
  - `status=applied` now dispatches downstream operations before curation status update.
  - `consolidate` payloads trigger consolidation `merged` transitions.
  - `contradiction` payloads trigger contradiction-alert `resolved` transitions.
  - `link` payloads trigger link archival for archive-oriented hygiene actions and `review_relation_conflict`.
  - payload parse failures now return explicit bad-request errors in REST/MCP action flows.
- [x] Added acceptance coverage for curation generation/action quality.
  - deterministic `@phase40 @mock` scenarios validate:
    - curation generation via consolidation + contradiction refresh flows.
    - curation type coverage (`consolidate`, `contradiction`).
    - curation action transitions (`suggested` -> `accepted`, `suggested` -> `applied`) and audit fields.
    - applied-status downstream effects:
      - consolidation suggestion status transitions to `merged`.
      - contradiction alert status transitions to `resolved`.
    - link-hygiene refresh generates actionable `link` suggestions and `status=applied` action succeeds.
    - link-hygiene refresh rejects mismatched scoped `project_id` with explicit bad-request behavior.
- [x] Added scoped project hardening for link-curation refresh.
  - REST + MCP refresh paths now accept optional `project_id`.
  - refresh rejects mismatched scope (`project_id` != source engram project) with explicit bad-request mapping.
- [x] Added benchmark coverage for curation suggestion action latency, applied-side-effect orchestration, and sync scaling.
  - benchmark suite:
    - `BenchmarkActionMemoryCurationSuggestion`
    - `BenchmarkActionMemoryCurationSuggestionAppliedConsolidate`
    - `BenchmarkActionMemoryCurationSuggestionAppliedContradiction`
    - `BenchmarkSyncConsolidationCurationSuggestions50Candidates`
    - `BenchmarkSyncConsolidationCurationSuggestions200Candidates`
  - benchmark artifact: `docs/phase40-curation-benchmark.md`

### Phase 41 Progress Tracker

- [x] Added schema/model support for richer feedback signals:
  - `engrams.feedback_count`.
  - `engrams.avg_relevance_feedback`.
  - `engram_feedback.relevance_score` (optional, 1-5).
  - `engram_feedback.session_id` (optional, FK to `chat_sessions`).
  - `engram_feedback.integration_depth` (optional enum: `mentioned|elaborated|contradicted|ignored`).
- [x] Extended feedback repository write path:
  - feedback events now persist optional `relevance_score`, optional `session_id`, and optional `integration_depth`.
  - engram aggregates now update `feedback_count` and `avg_relevance_feedback` deterministically.
- [x] Added REST + MCP feedback payload parity:
  - REST and MCP feedback requests now accept optional `relevance_score` with `1-5` validation, optional `session_id` UUID, and optional `integration_depth`.
  - MCP `engram.feedback` catalog schema now documents `relevance_score`, `session_id`, and `integration_depth`.
- [x] Added regression coverage:
  - repository tests for relevance score/session/integration-depth persistence + validation and aggregate returns.
  - API route tests for relevance-score/session/integration-depth forwarding and validation.
  - MCP compatibility tests for relevance-score/session/integration-depth forwarding and validation.

### Phase 42 Progress Tracker

- [x] Added schema support for source-session authority scoring:
  - `engrams.source_session_quality_score` (`0.0-1.0`, default `0.5`).
  - idempotent check constraint + `engrams_source_session_quality_idx`.
- [x] Added retrieval authority signal integration:
  - engram query candidate selection now reads `source_session_quality_score`.
  - composite rerank now includes authority weighting.
- [x] Added deterministic feedback-driven authority calibration:
  - feedback write path updates `source_session_quality_score` when `relevance_score` is provided.
- [x] Added regression coverage:
  - rerank unit test for authority signal ordering.
  - query-shape assertion for `source_session_quality_score` selection.
  - feedback SQL regression assertion for authority-score update path.

### Phase 43 Progress Tracker

- [x] Added authority-threshold query contract:
  - `source_session_quality_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `source_session_quality_min` now validates as bounded `0..1`.
- [x] Added repository query predicate support:
  - `COALESCE(source_session_quality_score, 0.5) >= ...` filter path.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `source_session_quality_min`.
  - tool schema now documents `source_session_quality_min`.
- [x] Added regression coverage:
  - REST invalid-filter test and parsed-request assertion for authority filter.
  - repository where-clause/params assertions for authority predicate.
  - MCP parity + validation tests for authority filter handling.

### Phase 44 Progress Tracker

- [x] Added fallback authority calibration for feedback writes:
  - `source_session_quality_score` updates now use normalized `relevance_score` when present.
  - fallback authority mapping now applies from `integration_depth` when `relevance_score` is omitted.
  - feedback-type fallback now applies when both relevance and integration depth are absent.
- [x] Added authority-score visibility in query response contracts:
  - `models.EngramQueryResult` now includes `source_session_quality_score`.
  - repository query result mapping now forwards `source_session_quality_score` to API/MCP callers.
- [x] Added regression coverage:
  - repository authority-signal normalization tests for fallback precedence and bounded mappings.
  - API query route response test asserting serialized `source_session_quality_score`.
  - MCP compatibility parity test including `source_session_quality_score` in returned payloads.

### Phase 45 Progress Tracker

- [x] Added feedback-quality query filter contract:
  - `avg_relevance_feedback_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `avg_relevance_feedback_min` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - `COALESCE(avg_relevance_feedback, 0.5) >= ...` filter path.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `avg_relevance_feedback_min`.
  - tool schema now documents `avg_relevance_feedback_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `avg_relevance_feedback_min`.
  - repository where-clause/params assertions for feedback-quality predicate.
  - MCP parity and validation tests for filter handling.

### Phase 46 Progress Tracker

- [x] Added contradiction-aware query filter contract:
  - `contradiction_count_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `contradiction_count_max` now validates as non-negative.
- [x] Added repository predicate support:
  - `COALESCE(contradiction_count, 0) <= ...` filter path.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `contradiction_count_max`.
  - tool schema now documents `contradiction_count_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `contradiction_count_max`.
  - repository where-clause/params assertions for contradiction predicate.
  - MCP parity and validation tests for contradiction-count filter behavior.

### Phase 47 Progress Tracker

- [x] Added query-result diagnostics contract extension:
  - `feedback_count` on `models.EngramQueryResult`.
  - `contradiction_count` on `models.EngramQueryResult`.
- [x] Added repository query projection parity:
  - query SQL now projects `COALESCE(feedback_count, 0)`.
  - result mapping now forwards both feedback and contradiction counters.
- [x] Added REST/MCP parity coverage:
  - REST query route response test asserts `feedback_count` + `contradiction_count` serialization.
  - MCP compatibility query parity test includes quality counters in returned payloads.
- [x] Added repository regression coverage:
  - query fixture/mapping assertions now verify feedback and contradiction counters on query results.

### Phase 48 Progress Tracker

- [x] Added query-result engagement diagnostics contract extension:
  - `access_count` on `models.EngramQueryResult`.
  - `freshness_score` on `models.EngramQueryResult`.
- [x] Added repository projection/mapping parity:
  - query result mapping now forwards access and freshness values from candidate rows.
- [x] Added REST/MCP parity coverage:
  - REST query route response test asserts `access_count` + `freshness_score` serialization.
  - MCP compatibility query parity test includes engagement diagnostics fields.
- [x] Added repository regression coverage:
  - query fixture/mapping assertions now verify `access_count` and `freshness_score` on returned results.

### Phase 49 Progress Tracker

- [x] Added feedback-volume query filter contract:
  - `feedback_count_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `feedback_count_min` now validates as non-negative.
- [x] Added repository predicate support:
  - `COALESCE(feedback_count, 0) >= ...` filter path.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `feedback_count_min`.
  - tool schema now documents `feedback_count_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `feedback_count_min`.
  - repository where-clause/params assertions for feedback-count predicate.
  - MCP parity and validation tests for feedback-volume filter behavior.

### Phase 50 Progress Tracker

- [x] Added useful-signal query filter contract:
  - `useful_count_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `useful_count_min` now validates as non-negative.
- [x] Added repository predicate support:
  - `COALESCE(useful_count, 0) >= ...` filter path.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `useful_count_min`.
  - tool schema now documents `useful_count_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `useful_count_min`.
  - repository where-clause/params assertions for useful-count predicate.
  - MCP parity and validation tests for useful-signal filter behavior.

### Phase 51 Progress Tracker

- [x] Added useful-ratio query filter contract:
  - `useful_feedback_ratio_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `useful_feedback_ratio_min` now validates as bounded `0..1`.
- [x] Added repository ratio-predicate support:
  - query filter now applies `useful_count / feedback_count` threshold when feedback exists.
  - deterministic fallback `0.5` is used when feedback_count is zero.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `useful_feedback_ratio_min`.
  - tool schema now documents `useful_feedback_ratio_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `useful_feedback_ratio_min`.
  - repository where-clause/params assertions for ratio predicate.
  - MCP parity and validation tests for useful-ratio filter behavior.

### Phase 52 Progress Tracker

- [x] Extended query-result diagnostics contract:
  - `useful_count`, `avg_relevance_feedback`, and `useful_feedback_ratio` on `models.EngramQueryResult`.
- [x] Added repository projection/mapping support:
  - query projection now selects `COALESCE(avg_relevance_feedback, 0.5)`.
  - result mapper now emits deterministic `useful_feedback_ratio` with neutral `0.5` fallback when feedback is absent.
- [x] Added REST/MCP parity coverage:
  - REST query response assertions now validate useful diagnostics fields.
  - MCP compatibility parity fixture now includes useful diagnostics in query results.
- [x] Added repository regression coverage:
  - query fixture assertions now verify useful diagnostics mapping and SQL projection clauses.
  - helper coverage ensures ratio fallback semantics when `feedback_count` is zero.

### Phase 53 Progress Tracker

- [x] Added contradiction-ratio query filter contract:
  - `contradiction_feedback_ratio_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `contradiction_feedback_ratio_max` now validates as bounded `0..1`.
- [x] Added repository ratio-predicate support:
  - query filter now applies `contradiction_count / feedback_count` threshold when feedback exists.
  - deterministic fallback `0.0` is used when feedback_count is zero.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `contradiction_feedback_ratio_max`.
  - tool schema now documents `contradiction_feedback_ratio_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `contradiction_feedback_ratio_max`.
  - repository where-clause/params assertions for contradiction-ratio predicate.
  - MCP parity and validation tests for contradiction-ratio filter behavior.

### Phase 54 Progress Tracker

- [x] Extended query-result diagnostics contract:
  - `contradiction_feedback_ratio` on `models.EngramQueryResult`.
- [x] Added repository mapping support:
  - result mapper now emits deterministic contradiction ratio (`contradiction_count / feedback_count`).
  - fallback semantics return `0.0` when `feedback_count` is zero.
- [x] Added REST/MCP parity coverage:
  - REST query response assertions now validate `contradiction_feedback_ratio`.
  - MCP compatibility parity fixture now includes contradiction-ratio diagnostics.
- [x] Added repository regression coverage:
  - query fixture assertions now verify contradiction-ratio mapping.
  - helper coverage ensures zero-feedback fallback behavior remains deterministic.

### Phase 55 Progress Tracker

- [x] Added feedback-ceiling query filter contract:
  - `feedback_count_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `feedback_count_max` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(feedback_count, 0) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `feedback_count_max`.
  - tool schema now documents `feedback_count_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `feedback_count_max`.
  - repository where-clause/params assertions for feedback-ceiling predicate.
  - MCP parity and validation tests for feedback-ceiling filter behavior.

### Phase 56 Progress Tracker

- [x] Added useful-ceiling query filter contract:
  - `useful_count_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `useful_count_max` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(useful_count, 0) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `useful_count_max`.
  - tool schema now documents `useful_count_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `useful_count_max`.
  - repository where-clause/params assertions for useful-ceiling predicate.
  - MCP parity and validation tests for useful-ceiling filter behavior.

### Phase 57 Progress Tracker

- [x] Added access-ceiling query filter contract:
  - `access_count_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `access_count_max` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(access_count, 0) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `access_count_max`.
  - tool schema now documents `access_count_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `access_count_max`.
  - repository where-clause/params assertions for access-ceiling predicate.
  - MCP parity and validation tests for access-ceiling filter behavior.

### Phase 58 Progress Tracker

- [x] Added freshness-ceiling query filter contract:
  - `freshness_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `freshness_score_max` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(freshness_score, 1.0) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `freshness_score_max`.
  - tool schema now documents `freshness_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `freshness_score_max`.
  - repository where-clause/params assertions for freshness-ceiling predicate.
  - MCP parity and validation tests for freshness-ceiling filter behavior.

### Phase 59 Progress Tracker

- [x] Added authority-ceiling query filter contract:
  - `source_session_quality_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `source_session_quality_max` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(source_session_quality_score, 0.5) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `source_session_quality_max`.
  - tool schema now documents `source_session_quality_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `source_session_quality_max`.
  - repository where-clause/params assertions for authority-ceiling predicate.
  - MCP parity and validation tests for authority-ceiling filter behavior.

### Phase 60 Progress Tracker

- [x] Added relevance-ceiling query filter contract:
  - `avg_relevance_feedback_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `avg_relevance_feedback_max` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(avg_relevance_feedback, 0.5) <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `avg_relevance_feedback_max`.
  - tool schema now documents `avg_relevance_feedback_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `avg_relevance_feedback_max`.
  - repository where-clause/params assertions for relevance-ceiling predicate.
  - MCP parity and validation tests for relevance-ceiling filter behavior.

### Phase 61 Progress Tracker

- [x] Added useful-ratio ceiling query filter contract:
  - `useful_feedback_ratio_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `useful_feedback_ratio_max` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - query builder now supports useful-ratio ceiling predicate with deterministic `0.5` fallback when feedback is absent.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `useful_feedback_ratio_max`.
  - tool schema now documents `useful_feedback_ratio_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `useful_feedback_ratio_max`.
  - repository where-clause/params assertions for useful-ratio ceiling predicate.
  - MCP parity and validation tests for useful-ratio ceiling filter behavior.

### Phase 62 Progress Tracker

- [x] Added contradiction-ratio floor query filter contract:
  - `contradiction_feedback_ratio_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `contradiction_feedback_ratio_min` now validates as bounded `0..1`.
- [x] Added repository predicate support:
  - query builder now supports contradiction-ratio floor predicate with deterministic `0.0` fallback when feedback is absent.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `contradiction_feedback_ratio_min`.
  - tool schema now documents `contradiction_feedback_ratio_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `contradiction_feedback_ratio_min`.
  - repository where-clause/params assertions for contradiction-ratio floor predicate.
  - MCP parity and validation tests for contradiction-ratio floor filter behavior.

### Phase 63 Progress Tracker

- [x] Added contradiction-count floor query filter contract:
  - `contradiction_count_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `contradiction_count_min` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `COALESCE(contradiction_count, 0) >= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `contradiction_count_min`.
  - tool schema now documents `contradiction_count_min`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `contradiction_count_min`.
  - repository where-clause/params assertions for contradiction-count floor predicate.
  - MCP parity and validation tests for contradiction-count floor filter behavior.

### Phase 64 Progress Tracker

- [x] Added REST numeric-range coherence guardrails:
  - reject payloads where paired numeric bounds are inverted (`*_min > *_max`).
- [x] Added MCP numeric-range coherence guardrails:
  - `engram.query` now rejects inverted numeric bound pairs with invalid-parameter responses.
- [x] Added regression coverage:
  - REST invalid-range assertions for inverted `*_min`/`*_max` combinations.
  - MCP validation assertions for inverted `*_min`/`*_max` combinations.
- [x] Updated docs:
  - API and MCP guides now document `min <= max` requirement for paired numeric filters.

### Phase 65 Progress Tracker

- [x] Added semantic-distance ceiling query filter contract:
  - `distance_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `distance_max` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `embed <=> $1::vector <= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `distance_max`.
  - tool schema now documents `distance_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `distance_max`.
  - repository where-clause/params assertions for distance-ceiling predicate.
  - MCP parity and validation tests for distance-ceiling filter behavior.

### Phase 66 Progress Tracker

- [x] Added semantic-distance floor query filter contract:
  - `distance_min` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - `distance_min` now validates as non-negative.
- [x] Added repository predicate support:
  - query builder now supports `embed <=> $1::vector >= ...`.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates `distance_min`.
  - tool schema now documents `distance_min`.
- [x] Added distance-window coherence validation:
  - REST and MCP reject payloads where `distance_min > distance_max`.
- [x] Added regression coverage:
  - REST invalid-filter and parsed-request assertions for `distance_min` and distance-window validation.
  - repository where-clause/params assertions for distance-floor predicate.
  - MCP parity and validation tests for distance-floor/distance-window behavior.

### Phase 67 Progress Tracker

- [x] Added rerank diagnostics query-result contract:
  - `composite_rank_score`, `dense_score`, `lexical_overlap_score`, `feedback_signal_score`, `engagement_signal_score`, `freshness_signal_score`, and `authority_signal_score` on `models.EngramQueryResult`.
- [x] Added repository rerank instrumentation:
  - rerank pipeline now records component-signal scores and final composite rank score per candidate.
- [x] Added query-result mapping fallback logic:
  - deterministic score fallbacks when diagnostic fields are absent in row payloads.
- [x] Added REST/MCP parity coverage:
  - API query route assertions now validate rerank diagnostics.
  - MCP compatibility parity fixture now includes rerank diagnostics.
- [x] Updated docs:
  - API and MCP guides now document rerank explainability fields in query rows.

### Phase 68 Progress Tracker

- [x] Added composite-rank score filter contract:
  - `composite_rank_score_min` and `composite_rank_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - composite-rank filters now validate as bounded `0..1`.
  - REST rejects inverted composite-rank windows (`composite_rank_score_min > composite_rank_score_max`).
- [x] Added repository post-rerank filtering:
  - query pipeline now filters reranked candidates by composite score before top-k trimming.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates composite-rank score filters.
  - MCP invalid-parameter handling now rejects inverted composite-rank windows.
  - tool schema now documents `composite_rank_score_min` and `composite_rank_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter, invalid-window, and parsed-request assertions for composite-rank filters.
  - repository runtime test assertions for post-rerank composite-score filtering.
  - MCP parity and validation tests for composite-rank filter behavior.

### Phase 69 Progress Tracker

- [x] Added rank-position query-result contract:
  - `rank_position` on `models.EngramQueryResult`.
- [x] Added repository rank annotation:
  - final query results now include deterministic 1-based rank position after post-rerank filtering and top-k trimming.
- [x] Added REST/MCP parity coverage:
  - API query response assertions now validate `rank_position`.
  - MCP compatibility parity fixture now includes `rank_position`.
- [x] Updated docs:
  - API and MCP guides now document `rank_position` in query-result diagnostics.

### Phase 70 Progress Tracker

- [x] Added dense-score filter contract:
  - `dense_score_min` and `dense_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - dense-score filters now validate as bounded `0..1`.
  - REST rejects inverted dense-score windows (`dense_score_min > dense_score_max`).
- [x] Added repository post-rerank filtering:
  - query pipeline now filters reranked candidates by dense-score band before final top-k projection.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates dense-score filters.
  - MCP invalid-parameter handling now rejects inverted dense-score windows.
  - tool schema now documents `dense_score_min` and `dense_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter, invalid-window, and parsed-request assertions for dense-score filters.
  - repository runtime test assertions for dense-score filtering behavior.
  - MCP parity and validation tests for dense-score filter behavior.

### Phase 71 Progress Tracker

- [x] Added lexical-overlap score filter contract:
  - `lexical_overlap_score_min` and `lexical_overlap_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - lexical-overlap filters now validate as bounded `0..1`.
  - REST rejects inverted lexical-overlap windows (`lexical_overlap_score_min > lexical_overlap_score_max`).
- [x] Added repository post-rerank filtering:
  - query pipeline now filters reranked candidates by lexical-overlap score band before final top-k projection.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates lexical-overlap score filters.
  - MCP invalid-parameter handling now rejects inverted lexical-overlap windows.
  - tool schema now documents `lexical_overlap_score_min` and `lexical_overlap_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter, invalid-window, and parsed-request assertions for lexical-overlap filters.
  - repository runtime test assertions for lexical-overlap filtering behavior.
  - MCP parity and validation tests for lexical-overlap filter behavior.

### Phase 72 Progress Tracker

- [x] Added feedback-signal score filter contract:
  - `feedback_signal_score_min` and `feedback_signal_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - feedback-signal filters now validate as bounded `0..1`.
  - REST rejects inverted feedback-signal windows (`feedback_signal_score_min > feedback_signal_score_max`).
- [x] Added repository post-rerank filtering:
  - query pipeline now filters reranked candidates by feedback-signal score band before final top-k projection.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates feedback-signal score filters.
  - MCP invalid-parameter handling now rejects inverted feedback-signal windows.
  - tool schema now documents `feedback_signal_score_min` and `feedback_signal_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter, invalid-window, and parsed-request assertions for feedback-signal filters.
  - repository runtime test assertions for feedback-signal filtering behavior.
  - MCP parity and validation tests for feedback-signal filter behavior.

### Phase 73 Progress Tracker

- [x] Added engagement-signal score filter contract:
  - `engagement_signal_score_min` and `engagement_signal_score_max` on `models.EngramQueryRequest`.
- [x] Added REST validation parity:
  - engagement-signal filters now validate as bounded `0..1`.
  - REST rejects inverted engagement-signal windows (`engagement_signal_score_min > engagement_signal_score_max`).
- [x] Added repository post-rerank filtering:
  - query pipeline now filters reranked candidates by engagement-signal score band before final top-k projection.
- [x] Added MCP parser/catalog parity:
  - `engram.query` now accepts and validates engagement-signal score filters.
  - MCP invalid-parameter handling now rejects inverted engagement-signal windows.
  - tool schema now documents `engagement_signal_score_min` and `engagement_signal_score_max`.
- [x] Added regression coverage:
  - REST invalid-filter, invalid-window, and parsed-request assertions for engagement-signal filters.
  - repository runtime test assertions for engagement-signal filtering behavior.
  - MCP parity and validation tests for engagement-signal filter behavior.

---

## Completed Milestones

### Milestone 1 — Local DB + Schema + API Skeleton
- Local DB + schema created
- API skeleton created
- CRUD + query + rehydrate endpoints wired

### Milestone 2 — UI Login Workflow
- Added local UI login workflow for manual testing
- Added authenticated dashboard for create/list/query/rehydrate API calls
- Added UI auth tests for login/logout/session redirects

### Milestone 3 — LangGraph Durability
- LangGraph run checkpointing integrated
- Automatic engram write at end of each research run
- Optional periodic snapshot engrams for long-running threads

### Milestone 4 — Auth Hardening + Provenance
- CSRF protection for login/logout UI forms
- Optional hashed-password authentication path
- Source-inspection endpoint and dashboard workflow
- Multi-user auth model and role-based access controls

### Milestone 5 — Evaluation Harness
- Local eval harness: fact recall, cross-engram reasoning proxy, temporal updates, abstention checks

### Milestone 6 — CLI Workflow
- Local CLI: upload engrams from JSON, query/search from terminal, rehydrate bundles

### Milestone 7 — Retrieval Quality
- Reranking (dense + lexical overlap)
- Citation-packing in rehydration context

### Milestone 8 — Memory Maintenance
- Background consolidation jobs

### Milestone 9 — Security Baseline (Completed)
- Completed: local audit event logging, login rate limiting + lockout guard
- Completed in later phases: OIDC, centralized audit pipeline, distributed auth rate limits

### Milestone 10 — Schema + Repository Layer
- Chat/session/pinning tables, engram ownership/visibility fields, visibility-aware repository filtering

### Milestone 11 — Provider Adapter Layer
- OpenAI, Anthropic, Bedrock adapters with normalized mapping
- Provider registry and configuration contract

### Milestone 12 — Chat API + Continuity
- Session/message endpoints, stream endpoint, save-as-engram, continue-session flows
- Context assembly with `used_engram_ids`, `used_engram_link_ids`, `engram_trace_paths`, and `source_references`

### Milestone 13 — MCP HTTP Stream
- JSON-RPC over SSE transport, chat/engram/user tool routing
- Auth/visibility parity with REST APIs, structured error frames

### Milestone 14 — React Chat UI
- Session list/create, streaming transcript, pin/save/continue controls
- Frontend test baseline and `make web-check`

### Milestone 15 — Acceptance + UX Hardening
- Playwright-BDD acceptance baseline for login/chat/continuation flows
- Bedrock live and triage continuity scenarios
- Markdown rendering, stream parsing, dark/light theming, sidebar UX

### Milestone 16 — MCP Developer Experience (Completed)
- MCP compatibility methods: `initialize`, `tools/list`, `tools/call`
- Typed Python and TypeScript MCP client helpers
- Completed: CLI smoke utility (`engram-cli mcp-call`) for local MCP transport/tool debugging.

### Milestone 17 — RAG-Ready Ingestion
- File/document upload, deterministic chunking, retrieval blending
- Session-level document pin/unpin and continuation carry-forward

### Milestone 18 — Memory Lifecycle (Completed)
- Session-level autosave strategies, retention windows, pruning
- Lifecycle policy + timeline APIs + MCP tools + UI
- Completed: explicit consolidation merge/group timeline semantics in lifecycle timeline rendering.

### Milestone 29 — Auto-Metadata Enrichment
- Deterministic fill-empty-only derivation for `abstract`, `tags`, `keywords`
- Repository-level centralization across all create paths
- MCP `engram.create_from_conversation` for conversation-only persistence

### Milestone 33 — Portable Export/Import Stash (Completed)
- REST project export/import endpoints with deterministic conflict handling
- MCP `project.export_bundle` and `project.import_bundle` tools
- Transfer page export/import workflow with searchable project/collection IDs
- Round-trip tests for collection membership and engram source fidelity

### Milestone 34 — Security Audit Remediation Program (Completed)
- Production fail-fast validation for insecure secrets/defaults and protected OAuth registration.
- Distributed rate limiting for login lockouts and MCP transport request bursts.
- OAuth PKCE hardening (`S256` only) plus admin-protected dynamic client registration.
- Ingestion and audit hardening (metadata size cap, file type validation, audit payload sanitization/truncation).
- Security-focused API regression coverage and acceptance lockout scenario.

### Milestone 19 — Collaboration (Completed)
- Project membership model with `owner`/`editor`/`viewer` roles and owner-membership backfill.
- Membership-enforced visibility across engram/chat/document read paths.
- Project member CRUD + project audit REST endpoints.
- MCP tool parity for member management and engram share/unshare.
- DB-backed audit events for member changes, share/unshare, and chat pin/unpin.
- Admin memory page member management + audit timeline panels.

### Milestone 20 — Production Security (Completed)
- Completed: OIDC login/session mapping baseline, OIDC config validation/redaction coverage, centralized audit sink rollout, and expanded security abuse-path coverage.

---

## Phase Completion Timeline

| Phase | Name | Status |
|-------|------|--------|
| 0-9 | Foundations through Security Baseline | Completed |
| 10 | Schema + Repository Layer | Completed |
| 11 | Provider Adapter Layer | Completed |
| 12 | Chat API + Continuity | Completed |
| 13 | MCP HTTP Stream | Completed |
| 14 | React Chat UI | Completed |
| 15 | Acceptance + UX Hardening | Completed |
| 16 | MCP Developer Experience | Completed |
| 17 | Document Ingestion (RAG) | Completed |
| 18 | Memory Lifecycle Policies | Completed |
| 29 | Auto-Metadata Enrichment | Completed |
| 30 | MCP Personal Access Tokens | Completed |
| 31 | Enterprise Memory Management | Completed |
| 19 | Collaboration + Sharing | Completed |
| 20 | Production Security | Completed |
| 21 | Observability and Reliability | Completed |
| 22 | Release Automation and Deployment Profiles | Completed |
| 23 | EvalOps and Prompt/Policy Governance | Completed |
| 24 | Engram Graph Foundations | Completed |
| 25 | Link APIs, MCP Tools, Suggestion Pipeline | Completed |
| 26 | Graph-Aware Context Assembly | Completed (backend baseline) |
| 27 | Memory Graph UX and Traceability | Completed |
| 28 | Temporal Dynamics and Graph Quality Controls | Completed |
| 32 | ContinuWitty Query Protocol | Completed |
| 33 | Portable Export/Import Stash | Completed |
| 34 | Security Audit Remediation Program | Completed |
| 35 | Memory Engagement Tracking Baseline | Completed |
| 36 | Feedback Loop + Relevance Scoring | Completed |
| 37 | Time-Decay + Consolidation Suggestions | Completed |
| 38 | Contradiction Detection + Warning Flows | Completed |
| 39 | Temporal Query Extensions + Cost-Aware Context Assembly | Completed |
| 40 | Autonomous Memory Suggestions + Action Workflows | Completed |
| 41 | Feedback Signal Enrichment | Completed |
| 42 | Session Authority Scoring Baseline | Completed |
| 43 | Authority-Aware Query Filters | Completed |
| 44 | Authority Signal Transparency + Fallback Calibration | Completed |
| 45 | Feedback-Aware Query Filters | Completed |
| 46 | Contradiction-Aware Query Filters | Completed |
| 47 | Query Quality Diagnostics in Results | Completed |
| 48 | Query Engagement Diagnostics in Results | Completed |
| 49 | Feedback-Volume Query Filters | Completed |
| 50 | Useful-Signal Query Filters | Completed |
| 51 | Useful-Ratio Query Filters | Completed |

### 2026-09-26: managed native Postgres (macOS)

- Homebrew Postgres 17 + pgvector binaries support a private cluster, Unix socket
  with TCP disabled, persistent state, exclusive server lock, and graceful stop.
- First run generates private local login/session/token secrets; explicit
  DATABASE_URL keeps the external database path. Major-version mismatches and
  incomplete clusters fail without modifying existing data.
- Native tests passed: pgvector, persistence across restart, process/socket cleanup,
  credential persistence/permissions, and duplicate instance exclusion.

### 2026-09-26: tokens and client integrations

- Added token create/list/revoke with scope, project/tool allowlists, expiry,
  pagination, and optional exclusive owner-only token-file output.
- Added MCP token-file loading; integration commands for Claude Code, Codex,
  Copilot CLI, and VS Code delegate to each client's configuration command.
  Previews contain file paths, never token material.
- Added command help and tests for scopes, private files, refusal to overwrite,
  error redaction, redirect rejection, client command formats, and nested help.

### 2026-09-26: macOS Homebrew packaging

- Added a macOS-only HEAD formula with native Postgres 17/pgvector dependencies,
  embedded UI build, service definition, and help smoke tests. Added macOS CI
  for native lifecycle/race tests, bundled build, and end-to-end MCP smoke.
- Installed the recipe through isolated `continuwitty/local-test` Homebrew tap
  using a local Git source override; public formula uses the GitHub main branch.
- Verified native restart persistence, pgvector, CLI race tests, all 28 Docker
  acceptance scenarios, and real Claude Code/Codex/Copilot CLI registration in
  temporary configuration homes. Unrelated settings survived and tokens were
  not copied into client config files. VS Code command shape is unit-tested.
- Public brew install requires publishing these commits; no remote changes have
  been made. Stable release bottles remain future work.
- Graphify regenerated its graph/report but HTML rendering still exceeds its
  node limit; this auxiliary command exits unsuccessfully.

### 2026-09-26: repository health audit and publication preparation

- Loaded working CodeScene credentials from `~/.zshrc`; audited all 3,794 tracked
  paths once. 2,465 scored, 290 unscorable, 967 unsupported, 70 binary, 2 symlinks.
  Per-file results: `docs/audits/2026-09-26-code-health.csv`.
- Refactored four CLI files to improve scores from 7.38–8.79 to 9.02–9.68;
  all new CLI/database/state source and test files now score at least 9.
- Existing debt remains in six application files and 333 checked-in Langfuse
  files; documented in `docs/audits/2026-09-26-code-health.md`.
- CodeScene MCP pre-commit safeguard passed with the refreshed environment.
  `make check`, CLI regression tests, and rebuilt native CLI smoke passed.
- Graphify graph/report updated; HTML visualization still exceeds its node limit.
- Verified personal GitHub identity and set repository-local author/committer to
  `mukundhan94 <66199904+mukundhan94@users.noreply.github.com>`. Correct the four
  unpushed implementation commits before publishing with a normal push.

### 2026-09-26: menu bar roadmap

- Added an ordered, test-driven checklist for the native companion, agent setup,
  portable handoffs, team workspaces, and coordination. Implementation starts with
  the native companion; future milestones remain unchecked.
- Documentation-only change; CodeScene MCP pre-commit safeguard passed.

### 2026-09-26: native menu bar foundation

- Added a native AppKit accessory app with local health status, Homebrew service
  actions, launch-at-login control, workspace/log links, private clipboard/manual
  capture, project selection, semantic search, recent memories, and preview copy.
- Added `memory` JSON commands over the existing session-authenticated API. Bodies
  use stdin, local credentials never target remote servers, and captures default
  to private. Added `menubar` launcher/help and source app bundle packaging.
- Homebrew formula builds an ad-hoc signed macOS 13+ app; CI builds and runs native
  regression checks. Production signing/notarization and cask remain planned.
- Tests: Go CLI regressions, native model/process checks, release bundle build,
  signature verification, real native Postgres capture/search/MCP smoke, `make
  check`, and all 28 Docker acceptance scenarios passed. CodeScene MCP safeguard
  passed with no new findings after focused Go cleanup.
- Native process launch verified. Manual UI inspection remains blocked by repeated
  computer-use service timeouts; launch-at-login registration is not yet manually
  verified. Those checks, shortcuts, and pinned context remain unchecked.
- Graphify regenerated its report; HTML rendering still exceeds the node limit.

- Homebrew installation exposed nested SwiftPM sandbox-exec incompatibility.
  The recipe now disables SwiftPM's nested sandbox only for Homebrew builds;
  Homebrew's enclosing sandbox remains enabled. The upgraded local-test tap
  installation and formula tests passed; the installed binary also passed native
  Postgres/MCP/capture/search smoke and its app signature verified.

### 2026-09-26: explicit web UI menu link

- Renamed the existing workspace action to `Open Web UI` so its purpose is clear.
  It opens `http://127.0.0.1:8000/app/workspace` in the default browser.
- Native checks/build, `make check`, and CodeScene pre-commit safeguard passed.
  Graphify report updated; its known HTML node-limit failure remains.

### 2026-09-26: shortcuts and pinned context

- Added registered global search/capture hotkeys, conflict rollback, and a toggle.
- Added ID-only local favorites with fresh permission-checked rehydration, unpin,
  and unavailable-reference handling; no memory content cache in preferences.
- Added `memory get` with UUID validation and native database smoke coverage.
- Native checks/build and Go checks/smoke passed. Physical shortcut delivery and
  signed login-item verification remain explicit manual checks.

### 2026-09-26: agent discovery and macOS setup

- Added `integrate list` and menu-bar client discovery with token-file selection,
  preview, and explicit configuration apply for five supported clients.
- Added Claude Desktop setup with unrelated-settings preservation, owner-only
  backups, atomic writes, idempotency, conflict refusal, and explicit replacement.
  Preview never writes configuration or copies token secrets into settings.
- Client CLI discovery now also checks standard Homebrew/user application paths,
  supporting launches from the macOS menu bar without a shell PATH.
- Validation: `make check` (8/8 evals), Go race tests, six native checks, release
  app build/signature verification, native Postgres/MCP smoke, BDD generation,
  and acceptance type-check passed. Real Claude Code/Codex/Copilot registration
  passed in isolated homes with unrelated settings preserved and no token leaks.
- CodeScene MCP pre-commit safeguard passed; existing integrate.go health remained
  stable. Graphify refreshed extraction; HTML rendering still exceeds its node limit.
- Token creation UI, bulk setup, repair/removal, live client verification, physical
  shortcut delivery, and manual native UI/login testing remain tracked follow-ups.
  No schema or API endpoint changes.
- Final Docker acceptance: all 28 scenarios passed; temporary test stack removed.

### 2026-09-26: publish and verify the Homebrew tap

- Published `mukundhan94/homebrew-continuwitty` with the existing formula so the
  conventional tap and fully qualified install commands resolve publicly.
- Replaced the temporary test-tap package with public `HEAD-711b90b`; install and
  `brew test` passed. User database/settings retained outside the package.
- Updated install/migration instructions. `make check` passed; CodeScene MCP
  pre-commit safeguard passed with no findings. Versioned bottles remain planned.

### 2026-09-26: UX audit and guided agent tokens

- Audited installation, first sign-in, empty workspace, capture, memory browsing,
  and agent setup; recorded findings and ordered follow-ups in the UX audit document.
- Replaced demo login defaults with required empty fields and local credential
  guidance; added an actionable empty chat state and optional recall settings.
- Fixed session-creator clipping: natural-height fields, a single sidebar scroll,
  and page scrolling at narrow widths. Verified the complete form visually.
- Native search now has a table and Search/Recent/Pinned tabs, fresh full-context
  retrieval before copy, stale-response protection, and actionable empty/error states.
- Added native per-client token creation with selected project, read/write access,
  and 7/30/90-day expiry; defaults to read/30 days. Named project IDs are supported.
  Secrets remain in private files; setup previews and apply are separate.
- Added unsaved-capture confirmation, busy input locking, accessible labels, form
  layout fixes, and an accurately named data-folder menu item. Configuration details
  are optional in the three-step agent setup flow.
- Validation: make check (8 evals), make web-check (148 tests), seven native checks,
  app build/signature verification, scoped-token native DB/MCP smoke, BDD generation,
  and acceptance type-check passed. CodeScene outcome and final acceptance below.
- Native UI verified with synthetic populated memories and an unsaved draft; web
  sign-in/first-run/responsive flow verified against a disposable database. Real
  client configs were not modified. Schema/API contracts are unchanged.
- Graphify extraction refreshed; HTML rendering remains above its node limit.
- Remaining: bulk setup, connection verification, repair/disconnect/rollback,
  handoffs, signing/login validation, and the full accessibility/device matrix.
- Final CodeScene MCP safeguard passed with no findings.
- Final responsive-layout Docker acceptance: all 28 scenarios passed.

## 2026-09-26 — MCP setup verification and private source access

- Added `integrate verify --token-file PATH [--url URL] [--timeout 10s]` and help.
  It exercises stdio framing, initialization, notification, and tool discovery;
  it never calls tools. Invalid/auth/revoked responses fail with redacted errors.
- Added Verify MCP connection in native agent setup. Its controls lock while busy;
  token changes reset status. Success explicitly leaves client observation false.
- Documented that public Homebrew tap installation/upgrade requires access and
  HTTPS Git authentication to the private source. No public artifacts were published.
- Validation: make check (Go tests and 8 evals), BDD generation/typecheck, all 28
  Docker acceptance scenarios, seven native checks/build, disposable native DB/MCP
  smoke including verification/revocation passed. Synthetic native UI inspection
  verified button enablement and readable result text; no real client config changed.
- CodeScene MCP pre-commit safeguard passed with no findings after simplifying
  verification and test helpers. Graphify extraction ran; HTML remains over its
  12,000-node limit. No schema or server API changes.
- Remaining: actual client connection observation, repair/disconnect, bulk setup,
  broader web-page audit, and handoff workflows. Installed Homebrew version is not
  upgraded by this phase; use an authorized Git credential helper before upgrading.

## 2026-09-26 — Annual scoped and global tokens

- Native token creation now offers 7/30/90/180/365-day lifetimes and explicit
  selected-project or global read/write scope. Global mode disables project/access
  selectors and omits the project allowlist; user permissions still apply.
- Default remains project-restricted, read-only, 30 days. Global mode works without
  an existing project. Model rejects ambiguous global/project combinations and
  native expiry values outside 1–365 days. Existing CLI/API range is unchanged.
- Native model tests cover annual scopes, defaults, and invalid global requests.
  Disposable native DB smoke checks actual 365-day expiry, project allowlists,
  unrestricted write tokens, MCP operations, revocation, and private token storage.
- Passed make check (8 evals), eight native checks/build, native DB smoke, BDD
  generation/typecheck. Isolated native UI inspection confirmed global access
  locks and one-year selection without creating real credentials.
- No schema/API changes; documentation includes equivalent annual CLI commands.
- Final validation: all 28 Docker acceptance scenarios passed; CodeScene MCP
  safeguard passed with no findings. Graphify extraction completed; HTML rendering
  remains above the graph node limit.

## 2026-09-26 — Agent visibility planning

- Audited native status and verification output plus MCP transport/token usage signals.
- Added a staged plan for diagnostic details, config inventory, authenticated bridge
  presence, real activity, menu summary, and repair actions. Token last-used and
  client installation are explicitly insufficient proof of a live agent.
- Planning-only change; runtime and schemas unchanged. Validation recorded below.
- Validation: make check passed (including eight evals); CodeScene MCP safeguard
  passed with no findings for the documentation change.

## 2026-09-26 — Detailed MCP diagnostics (status increment 1)

- Added per-step pass/fail/skip results, checked time, durations, redacted endpoint
  origin, protocol version, advertised tool count, safe failure codes and guidance.
  `integrate verify --json` emits failure reports while preserving nonzero exits;
  previous success fields and default stderr-only failure behavior remain compatible.
- Native test window displays the report and supports retry/copy. Configuration
  and agent activity explicitly remain uninspected/unobserved. Selection changes
  close stale reports. Client discovery now says Installed rather than Detected.
- CLI tests cover offline/timeouts, auth rejection, HTTP/rate-limit failures,
  malformed replies, missing files, tool discovery, redaction, and no tool calls.
  Native tests cover failure-report rendering and stdout preservation on nonzero exit.
- Validation: make check with eight evals, nine native checks/build, bundled native
  DB/token/MCP smoke, BDD generation/typecheck, all 28 Docker acceptance scenarios,
  and isolated native failure-window inspection passed. No real client settings or
  tokens changed. CodeScene safeguard passed with no findings after helper cleanup.
- Graphify extraction refreshed; HTML remains over its node limit. No schema or
  server contract changes. Integration inventory and authenticated presence are next.

## 2026-09-26 — Read-only agent configuration inventory

- Added `integrate status [--json]` and help, with adapters for Codex TOML and
  Claude Code/Desktop, Copilot CLI, and default-profile VS Code JSON user settings.
- Added Agent setup status menu/window and refreshable registration labels in
  Connect agents. Configured, missing, disabled, unreadable, uninspected, and needs
  attention remain distinct from installation and from live MCP presence.
- Inspection never executes configured commands or writes settings. Output omits
  arbitrary config fields, command arguments, environment values, and token paths.
  Recognized entries require an executable and private syntactically valid token.
  Token validity/trust/live activity remain unverified; workspace/profile overrides,
  JSONC, wrappers and custom names are explicitly outside this increment.
- Verified actual Codex/Claude/Copilot CLI writers in isolated homes, Desktop
  registration in the native DB smoke, preservation/redaction/malformed/symlink
  cases, and native status UI against read-only local settings. This machine has
  Codex and Claude Code user-level registrations; others were not found at the
  supported user locations. No real client settings or tokens were modified.
- Passed make check/evals, ten native checks/build, native DB smoke, BDD generation
  and typecheck. CodeScene safeguard passed with no findings after helper cleanup.
- Upgraded and smoke-tested installed diagnostics build HEAD-536bd44 before work.
  Persistent registry/drift baselines, repair, and authenticated live presence remain
  planned. This increment introduces no schema changes. Graphify extraction ran;
  HTML remains above its size limit. Final acceptance recorded below.
- Final acceptance: all 28 scenarios passed on rerun after starting the stopped
  OrbStack engine. The initial run was interrupted by engine EOF after 19 passes.

## Agent hover menu (2026-09-26)

- Implemented Connect agents → agent → setup, installation, latest MCP test, and live-activity status.
- Verify MCP connection opens diagnostics directly using the saved agent endpoint/token; no setup window or token picker.
- Added `integrate verify --agent CLIENT`; supported registrations are read without executing configured commands. Explicit URL/token overrides are rejected.
- Configured and test-passed states remain distinct from live agent activity (not yet observed).
- Validation: `make check` (including saved-credential handshake, missing configuration, override conflicts), 10 native checks, native release build passed. CodeScene MCP safeguard passed with no findings.

- Acceptance generation/typecheck and all 28 isolated Docker scenarios passed; disposable Compose containers and volume removed.

## Memory-first web workspace (2026-09-26)

- Completed the audit and implementation plan in `docs/web-ui-simplification-plan.md`.
- Default workspace now provides separate Memories, Documents, Projects, Transfer, Access tokens, and System health pages. Session navigation, conversation creation, chat/pin controls, and direct session URLs are hidden. Existing session data/APIs remain available; `VITE_ENABLE_SESSIONS=true` restores the old workbench on rebuild.
- Added project-wide memory search, paginated recent cards, full-context reader/copy, private memory creation, and focused document ingestion. Failed saves keep drafts; in-app navigation and browser close warn on unsaved memories.
- Replaced glowing teal surfaces and rounded display fonts with neutral light/dark palettes, restrained green accents, system typography, visible focus, and responsive layouts.
- First validation: 155 frontend tests and production build passed; backend checks and 8 evals passed. Desktop light/dark and 390px mobile views inspected using disposable data. CodeScene passed after extracting page state and routing helpers. Acceptance hardening is recorded below.

- Default browser acceptance: all 26 scenarios passed, including token creation, auth, scoped MCP access, library save/search, narrow-screen themes, project transfer, and memory lifecycle APIs. Removed an obsolete session-creation precondition from the token UI test; first run was 25/26, corrected run 26/26.
- CodeScene MCP staged safeguard passed with no findings. Graphify extracted all 2,740 files; HTML visualization remains blocked by the pre-existing graph-size limit (12,400 nodes).

- Optional legacy workbench: all 28 scenarios passed with `VITE_ENABLE_SESSIONS=true`. Disposable preview/acceptance stacks and volumes cleaned. Production build passed again after removing external fonts.

## Memory editing and recovery (2026-09-26)

- Added administrator-only Edit memory, Archive memory, and Archived memories to the default library, using the existing authenticated admin APIs. Normal readers retain read/copy access; no permission expansion or schema migration.
- Editing supports title, summary, and Markdown content. Saves send the loaded `updated_at`; conflicts preserve the draft and explain how to reopen the latest version. Unsaved edits warn on in-app navigation, cancel, and browser close.
- Archive confirms removal from agent retrieval and search; immediate restore and a paginated project archive provide recovery. Failed archive/restore requests retain retry controls.
- Repository updates compare `updated_at` in the SQL write, closing the race between service validation and persistence. A losing writer returns the existing stale-conflict error without replacing sources. Legacy callers also guard the snapshot used to merge partial fields.
- Fixed the token picker to use canonical project records so new, empty projects can be selected without first creating a session or memory.
- Verification: 160 frontend tests, production build, full backend checks and 8 evals passed. New tests cover stale writes, draft preservation, role gating, archive cancellation, restore retry, and canonical project options. All 27 Docker acceptance scenarios passed on a fresh database after fixing explicit textarea labels and empty-project options. The final library refresh refinement also passed all 3 focused Docker acceptance scenarios. CodeScene MCP pre-commit safeguard passed with no findings.
- Visually inspected the editor with disposable data. Graphify extracted 2,745 files; HTML visualization hit the existing 12,417-node size limit.
- Next: owner-safe non-admin editing, organization/sharing controls, and an agent activity page.

## Project sharing and access controls (2026-09-26)

- Added an access panel to each memory explaining private/project visibility, administrator access, and the audience of authorized agents. Sharing and making private require explicit confirmation; failed requests keep the current visibility and a retryable error.
- Share controls follow existing backend rules: administrators and project owners, plus project editors for their own memories. The memory's actual project determines permission and audience, including direct links opened while another project is selected.
- Projects now expose Manage access for owners/admins, with paginated membership, viewer/editor grants and role changes, removal confirmation, and protected owner rows. Mutations refresh pagination to avoid skipped members after changes.
- Administrators can select existing active accounts from their existing directory endpoint (first 500, with manual ID fallback). Non-admin project owners add accounts by ID without access to the directory. A copyable own-account ID is shown on Projects. No invitations, account creation UI, public URLs, or server exposure changes.
- Validation: 167 frontend tests and production build, backend checks plus 8 evals, BDD generation/typecheck, and all 28 Docker acceptance scenarios passed. The new real-account scenario verifies private denial, project-sharing read access, unsharing denial, and membership removal. CodeScene MCP safeguard passed with no findings. Sharing and project access were visually inspected on desktop; the 390px project access layout has no horizontal overflow.
- Graphify extracted 2,754 files; HTML rendering hit the existing 12,439-node visualization limit.
- Next: document management, shareable handoff bundles, and meaningful live agent activity.

## Document reading and retrieval (2026-09-26)

- Documents now provide paginated 48-item browsing, server-side passage search (up to 50 results), clickable source documents, full stored-text reading/copy, and bookmarkable `?document=ID` URLs.
- Replaced the always-open upload form with a focused private-by-default editor. Failed uploads retain text/file drafts; cancellation, in-app navigation, and browser close warn about unsaved changes. File guidance reflects UTF-8 text-based formats supported by the server.
- Added `GET /api/v1/ingestion/documents/{document_id}` through API/service/repository layers. It returns document metadata and complete normalized `content_text`, not reconstructed snippets or original file bytes. Missing and inaccessible records both return 404. The reader renders source content as plain text, not executable HTML.
- Fixed a pre-existing document-list access query: the membership subquery now explicitly correlates `pm.project_id` with `d.project_id`. Unqualified column resolution could previously match membership in an unrelated project. The new reader uses the same correctly correlated owner/admin/active-member policy. No schema or write-permission changes.
- Validation: 173 frontend tests and production build, backend checks and 8 evals, BDD generation/typecheck passed. CodeScene MCP safeguard passed after simplifying the form. All 30 Docker acceptance scenarios passed, including real-account project-boundary and revocation regression coverage. The document reader was visually checked on desktop and at 390px with no horizontal overflow.
- Graphify extracted 2,765 files; its HTML visualization hit the existing 12,472-node graph size limit.
- Next: handoff composition and document lifecycle controls; document archiving/deletion is not exposed in this phase.

## Selected-context handoffs (2026-09-26)

- Added Transfer → Create a handoff: choose up to 20 memories/documents, search and page through accessible sources, add a title and recipient instructions, and review the complete snapshot before copying or downloading Markdown.
- Selection survives search/tab changes; failed preparation keeps the draft. Editing a reviewed handoff requires review acknowledgement again. Navigation and browser-close protections warn about unsaved drafts; drafts are tab-local, not persisted.
- Preparation re-reads every selected source through existing actor-scoped APIs and rejects missing, inaccessible, or moved-project sources without exposing a partial bundle. Output contains only selected memory bodies/document text plus source IDs and visibility labels. No tokens, project-wide export, invitations, permission changes, or automatic sending are involved.
- Copy/download uses the exact reviewed text. The review explicitly explains that a recipient can read private material in the exported copy and later permission changes cannot recall it. Source text is fenced and shown literally; Markdown handoffs are readable snapshots, not JSON/ZIP import bundles.
- Existing project backup/import remains available, and success notices are now displayed in the library Transfer screen.
- Validation: 179 frontend tests and production build, backend checks and 8 evals, BDD generation/typecheck passed. All 31 Docker acceptance scenarios passed on a fresh disposable database with the final UI. The exact downloaded Markdown matches the reviewed snapshot and excludes unselected content. Light/dark desktop and 390px layouts were visually checked with no horizontal overflow. CodeScene MCP safeguard passed with no findings.
- Graphify extracted 2,773 files; HTML visualization hit the existing 12,494-node size limit.
- Known pre-existing issue: rerunning document ingestion against retained fixtures fails for identical text in distinct documents. `buildChunkDraft` derives a globally unique chunk ID only from content hash and offsets; it lacks document identity. Prioritize scoping chunk IDs to documents with regression coverage before document archive/restore. Saved/reusable handoffs, menubar launch integration, and observed-agent activity remain follow-ups.

## Document-scoped chunk identity (2026-09-26)

- Fixed identical text failing ingestion under different document titles, projects, or owners. Chunk fingerprints now include the deterministic document ID in addition to content hash, index, and offsets; both text and file ingestion supply that ID through the shared service path.
- Same-document re-ingestion remains deterministic. Content hashes, text boundaries, snippets, embeddings, document IDs, and read/visibility policies are unchanged.
- No database migration or bulk rewrite. Existing stored chunks remain readable under their current IDs. Re-ingesting a pre-upgrade document replaces its chunks with the new IDs; previously copied chunk references are snapshots and may no longer identify current rows after that replacement. Existing document IDs remain stable. Failed duplicate-content imports can be retried.
- Regression coverage reproduced collisions for owner/project/title variants before the fix and passes afterward. Database acceptance covers same-text distinct titles/projects, text/file uploads, independent retrieval, complete stored content, and stable same-document re-ingestion.
- Validation: make check and 8/8 evals passed, focused ingestion tests passed after test cleanup, acceptance generation/typecheck passed. CodeScene MCP safeguard passed with no findings after simplifying the regression test. All 32 Docker acceptance scenarios passed twice: on a fresh database and again on the retained database, including the document/handoff fixtures that failed before this fix.
- Graphify extracted 2,776 files; HTML visualization hit its existing 12,501-node size limit.
- Next: document archive/restore, then reusable handoffs and observed-agent activity.

## Team deployment foundation (2026-09-28)

- Added a separate production Compose package with a non-root bundled UI/API/MCP image, private pgvector Postgres, and a Caddy HTTPS gateway. App root filesystem is read-only; persistent app/database/certificate volumes and rotated container logs are configured. Development Docker workflows remain unchanged.
- Added Python deployment commands with --help: init, validate, up, status, stop, backup. Init generates independent owner-only secrets and refuses overwrite; validation avoids printing resolved secrets. Backup pauses app writes, captures database/app state/configuration, marks complete only on success, and restores the prior running state.
- Added a recovery guide and verified restoration into a separate test database and disposable app storage. Existing local installations and data are not migrated or exposed automatically. The production hostname/server remains to be chosen; no public deployment was performed.
- Token-based remote bridges use existing --url integration. OAuth is disabled pending hosted compatibility/security review; current administrator-owned tokens are explicitly documented as a limitation. Invitations, user-owned credentials/service accounts, and remote profile selection remain the next phases.
- Validation: three deployment helper tests, verified-CA HTTPS smoke (bundled UI, Secure session cookies, project creation, MCP tool discovery, token revocation), Postgres/app-data recovery checks, make check with 8 evals, BDD generation/typecheck, and 32 Docker acceptance scenarios passed. CodeScene initially flagged an oversized helper signature; reduced arguments and reran the HTTPS smoke successfully. CodeScene MCP safeguard passed with no findings.
- Local HTTPS testing initially collided with IntelliJ's listener; selecting a free host port resolved it without disabling TLS verification.
- Graphify extracted 2,779 files; HTML visualization hit its existing 12,518-node size limit.
- Next: invitation acceptance, user administration, and user-bound MCP credentials. Hosting target/domain is pending user selection.


## Personal MCP tokens (2026-09-28)

- Active users can create, list, and revoke their own MCP tokens. Authenticated identity fixes token ownership; cross-owner revocation returns 404. Existing hashed-secret storage and request-time owner lookup are retained.
- Non-admin API tokens expire within 365 days (default 90). Admin API clients retain the existing 3650-day maximum for compatibility; the web UI offers at most 365 days.
- Added personal Access tokens navigation at /app/tokens, including accounts without projects, and a default-library redirect from /app/admin/tokens. Clarified that unrestricted projects still mean only resources the owner can access. Revoking the just-created credential removes its plaintext from the page.
- No schema migration. Existing token IDs, secrets, and expiry dates remain valid. Project membership, resource ownership, token scope and allowlists continue to apply at request time.
- Validation: make check (all backend tests and 8/8 evals), make web-check (181 tests), acceptance generation/typecheck, and all 33 Docker acceptance scenarios passed. Real-database checks cover cross-owner isolation, read/tool/project restrictions, editor-to-viewer changes, membership removal, admin-only tools, revocation, and deactivation. CodeScene flagged one complex test helper; extracted the fixture setup, reran the focused tests, and the MCP safeguard passed with no findings.
- Next: single-use expiring invitations, then Users management. Hosted server/domain selection remains pending.


## Single-use teammate invitations (2026-09-28)

- Added admin invitation creation, list/pagination and revocation, with a public new-account acceptance page. Admins choose a username, one project, viewer/editor membership and a 1–7 day expiry. Links are manually shared; no email or existing-account takeover flow.
- Added an idempotent invitations table and hashed 256-bit secrets. Account creation, default project, membership, invitation consumption, and project audit events share a locked database transaction. Expiry is checked at consumption; inviter account/admin status and project availability are rechecked.
- New accounts have the viewer account role plus the chosen project membership and can issue personal MCP tokens. Acceptance never grants admin/owner roles or signs the browser into a different account automatically.
- UI links use a fragment removed after load; API responses are no-store and list metadata excludes secrets and hashes. Revocation hides the freshly created link. Existing memberships continue to use Projects → Manage access.
- Validation: make check (backend suite and 8/8 evals), make web-check (185 tests), acceptance generation/typecheck, and all 34 Docker scenarios passed. Dedicated real-Postgres tests verified concurrent single-use acceptance, expiry, revocation, inviter deactivation/demotion, project archival, username-conflict rollback, and repeated schema initialization. The first browser run stopped at an overly strict dropdown test locator; the corrected selector passes. CodeScene findings were resolved by separating submission/loading state, pagination, and test setup; the MCP safeguard now passes with no findings.
- Next: Users screen for account status and access management, followed by service accounts and remote profiles. Public hosting target/domain remains pending.


## Team account management (2026-09-28)

- Added an administrator-only Users page with whole-directory username search, active/inactive filters, stable 50-row paging, account IDs, role controls, and deactivation/reactivation. Invitations and project membership management are linked directly.
- Separated account-role explanations from project membership. Confirmations explain effects on existing MCP credentials. Self role/status controls are disabled in the UI; the API retains compatible self-update behavior subject to administrator preservation.
- Runtime account updates now serialize through a Postgres transaction-scoped advisory lock and reject removal of the last active administrator with HTTP 409. Request-time account checks continue to apply status/role changes to sessions and MCP tokens; reactivation restores still-valid credentials.
- Added an idempotent users(created_at, user_id) index. Directory filters are applied before paging; usernames use literal, case-insensitive substring matching. Existing list/update response shapes are preserved.
- Validation: make check (backend suite and 8/8 evals), make web-check (190 tests and production build), acceptance generation/typecheck, all 35 Docker acceptance scenarios, and dedicated real-Postgres concurrency, deactivation/demotion, pagination, filtering, and repeated-schema tests passed. Browser coverage verifies non-admin denial, live MCP deactivation/reactivation, and viewer-to-creator project creation. CodeScene findings were resolved through smaller UI rendering and regression-test helpers; the MCP safeguard passed with no findings.
- Next: service accounts for unattended agents, then remote profiles. Public hosting target/domain remains pending.


## Reachable invitation addresses (2026-09-28)

- Added Invitations → Server address so administrators can generate recipient links with a reachable hostname/LAN IP while using localhost themselves. The selected origin is remembered per browser; invitation secrets are not persisted with it.
- Validate HTTP(S) origins before issuing invitations; reject credentials, paths, queries, fragments, and wildcard listen addresses. Existing same-origin invitations remain supported.
- Clarified `serve --host` help and documented LAN binding, reachable destinations, network prerequisites, hosted HTTPS/VPN use, and remote MCP setup. Default listening stays loopback-only; this UI does not configure networking or expose the server automatically.
- Added address-validation and UI regression coverage plus explicit address selection in the real invitation acceptance scenario. Validation: make check (backend suite, 8/8 evals), make web-check (205 tests and production build), acceptance generation/typecheck, and all 35 isolated Docker scenarios passed. CodeScene MCP safeguard passed with no findings after splitting address parsing and origin validation.


## Public website UX audit (2026-09-28)

- Rebuilt the landing page and five linked public pages around the current memory-first app. Removed low-contrast hard-coded marketing colors, session-led examples, inactive pricing controls, and misleading sales/login CTAs. Existing public paths remain available; /pricing now explains hosting options.
- Reused semantic theme colors and shared public primitives, added a persistent theme switch, clearer action labels, underlined text links, accessible responsive navigation, skip navigation, and focus/scroll reset between public guides. Login now explains invitations and links back home.
- Added route/theme/focus regression tests and desktop/mobile browser audits for link destinations, contrast, overflow, and sign-in handoff. Audit findings and scope are recorded in docs/public-ux-audit.md. No backend, schema, or authorization changes.
- Validation: make check and 8/8 evals, make web-check (213 tests and production build), acceptance generation/typecheck, and all 36 isolated Docker scenarios passed. Public-page browser checks cover six routes in both themes at desktop/mobile widths with 4.5:1 text/control contrast, no horizontal overflow, and working sign-in/navigation links. Desktop and mobile screenshots were visually inspected. CodeScene MCP safeguard passed with no findings.


## Theme icons and product explanations (2026-09-28)

- Replaced visible appearance text buttons in public navigation and the workspace sidebar with one shared sun/moon SVG icon control. It keeps a 44px target, keyboard interaction, a descriptive accessible name/tooltip, and the existing persisted theme preference.
- Restored useful concepts from the earlier public pages: memory-loop and connection-flow diagrams, an engram definition, a concrete decision example, a before/after explanation, and a cross-agent teammate handoff. Updated the content to match current project permissions and explicit memory capture rather than hidden session workflows or automatic live-chat synchronization.
- Added responsive semantic diagrams with theme colors, text descriptions, and decorative arrows. Horizontal desktop flows become vertical on narrow screens without shrinking text or using motion. The landing page includes the loop; How it works includes both diagrams and practical examples.
- Added icon keyboard/name/persistence and diagram-description tests; extended browser theme tests to the icons and diagram captions, with screenshots of both themes and screen sizes. Validation: make check with 8/8 evals, make web-check (214 tests and build), acceptance generation/typecheck, and all 36 Docker scenarios passed. Browser checks cover responsive diagrams, captions at 4.5:1 contrast, both icon controls, navigation, and no horizontal overflow in both themes. CodeScene MCP safeguard passed with no findings.

## Hosted user onboarding — 2026-09-28

Dashboard, simplified personal credentials, remote-agent instructions, and bearer-only browser verification implemented. Validation passed: backend/evals, 231 frontend tests/build, 37 Docker scenarios, responsive theme review, and CodeScene safeguard. Details: `docs/implementation-log.md`. Follow-ups tracked in `docs/remote-onboarding-plan.md`: lightweight client distribution, browser CLI login, and native OAuth compatibility.

## Claude Code skill — 2026-09-28

Skill and web download complete. Catalog/backend checks, 232 frontend tests, 38 Docker scenarios, eight isolated Claude behavioral cases with targeted refinements, and CodeScene passed; details are tracked in the implementation log. No schema or runtime authorization changes.

## Remote client edition — 2026-09-29

Build tags isolate client commands and dependencies while preserving the full host. Added private stdin token import, race tests, dependency gate, macOS archives, and host/client smoke coverage. Public distribution was completed in the following phase; browser pairing remains pending. No schema or authorization changes.

## Public Homebrew client — 2026-09-29

Published client 0.1.0 binaries and the separate public Homebrew formula. Both anonymous downloads match checksums; native Homebrew install/test and command coexistence passed. Host health remains 200. Backend/client checks, Homebrew style, and CodeScene safeguards passed. Intel was cross-built, not executed locally.

## Agent instruction corrections and Sentinel scope (2026-12-08)

Corrected stale references, consolidated the skill catalog, and bounded Sentinel approval and completion reporting. Documentation only. Backend checks and 8/8 deterministic evals passed; concrete path/target/symbol checks passed. CodeScene MCP authentication remains blocked; the shell-configured CLI exited 0 without report output, not a measured Markdown health score. Live agent compliance/discovery remains unverified. Details are in `docs/implementation-log.md`.

## Contributor client discovery (2026-12-08)

Verified root instruction/skill discovery in installed Codex, Claude Code, and Copilot CLIs; fixed the missing Codex skill link, Claude instruction imports, and two Copilot skill metadata failures. All 18 skills are now discovered at root. Nested Claude import expansion remains limited in the tested configuration; launch at root. Backend and eight deterministic evals passed. CodeScene MCP authentication remains unavailable; CLI delta exited 0 without report output. See `docs/agent-discovery.md` and the implementation log for exact scope.

## Instruction integrity and shared CI gates (2026-12-08)

Added the deterministic instruction checker and negative fixtures; `make check` and backend CI now include it and EvalOps. Frontend CI uses the existing lint/test/build gate. Backend, client, and frontend checks passed locally. Disabled release jobs, optional database coverage, CodeScene authentication, and hosted CI execution limits are recorded in the testing guide and implementation log. No workflow was triggered or pushed.

## Documentation navigation (2026-12-10)

Replaced stale README onboarding with host/client/operator/contributor routes, added contributor setup and a documentation index, and corrected the Node prerequisite. No runtime changes. Relative links, documented Make targets, installed CLI help, and backend checks including eight deterministic evals passed. CodeScene MCP authentication remains unavailable. Fresh installation and server deployment were not exercised in this documentation phase.

## Untrack vendored Langfuse (2026-12-11)

Removed `langfuse/` (upstream commit `afa2143`, vendored in `db0575f`) from the index; it stays ignored and in history. Source and decision recorded in `docs/env-reference.md` and AGENT.md. Documentation/index only; no runtime change. Details are in `docs/implementation-log.md`.
