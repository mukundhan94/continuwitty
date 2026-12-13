# Engram Vault - Implementation Log

> Chronological log of implementation changes by date and pass.
> See [README](../README.md) for project overview. See [todo.md](../todo.md) for the current backlog. Earlier milestone summaries are frozen in [docs/archive/migration/checkpoints/checkpoint.md](archive/migration/checkpoints/checkpoint.md).

---

## Implementation Log

### 2026-12-13 (session chat docks and governance routes)

- Added hoverable and pinnable session and action panels, header recall controls, and dedicated agent run, project access and audit routes in the session-enabled workspace. Kept the default Memories workspace unchanged.
- Preserved project pagination, access checks and confirmation prompts. Only editor and viewer roles are assignable; owners and revoked rows are read-only. Added dock and membership regression tests.
- Stabilized admin token refresh and sign-out in acceptance flows. No schema or API changes. CodeScene MCP safeguard unavailable; ran local CodeScene CLI delta against main instead.

### 2026-12-13 (session-enabled workspace routes)

- Split the optional session workspace into routed views. Kept the default Memories workspace and its project transfer flow intact.
- Validate session URLs against loaded sessions, navigate to newly continued chats, and discard project directory state on exit or account change. Added route and directory regression tests.
- Aligned session creation and lifecycle acceptance steps with the routed UI. No schema or API changes. CodeScene MCP pre-commit safeguard unavailable.
- Review follow-up: discard late chat loads, link timeline and lifecycle details in-app, and check snapshots only after refresh. Search all project pages, show default-save errors, and open the selected project's access and audit views. CodeScene MCP safeguard remained unavailable.

### 2026-12-12 (golangci-lint: unused code removed, unused/staticcheck gated)

- Removed the symbols `golangci-lint run --default=none -E unused` reported (identical
  under default, `client`, and `integration` tags): `invalidParamErrorFrame`,
  `asRegistrationError`, `mergeContextEngramIDsWithLinked`, `appendUniqueUUIDsUntilLimit`,
  `scoreLinkRecency`, `truncateUUIDs`, `fieldParserSpec`, and the test helpers
  `assertLookupRan` and `requireEqualAnyService`.
- The four reported `parseField`/`assignField` adapter methods were a false positive
  (required by a generic constraint); replaced the two engagement spec structs with one
  generic `engagementFieldSpec[T, V]` so the helper calls `parse`/`assign` directly.
- Added `.golangci.yml` (unused, staticcheck, errcheck, gosec). `make lint` now runs go vet,
  then unused + staticcheck under `integration` and `client` tags (blocking), and prints
  errcheck/gosec counts without failing; `make lint-report` lists them. A golangci-lint on PATH is used only
  when it is the pinned version; otherwise v2.11.0 is installed into `bin/`. CI installs
  golangci-lint v2.11.0 and runs `make lint-report` after `make check`.
- staticcheck: fixed S1011 (4) and QF1002 (1); disabled ST1005 (user-facing/proper-noun
  error strings) and S1016 (intentional explicit field mapping between layer types).
- Existing findings left for follow-up: errcheck 58, gosec 94.

### 2026-09-26 (Local CLI: bundled server/UI and shared MCP bridge)

- Added `continuwitty serve`, `mcp`, and `version`; source build/install targets
  bundle the React production UI and canonical database schema into one executable.
- Moved existing API wiring/adapters/tests from `cmd/api` into `internal/server`,
  leaving a compatible thin API entrypoint. Both entrypoints handle SIGINT/SIGTERM
  and drain HTTP requests before closing Postgres.
- Added SPA/static routing without swallowing API/auth paths, localhost defaults,
  and a user-local checkpoint/audit directory independent of the checkout.
- Added authenticated stdio-to-HTTP MCP forwarding with request correlation,
  bounded messages/timeouts, notification handling, and stderr diagnostics.
- Fixed an existing lifecycle test's date dependence by supplying its reference
  clock (February fixture had aged past retention when run in September).
- Validation passed: `make check` (vet, format, all Go tests, 8/8 eval cases),
  `make web-check` (147 frontend tests and production build), acceptance BDD
  generation/typecheck, and real Postgres smoke test from a temporary working
  directory including UI/login/token and two-process memory write/read.
- Docker acceptance: all 28 scenarios passed in an isolated Compose project;
  temporary containers/database volume removed afterward. Focused CLI/runtime
  race-detector tests also passed.
- `graphify update .` regenerated graph data/report but exited unsuccessfully
  because the HTML visualization exceeds its node limit; retrying with `--no-viz`
  did not bypass that limitation in the installed update command.
- No commit or release published; CodeScene pre-commit safeguard is not applicable
  until a commit is prepared. Postgres auto-start, embedded storage, Homebrew
  distribution, and active task coordination remain pending.


### 2026-03-03 (Phase 78: optional CI benchmark workflow)

1. Extended CI manual-dispatch controls:
   - added `run_query_benchmarks` boolean input to `.github/workflows/ci.yml`.
2. Added optional CI benchmark job:
   - new `query-benchmark` job runs only for `workflow_dispatch` with `run_query_benchmarks=true`.
   - job executes `make benchmark-query-score-bands` and uploads benchmark output as `query-score-band-benchmark` artifact.
3. Validation:
   - YAML parse check for `.github/workflows/ci.yml` passed via local Ruby parser.

### 2026-03-03 (Phase 77: score-band benchmark operationalization)

1. Added benchmark execution target:
   - new Makefile target `benchmark-query-score-bands` runs repository rerank/query/filter benchmarks in one command.
2. Added benchmark artifact:
   - `docs/phase77-query-score-band-benchmark.md` captures command, environment, and baseline measurements for rerank/query/filter matrix benchmarks.
3. Validation:
   - `make benchmark-query-score-bands`

### 2026-03-03 (Phase 76: score-band hardening and benchmark baseline)

1. Added repository score-band filter regression coverage:
   - new focused unit test validates combined dense/lexical/feedback/engagement/freshness/authority/composite score-band filtering behavior.
   - new focused unit test validates no-filter pass-through behavior for score-band helper paths.
2. Added repository benchmark coverage:
   - benchmark baseline added for full score-band filter matrix at 50 and 200 reranked candidates.
3. Documentation alignment:
   - roadmap and checkpoint updates now track this hardening increment in phase progression.
4. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 75: authority-signal score query band filters)

1. Added authority-signal query filter contract extensions:
   - new optional filters: `authority_signal_score_min` and `authority_signal_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded authority-signal filters and rejects inverted authority-signal windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate authority-signal filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports authority-signal score band filtering alongside other score-band filters.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for authority-signal filters.
   - repository query-runtime coverage for authority-signal filtering behavior.
   - MCP parity and validation coverage for authority-signal filter handling.
5. Documentation alignment:
   - API and MCP query docs now include authority-signal filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 74: freshness-signal score query band filters)

1. Added freshness-signal query filter contract extensions:
   - new optional filters: `freshness_signal_score_min` and `freshness_signal_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded freshness-signal filters and rejects inverted freshness-signal windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate freshness-signal filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports freshness-signal score band filtering alongside other score-band filters.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for freshness-signal filters.
   - repository query-runtime coverage for freshness-signal filtering behavior.
   - MCP parity and validation coverage for freshness-signal filter handling.
5. Documentation alignment:
   - API and MCP query docs now include freshness-signal filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 73: engagement-signal score query band filters)

1. Added engagement-signal query filter contract extensions:
   - new optional filters: `engagement_signal_score_min` and `engagement_signal_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded engagement-signal filters and rejects inverted engagement-signal windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate engagement-signal filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports engagement-signal score band filtering alongside other score-band filters.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for engagement-signal filters.
   - repository query-runtime coverage for engagement-signal filtering behavior.
   - MCP parity and validation coverage for engagement-signal filter handling.
5. Documentation alignment:
   - API and MCP query docs now include engagement-signal filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 72: feedback-signal score query band filters)

1. Added feedback-signal query filter contract extensions:
   - new optional filters: `feedback_signal_score_min` and `feedback_signal_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded feedback-signal filters and rejects inverted feedback-signal windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate feedback-signal filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports feedback-signal score band filtering alongside dense/lexical/composite score filtering.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for feedback-signal filters.
   - repository query-runtime coverage for feedback-signal filtering behavior.
   - MCP parity and validation coverage for feedback-signal filter handling.
5. Documentation alignment:
   - API and MCP query docs now include feedback-signal filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 71: lexical-overlap score query band filters)

1. Added lexical-overlap query filter contract extensions:
   - new optional filters: `lexical_overlap_score_min` and `lexical_overlap_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded lexical-overlap filters and rejects inverted lexical-overlap windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate lexical-overlap filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports lexical-overlap band filtering alongside dense/composite score filtering.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for lexical-overlap filters.
   - repository query-runtime coverage for lexical-overlap filtering behavior.
   - MCP parity and validation coverage for lexical-overlap filter handling.
5. Documentation alignment:
   - API and MCP query docs now include lexical-overlap filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 70: dense-score query band filters)

1. Added dense-score query filter contract extensions:
   - new optional filters: `dense_score_min` and `dense_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded dense-score filters and rejects inverted dense-score windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate dense-score filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now supports dense-score band filtering alongside composite-rank score filtering.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for dense-score filters.
   - repository query-runtime coverage for dense-score filtering behavior.
   - MCP parity and validation coverage for dense-score filter handling.
5. Documentation alignment:
   - API and MCP query docs now include dense-score filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 69: rank-position diagnostics in query results)

1. Extended engram query-result contracts with `rank_position`.
2. Updated repository query pipeline ranking annotation:
   - final query rows are now tagged with deterministic 1-based rank position after rerank + filtering + top-k trim.
3. Added regression coverage:
   - repository query runtime assertions now verify `rank_position`.
   - REST query-route response assertions now verify serialized `rank_position`.
   - MCP compatibility parity fixture now includes `rank_position`.
4. Documentation alignment:
   - API and MCP query docs now describe returned `rank_position`.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 68: composite-rank score query band filters)

1. Added composite-rank query filter contract extensions:
   - new optional filters: `composite_rank_score_min` and `composite_rank_score_max` (both bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded composite-rank scores and rejects inverted composite-rank windows.
   - MCP `engram.query` parser/catalog metadata now accept and validate composite-rank score filters, including min/max window coherence.
3. Added repository post-rerank filtering support:
   - query pipeline now reranks candidates, filters by composite-rank score band, then applies final top-k trimming.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for composite-rank score filters.
   - repository query-runtime coverage for composite-score filtering behavior.
   - MCP parity and validation coverage for composite-rank score filters.
5. Documentation alignment:
   - API and MCP query docs now include composite-rank filter options.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 67: rerank diagnostics transparency in query results)

1. Extended engram query-result contracts with rerank diagnostics:
   - added `composite_rank_score`, `dense_score`, `lexical_overlap_score`, `feedback_signal_score`, `engagement_signal_score`, `freshness_signal_score`, and `authority_signal_score`.
2. Updated repository rerank pipeline diagnostics:
   - rerank step now computes and stores component signals plus final composite rank score on candidate rows before sorting.
3. Added mapping fallback behavior:
   - query-result mapping now computes deterministic fallback diagnostics when score fields are absent in row payloads.
4. Added parity/regression coverage:
   - repository diagnostics and query-runtime tests now assert rerank explainability fields.
   - REST query-route response assertions now validate serialized rerank diagnostics.
   - MCP compatibility parity fixture now includes rerank diagnostics fields.
5. Documentation alignment:
   - API and MCP query docs now describe returned rerank explainability fields.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 66: semantic-distance floor query filter parity)

1. Added semantic-distance floor query contract extension:
   - new optional filter: `distance_min` (number, minimum `0`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `distance_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `distance_min`.
3. Added repository predicate support:
   - query builder now supports `embed <=> $1::vector >= ...`.
4. Added distance-window coherence behavior:
   - REST and MCP now reject inverted distance windows (`distance_min > distance_max`).
5. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `distance_min` + distance-window validation.
   - repository where-clause/parameter assertions for distance-floor predicate.
   - MCP parity and validation coverage for distance-floor/distance-window handling.
6. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 65: semantic-distance ceiling query filter parity)

1. Added semantic-distance ceiling query contract extension:
   - new optional filter: `distance_max` (number, minimum `0`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `distance_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `distance_max`.
3. Added repository predicate support:
   - query builder now supports `embed <=> $1::vector <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `distance_max`.
   - repository where-clause/parameter assertions for distance-ceiling predicate.
   - MCP parity and validation coverage for distance-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 64: query numeric-range coherence validation)

1. Added REST range-coherence validation:
   - engram query payloads now reject inverted numeric windows (`*_min > *_max`) across count and score filter pairs.
2. Added MCP range-coherence validation:
   - `engram.query` parser now rejects inverted numeric windows with invalid-parameter (`-32602`) responses.
3. Added regression coverage:
   - REST invalid request coverage for inverted numeric windows.
   - MCP validation coverage for inverted numeric windows.
4. Documentation alignment:
   - API and MCP query docs now explicitly require `min <= max` when both bounds are provided.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 63: contradiction-count floor query filter parity)

1. Added contradiction-count floor query contract extension:
   - new optional filter: `contradiction_count_min` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `contradiction_count_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `contradiction_count_min`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(contradiction_count, 0) >= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `contradiction_count_min`.
   - repository where-clause/parameter assertions for contradiction-count floor predicate.
   - MCP parity and validation coverage for contradiction-count floor filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 62: contradiction-ratio floor query filter parity)

1. Added contradiction-ratio floor query contract extension:
   - new optional filter: `contradiction_feedback_ratio_min` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `contradiction_feedback_ratio_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `contradiction_feedback_ratio_min`.
3. Added repository predicate support:
   - query builder now supports contradiction-ratio floor predicate with deterministic low-risk fallback (`0.0`) when feedback is absent.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `contradiction_feedback_ratio_min`.
   - repository where-clause/parameter assertions for contradiction-ratio floor predicate.
   - MCP parity and validation coverage for contradiction-ratio floor filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 61: useful-ratio ceiling query filter parity)

1. Added useful-ratio ceiling query contract extension:
   - new optional filter: `useful_feedback_ratio_max` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `useful_feedback_ratio_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `useful_feedback_ratio_max`.
3. Added repository predicate support:
   - query builder now supports useful-ratio ceiling predicate with deterministic fallback (`0.5`) when feedback is absent.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `useful_feedback_ratio_max`.
   - repository where-clause/parameter assertions for useful-ratio ceiling predicate.
   - MCP parity and validation coverage for useful-ratio ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 60: relevance-ceiling query filter parity)

1. Added relevance-ceiling query contract extension:
   - new optional filter: `avg_relevance_feedback_max` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `avg_relevance_feedback_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `avg_relevance_feedback_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(avg_relevance_feedback, 0.5) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `avg_relevance_feedback_max`.
   - repository where-clause/parameter assertions for relevance-ceiling predicate.
   - MCP parity and validation coverage for relevance-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 59: authority-ceiling query filter parity)

1. Added authority-ceiling query contract extension:
   - new optional filter: `source_session_quality_max` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `source_session_quality_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `source_session_quality_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(source_session_quality_score, 0.5) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `source_session_quality_max`.
   - repository where-clause/parameter assertions for authority-ceiling predicate.
   - MCP parity and validation coverage for authority-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 58: freshness-ceiling query filter parity)

1. Added freshness-ceiling query contract extension:
   - new optional filter: `freshness_score_max` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `freshness_score_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `freshness_score_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(freshness_score, 1.0) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `freshness_score_max`.
   - repository where-clause/parameter assertions for freshness-ceiling predicate.
   - MCP parity and validation coverage for freshness-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 57: access-ceiling query filter parity)

1. Added access-ceiling query contract extension:
   - new optional filter: `access_count_max` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `access_count_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `access_count_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(access_count, 0) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `access_count_max`.
   - repository where-clause/parameter assertions for access-ceiling predicate.
   - MCP parity and validation coverage for access-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 56: useful-ceiling query filter parity)

1. Added useful-ceiling query contract extension:
   - new optional filter: `useful_count_max` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `useful_count_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `useful_count_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(useful_count, 0) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `useful_count_max`.
   - repository where-clause/parameter assertions for useful-ceiling predicate.
   - MCP parity and validation coverage for useful-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 55: feedback-ceiling query filter parity)

1. Added feedback-ceiling query contract extension:
   - new optional filter: `feedback_count_max` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `feedback_count_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `feedback_count_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(feedback_count, 0) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `feedback_count_max`.
   - repository where-clause/parameter assertions for feedback-ceiling predicate.
   - MCP parity and validation coverage for feedback-ceiling filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 54: contradiction-ratio diagnostics in query result payloads)

1. Extended engram query result contracts with contradiction-ratio diagnostics:
   - added `contradiction_feedback_ratio` to `EngramQueryResult`.
2. Updated repository query result mapping:
   - result mapping now computes contradiction ratio as `contradiction_count / feedback_count` when feedback exists.
   - deterministic low-risk fallback `0.0` is returned when `feedback_count` is zero.
3. Added parity/regression coverage:
   - repository diagnostics tests now assert contradiction-ratio mapping and fallback semantics.
   - repository query runtime test now asserts contradiction-ratio field on returned results.
   - REST query-route response test now asserts serialized `contradiction_feedback_ratio`.
   - MCP compatibility parity fixture now includes contradiction-ratio diagnostics.
4. Documentation alignment:
   - API and MCP query docs now describe returned `contradiction_feedback_ratio`.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 53: contradiction-ratio query filter parity)

1. Added contradiction-ratio query contract extension:
   - new optional filter: `contradiction_feedback_ratio_max` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `contradiction_feedback_ratio_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `contradiction_feedback_ratio_max`.
3. Added repository ratio predicate support:
   - query builder now supports contradiction-ratio filtering using `contradiction_count / feedback_count` when feedback exists.
   - deterministic low-risk fallback `0.0` is applied when feedback_count is zero.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `contradiction_feedback_ratio_max`.
   - repository where-clause/parameter assertions for contradiction-ratio predicate shape.
   - MCP parity and validation coverage for contradiction-ratio filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 52: useful diagnostics in query result payloads)

1. Extended engram query result contracts with useful-signal diagnostics:
   - added `useful_count` to `EngramQueryResult`.
   - added `avg_relevance_feedback` to `EngramQueryResult`.
   - added `useful_feedback_ratio` to `EngramQueryResult`.
2. Updated repository query projection/mapping:
   - query SQL now projects `COALESCE(avg_relevance_feedback, 0.5)`.
   - result mapping now forwards `useful_count` + `avg_relevance_feedback`.
   - added deterministic ratio helper (`useful_count / feedback_count`, neutral fallback `0.5` when feedback is absent).
3. Added parity/regression coverage:
   - repository query/runtime assertions now verify useful diagnostics projection and payload mapping.
   - REST query-route response test now asserts serialized `useful_count`, `avg_relevance_feedback`, and `useful_feedback_ratio`.
   - MCP compatibility parity fixture now includes useful diagnostics fields.
4. Documentation alignment:
   - API and MCP query docs now describe returned useful diagnostics.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 51: useful-ratio query filter parity)

1. Added useful-ratio query contract extension:
   - new optional filter: `useful_feedback_ratio_min` (bounded `0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates bounded `useful_feedback_ratio_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `useful_feedback_ratio_min`.
3. Added repository ratio predicate support:
   - query builder now supports ratio filter using `useful_count / feedback_count` when feedback exists.
   - deterministic neutral fallback `0.5` is applied when feedback_count is zero.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `useful_feedback_ratio_min`.
   - repository where-clause/parameter assertions for ratio predicate shape.
   - MCP parity and validation coverage for useful-ratio filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 50: useful-signal query filter parity)

1. Added useful-signal query contract extension:
   - new optional filter: `useful_count_min` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `useful_count_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `useful_count_min`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(useful_count, 0) >= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `useful_count_min`.
   - repository where-clause/parameter assertions for useful-count predicate.
   - MCP parity and validation coverage for useful-signal filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 49: feedback-volume query filter parity)

1. Added feedback-volume query contract extension:
   - new optional filter: `feedback_count_min` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `feedback_count_min`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `feedback_count_min`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(feedback_count, 0) >= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `feedback_count_min`.
   - repository where-clause/parameter assertions for feedback-count predicate.
   - MCP parity and validation coverage for feedback-volume filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 48: query engagement diagnostics in result payloads)

1. Extended engram query result contracts with engagement diagnostics:
   - added `access_count` to `EngramQueryResult`.
   - added `freshness_score` to `EngramQueryResult`.
2. Updated repository query mapping:
   - mapped `access_count` and `freshness_score` from candidate-row projection into final query results.
3. Added parity/regression coverage:
   - repository query tests now assert engagement diagnostics in mapped results.
   - REST query-route response test now asserts serialized `access_count` and `freshness_score`.
   - MCP compatibility parity fixture now includes engagement diagnostics.
4. Documentation alignment:
   - API and MCP query docs now describe returned engagement diagnostics.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 47: query quality diagnostics in result payloads)

1. Extended engram query result contracts with feedback diagnostics:
   - added `feedback_count` to `EngramQueryResult`.
   - added `contradiction_count` to `EngramQueryResult`.
2. Updated repository query projection/mapping:
   - query SQL now projects `COALESCE(feedback_count, 0)`.
   - query-row mapping forwards `feedback_count` and `contradiction_count` to result payloads.
3. Added parity/regression coverage:
   - repository query tests now assert quality counters in mapped results.
   - REST query-route response test now asserts serialized diagnostics.
   - MCP compatibility parity fixture now includes query diagnostics fields.
4. Documentation alignment:
   - API and MCP query docs now describe returned `feedback_count` and `contradiction_count`.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 46: contradiction-aware query filter parity)

1. Added contradiction-aware query contract extension:
   - new optional filter: `contradiction_count_max` (non-negative integer) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates non-negative `contradiction_count_max`.
   - MCP `engram.query` parser and catalog metadata now accept and validate `contradiction_count_max`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(contradiction_count, 0) <= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `contradiction_count_max`.
   - repository where-clause/parameter assertions for contradiction predicate.
   - MCP parity and validation coverage for contradiction-count filter handling.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 45: feedback-aware query filter parity)

1. Added feedback-quality query contract extension:
   - new optional filter: `avg_relevance_feedback_min` (`0..1`) on engram query payloads.
2. Added REST/MCP validation and parser parity:
   - REST query decode now validates `avg_relevance_feedback_min` bounds.
   - MCP `engram.query` parser and catalog metadata now accept and validate `avg_relevance_feedback_min`.
3. Added repository predicate support:
   - query builder now supports `COALESCE(avg_relevance_feedback, 0.5) >= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `avg_relevance_feedback_min`.
   - repository where-clause/parameter assertions for the new predicate.
   - MCP parity and validation coverage for the new filter.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`

### 2026-03-03 (Phase 44: authority transparency + fallback calibration)

1. Expanded feedback-driven authority calibration:
   - feedback authority updates now resolve from prioritized signals:
     - normalized `relevance_score` when present.
     - `integration_depth` mapping when relevance is omitted.
     - `feedback_type` fallback when both are absent.
   - authority updates remain bounded in `0..1` and continue to use deterministic running-average aggregation.
2. Exposed authority signal in query response payloads:
   - `models.EngramQueryResult` now includes `source_session_quality_score`.
   - repository query result mapping now forwards `source_session_quality_score` to REST and MCP consumers.
3. Added regression coverage:
   - repository authority-signal normalization coverage for precedence/fallback behavior.
   - REST query-route response coverage for serialized `source_session_quality_score`.
   - MCP compatibility parity coverage for authority-score response payloads.
4. Updated roadmap/checkpoint alignment:
   - added Phase 44 section in `Plan.md`.
   - added Phase 44 tracker and completion timeline updates in `migration/checkpoints/checkpoint.md`.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./internal/models -count=1`
   - `make lint`

### 2026-03-03 (Phase 43: authority-threshold query filter parity)

1. Added authority-aware query contract extension:
   - new optional filter: `source_session_quality_min` (`0..1`) on engram query payloads.
2. Added REST/MCP validation + parser parity:
   - REST query decode now validates `source_session_quality_min` bounds.
   - MCP `engram.query` parser and catalog metadata now accept and validate `source_session_quality_min`.
3. Added repository query predicate support:
   - query builder now supports `COALESCE(source_session_quality_score, 0.5) >= ...`.
4. Added regression coverage:
   - API invalid-filter and parsed-request assertions for `source_session_quality_min`.
   - repository where-clause and parameter assertions for the new predicate.
   - MCP parity and validation coverage for the new filter.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker` -> `26 passed`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 42: source-session authority scoring baseline)

1. Added schema baseline for authority scoring on engrams:
   - `engrams.source_session_quality_score` (`0.0-1.0`, default `0.5`).
   - idempotent check constraint `engrams_source_session_quality_score_check`.
   - index added: `engrams_source_session_quality_idx`.
2. Integrated authority into retrieval reranking:
   - engram query candidate SQL now selects `COALESCE(source_session_quality_score, 0.5)`.
   - composite rerank scoring now includes `authorityScore` as a bounded signal.
3. Added deterministic authority calibration from feedback:
   - feedback persistence update now adjusts `source_session_quality_score` when `relevance_score` is supplied.
4. Added regression coverage:
   - rerank ordering test for authority signal influence.
   - query-shape assertions for authority column projection.
   - feedback SQL assertions for authority update path.
5. Validation:
   - `go test ./internal/repository ./cmd/api ./internal/api ./internal/mcp -count=1`
   - `make lint`

### 2026-03-03 (Phase 41 closeout: integration-depth feedback signal)

1. Extended explicit feedback contracts with optional `integration_depth` across REST + MCP:
   - accepted values: `mentioned`, `elaborated`, `contradicted`, `ignored`.
   - REST decode path now validates `integration_depth` and returns explicit bad-request detail on invalid input.
   - MCP `engram.feedback` parser and catalog schema now validate/document `integration_depth`.
2. Added schema/model support for integration depth:
   - `engram_feedback.integration_depth` column + idempotent enum check constraint.
   - index added: `engram_feedback_integration_depth_created_idx`.
   - `EngramFeedbackRecord` now returns optional `integration_depth`.
3. Updated repository and runtime forwarding:
   - feedback repository input + SQL write/read paths now persist optional `integration_depth`.
   - API and MCP adapters now forward `integration_depth` end-to-end.
4. Updated roadmap/docs parity:
   - `Plan.md` Phase 41 marked completed.
   - API/MCP reference docs updated for `integration_depth`.
5. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`

### 2026-03-03 (Phase 41 continuation: session-scoped feedback attribution)

1. Extended feedback event contracts with optional `session_id` across REST + MCP:
   - REST feedback payload now accepts optional `session_id` (UUID).
   - MCP `engram.feedback` now accepts optional `session_id` with schema/parser validation.
2. Added persistence support for session attribution:
   - `engram_feedback` now stores optional `session_id` (`chat_sessions` FK, `ON DELETE SET NULL`).
   - added `engram_feedback_session_created_idx` for session-scoped feedback retrieval paths.
3. Updated repository write path and response model:
   - repository input now forwards optional `session_id`.
   - feedback record payload now returns optional `session_id`.
4. Validation:
   - `go test ./internal/repository ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker` -> `26 passed`

### 2026-03-03 (Phase 41 kickoff: explicit feedback relevance enrichment)

1. Extended explicit feedback contracts with optional `relevance_score` (`1-5`) across REST + MCP:
   - REST payload model now accepts `relevance_score`.
   - MCP `engram.feedback` parser + compatibility request schema now accept and validate `relevance_score`.
2. Added schema/model support for richer feedback signals:
   - `engrams.feedback_count` and `engrams.avg_relevance_feedback`.
   - optional `engram_feedback.relevance_score` with DB check constraint.
   - `EngramFeedbackRecord` now includes:
     - `relevance_score`
     - `feedback_count`
     - `avg_relevance_feedback`
3. Updated feedback persistence and aggregation logic:
   - feedback write path now persists optional per-event `relevance_score`.
   - aggregate update now increments `feedback_count` and updates `avg_relevance_feedback` when score is supplied.
4. Updated docs and schema discoverability:
   - API reference now includes `POST /api/v1/engrams/{engram_id}/feedback` with optional relevance score.
   - MCP guide and tool catalog metadata now document `relevance_score`.
5. Validation:
   - `go test ./internal/models ./internal/repository ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker` -> `26 passed`

### 2026-03-03 (Phase 40 hardening: MCP catalog/schema parity for scoped curation refresh)

1. Updated MCP tool metadata for `engram.curation_refresh_links`:
   - `internal/mcp/catalog_metadata_data.go` now exposes optional `project_id` in input schema.
2. Added compatibility schema regression coverage:
   - `internal/mcp/compatibility_service_test.go` now asserts `engram_curation_refresh_links` includes `project_id` in `tools/list` metadata.
3. Updated reference docs to match runtime behavior:
   - `docs/mcp-guide.md` now documents optional scoped `project_id` behavior.
   - `docs/api-reference.md` now documents scoped `project_id` matching for admin link-curation refresh route.
4. Validation:
   - `go test ./internal/mcp -count=1`

### 2026-03-03 (Phase 40 hardening: acceptance coverage for scoped link-curation refresh)

1. Extended Phase 40 acceptance feature in `acceptance-tests/features/phase40-curation-mock.feature`:
   - added scenario: "Link hygiene refresh rejects mismatched project scope".
2. Added step support in `acceptance-tests/src/steps/phase40-curation-mock.steps.ts`:
   - refresh helper now supports scoped payloads.
   - happy-path link refresh now sends scoped `project_id`.
   - mismatch scenario asserts HTTP `400` and detail:
     - `project_id does not match target engram project`.
3. Validation:
   - `make acceptance-bddgen`
   - `make acceptance-typecheck`
   - `make acceptance-test-mock-docker` -> `26 passed`

### 2026-03-03 (Phase 40 hardening: scoped project guard for link-curation refresh)

1. Added scoped project enforcement for link-curation refresh in `internal/admin/service_link_curation.go`:
   - `EngramLinkCurationSuggestionRefreshRequest` now accepts optional `project_id`.
   - refresh now returns `ErrProjectScopeMismatch` when scoped `project_id` does not match the source engram project.
2. Extended REST + MCP parity for scoped refresh:
   - REST route `POST /api/v1/admin/memory/engrams/{engram_id}/links/curation/refresh` now accepts optional `project_id` and forwards it to service.
   - MCP `engram.curation_refresh_links` now accepts optional `project_id` and forwards scope through compatibility dispatch + runtime adapter.
3. Extended bad-request error mapping:
   - REST admin error writer now maps `ErrProjectScopeMismatch` to HTTP `400`.
   - MCP dispatch now maps `ErrProjectScopeMismatch` to invalid-params response.
4. Added regression coverage:
   - admin service mismatch guard test.
   - REST refresh-route payload forwarding + mismatch-to-400 test.
   - MCP parity/validation tests for `project_id` forwarding and mismatch error mapping.
5. Validation:
   - `go test ./internal/admin ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 40 continuation: MCP parity for link-curation refresh)

1. Added MCP tool support for on-demand link curation refresh:
   - new tool: `engram.curation_refresh_links`
   - dispatch parses admin-only inputs (`source_engram_id`, optional hygiene controls) and returns `curation_refresh` payload.
2. Extended MCP compatibility contracts:
   - added `EngramCurationRefreshService` plus request/response types in `internal/mcp/compatibility_service.go`.
   - wired dispatch handler registration, tool catalog visibility, and metadata schema entries.
3. Added runtime adapter wiring:
   - `cmd/api/mcp_engram_admin_curation_adapter.go` now bridges MCP refresh requests to `admin.Service.RefreshEngramLinkCurationSuggestions`.
   - `cmd/api/main.go` now injects `EngramCurationRefresh` dependency into compatibility service construction.
4. Added MCP regression coverage:
   - `internal/mcp/compatibility_service_engram_curation_refresh_test.go` validates direct/tools-call parity, request mapping, admin-only enforcement, input validation, and service error mapping.
5. Validation:
   - `go test ./internal/mcp ./cmd/api -count=1`

### 2026-03-03 (Phase 40 continuation: on-demand admin link-curation refresh route)

1. Added on-demand link curation refresh workflow in `internal/admin/service_link_curation.go`:
   - new service method `RefreshEngramLinkCurationSuggestions` generates link hygiene recommendations for one source engram and persists deduped `suggested` link curation rows.
   - persisted payload dedupe key uses (`link_id`, `target_engram_id`, `suggested_action`) to avoid duplicate pending records.
   - skips auto-archived hygiene action (`archive_stale_low_value`) while preserving actionable/manual-review link curation suggestions.
2. Extended admin service dependencies/contracts in `internal/admin/service.go`:
   - added `EngramLinkCurationSuggestionRefreshRequest/Response`.
   - added `recommendLinkHygiene` dependency with graph-service default binding.
3. Added admin REST route in `internal/api`:
   - `POST /api/v1/admin/memory/engrams/{engram_id}/links/curation/refresh`
   - payload supports optional hygiene controls (`include_archived`, `limit`, `stale_after_days`, `low_value_threshold`).
4. Expanded test coverage:
   - `internal/admin/service_link_curation_test.go` for create/dedupe/not-found behavior.
   - `internal/api/admin_memory_curation_routes_test.go` for refresh route actor/payload forwarding and validation.
   - `acceptance-tests/features/phase40-curation-mock.feature` + steps now validate on-demand link refresh generates actionable `link` curation suggestions and `status=applied` succeeds.
5. Code health refactors:
   - refactored duplicated acceptance/action assertions and API route tests to satisfy CodeScene duplication gates.
   - split admin refresh route payload tests into a dedicated file to keep test modules below CodeScene duplication thresholds.
6. Validation:
   - `go test ./internal/admin ./internal/api -count=1`
   - `make acceptance-bddgen`
   - `make acceptance-typecheck`
   - `make acceptance-test-mock-docker` -> `25 passed`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 40 continuation: conflict-review link curation apply support)

1. Extended link curation apply-action handling in `internal/admin/service_curation.go`:
   - `status=applied` for `suggestion_type=link` now treats `review_relation_conflict` as an actionable link-archive workflow.
   - this aligns generated link curation suggestions with apply behavior so conflict-review suggestions no longer fail as unsupported.
2. Expanded regression coverage in `internal/admin/service_curation_test.go`:
   - added apply-path test for `review_relation_conflict`.
   - retained unsupported-action rejection by asserting unknown link actions still return `ErrMemoryCurationSuggestionApplyUnsupported`.
3. Validation:
   - `go test ./internal/admin -count=1`

### 2026-03-03 (Phase 40 continuation: scheduled link-hygiene curation persistence)

1. Extended scheduled hygiene execution in `cmd/api/chat_link_reinforcement.go`:
   - successful reinforcement hygiene runs now persist `suggestion_type=link` curation records for non-auto-archived recommendations.
   - link curation payloads include source/target/link identifiers, suggested action, hygiene category/severity/score, and detail metadata.
   - pending-suggestion dedupe now reuses payload identity (`link_id`, `target_engram_id`, `suggested_action`) to avoid duplicate suggestions across repeated scheduler runs.
2. Added targeted regression coverage in `cmd/api/chat_link_reinforcement_test.go`:
   - validates mixed auto-archive + manual-review recommendation handling.
   - validates dedupe behavior when matching pending link curation suggestions already exist.
3. Code health refactor:
   - decomposed curation persistence workflow into focused helpers to keep complexity and argument count within CodeScene gates.
4. Validation:
   - `go test ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 40 continuation: link-applied curation orchestration)

1. Extended curation apply behavior for link suggestions in `internal/admin/service_curation.go`:
   - `status=applied` now supports `suggestion_type=link` payloads with archive-oriented hygiene actions.
   - archive actions dispatch through link archive workflow using payload `link_id`.
   - unsupported/non-archive link actions return `ErrMemoryCurationSuggestionApplyUnsupported`.
2. Expanded regression coverage:
   - admin service tests for link-archive apply success and unsupported-link-action rejection.
   - REST route test for bad-request mapping of unsupported apply workflow.
   - MCP compatibility test for unsupported apply error mapping.
3. Validation:
   - `go test ./internal/admin ./internal/api ./internal/mcp -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 40 continuation: applied-side-effect benchmark expansion)

1. Expanded curation benchmark suite in `internal/admin/service_curation_benchmark_test.go`:
   - `BenchmarkActionMemoryCurationSuggestionAppliedConsolidate`
   - `BenchmarkActionMemoryCurationSuggestionAppliedContradiction`
2. Updated benchmark artifact in `docs/phase40-curation-benchmark.md`:
   - refreshed command and benchmark table to include applied-side-effect baselines.
3. Validation:
   - `go test ./internal/admin -run '^$' -bench 'Benchmark(ActionMemoryCurationSuggestion|ActionMemoryCurationSuggestionAppliedConsolidate|ActionMemoryCurationSuggestionAppliedContradiction|SyncConsolidationCurationSuggestions(50Candidates|200Candidates))$' -benchmem`

### 2026-03-03 (Phase 40 continuation: applied-cascade acceptance coverage)

1. Extended Phase 40 acceptance feature with downstream-apply scenario:
   - `acceptance-tests/features/phase40-curation-mock.feature`
   - new scenario validates `status=applied` curation actions for both consolidation and contradiction paths.
2. Added step coverage in `acceptance-tests/src/steps/phase40-curation-mock.steps.ts`:
   - verifies curation payload references contain downstream record ids.
   - actions both curation suggestions with `status=applied`.
   - asserts applied curation status records include action audit fields.
   - asserts downstream records transition as expected:
     - consolidation suggestion `status=merged`
     - contradiction alert `status=resolved` with resolver metadata.
3. Validation:
   - `make acceptance-bddgen`
   - `make acceptance-typecheck`
   - `make acceptance-test-mock-docker` -> `24 passed`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Phase 40 continuation: curation applied-status orchestration)

1. Extended curation action behavior in `internal/admin/service_curation.go`:
   - `status=applied` now loads the targeted curation suggestion and executes deterministic downstream actions before status transition.
   - `consolidate` suggestions dispatch consolidation action as `merged`.
   - `contradiction` suggestions dispatch contradiction-alert resolve as `resolved`.
2. Added repository read primitive:
   - `GetMemoryCurationSuggestion` in `internal/repository/memory_curation_suggestions.go`.
   - regression coverage for get-by-id + project scope in `internal/repository/memory_curation_suggestions_test.go`.
3. Expanded regression coverage:
   - admin service curation tests for apply-side-effect dispatch and invalid payload rejection.
   - REST route test for bad-request mapping of invalid curation payload actions.
   - MCP compatibility test for payload-invalid error mapping.
4. Validation:
   - `go test ./internal/admin ./internal/repository ./internal/api ./internal/mcp -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker` -> `23 passed`
   - CodeScene `pre_commit_code_health_safeguard`: `quality_gates=passed`

### 2026-03-03 (Code health refactor: acceptance step argument-shape cleanup)

1. Refactored acceptance step helper signatures in:
   - `acceptance-tests/src/steps/phase38-contradiction-mock.steps.ts`
   - `acceptance-tests/src/steps/phase40-curation-mock.steps.ts`
2. Replaced multi-string helper arguments with structured input objects to reduce string-heavy argument density while preserving scenario behavior.
3. Validation:
   - `make acceptance-typecheck`
   - `make acceptance-test-mock-docker` -> `23 passed`
   - CodeScene `analyze_change_set` against `origin/migrate`: `quality_gates=passed`

### 2026-03-03 (Phase 39 closeout: complex temporal/engagement/trace benchmark coverage)

1. Added Phase 39 repository benchmark coverage in `internal/repository/engram_benchmark_test.go`:
   - `BenchmarkBuildEngramQueryWhereComplexTemporalEngagementTrace`
   - `BenchmarkBuildEngramQueryWhereComplexFilterMatrix`
2. Added benchmark artifact in `docs/phase39-query-benchmark.md`:
   - command, environment, `ns/op`, memory, and allocation profiles.
3. Validation:
   - `go test ./internal/repository -run '^$' -bench 'Benchmark(BuildEngramQueryWhereComplexTemporalEngagementTrace|BuildEngramQueryWhereComplexFilterMatrix)$' -benchmem`

### 2026-03-03 (Phase 40 closeout: curation benchmark baseline)

1. Added Phase 40 benchmark suite in `internal/admin/service_curation_benchmark_test.go`:
   - `BenchmarkActionMemoryCurationSuggestion`
   - `BenchmarkSyncConsolidationCurationSuggestions50Candidates`
   - `BenchmarkSyncConsolidationCurationSuggestions200Candidates`
2. Captured benchmark artifact in `docs/phase40-curation-benchmark.md`:
   - command, environment, `ns/op`, memory, and allocation profiles.
3. Validation:
   - `go test ./internal/admin -run '^$' -bench 'Benchmark(ActionMemoryCurationSuggestion|SyncConsolidationCurationSuggestions(50Candidates|200Candidates))$' -benchmem`

### 2026-03-03 (Phase 40 continuation: curation acceptance coverage)

1. Added deterministic acceptance coverage for Phase 40 curation flows:
   - feature: `acceptance-tests/features/phase40-curation-mock.feature`
   - steps: `acceptance-tests/src/steps/phase40-curation-mock.steps.ts`
2. Scenario validates end-to-end curation behavior:
   - seeds deterministic consolidation + contradiction prerequisites.
   - triggers consolidation/contradiction refresh workflows.
   - asserts generated curation type coverage (`consolidate`, `contradiction`).
   - actions one curation suggestion to `accepted`.
   - verifies accepted-list payload includes actioned record + audit fields.
3. Validation:
   - `make acceptance-bddgen`
   - `make acceptance-typecheck`
   - `make acceptance-test-mock-docker` -> `23 passed`

### 2026-03-03 (Phase 40 continuation: deterministic curation-generation hooks)

1. Added deterministic curation-generation sync in admin service:
   - new generation helpers in `internal/admin/service_curation_generation.go`.
   - `RefreshEngramConsolidationSuggestions` now rebuilds type `consolidate` curation suggestions from current `suggested` consolidation candidates.
   - `RefreshEngramContradictionAlerts` now rebuilds type `contradiction` curation suggestions from current `open` contradiction alerts.
2. Added repository reset primitive for deterministic rebuild:
   - `ResetSuggestedMemoryCurationSuggestions` with optional project scope and per-type filtering.
   - regression coverage added in `internal/repository/memory_curation_suggestions_test.go`.
3. Added generation-focused admin tests:
   - `internal/admin/service_curation_generation_test.go`.
   - updated refresh tests to assert/allow curation hook behavior.
4. Validation:
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`

### 2026-03-03 (Phase 40 continuation: memory curation suggestion API + MCP list/action parity)

1. Added admin memory service workflows for curation suggestion review/action:
   - `internal/admin/service_curation.go`:
     - `ListMemoryCurationSuggestions`
     - `ActionMemoryCurationSuggestion`
   - new admin-domain errors and request contracts in `internal/admin/service.go`.
2. Added admin REST routes for curation suggestion management:
   - `GET /api/v1/admin/memory/engrams/curation/suggestions`
   - `POST /api/v1/admin/memory/engrams/curation/suggestions/{suggestion_id}/action`
   - route parsing supports `project_id`, `session_id`, `suggestion_type`, `status`, paging.
3. Added MCP curation tooling parity:
   - `engram.curation_list`
   - `engram.curation_action`
   - compatibility dispatch parsers/handlers, catalog metadata entries, handler registration, and token project-policy coverage.
4. Added MCP runtime adapters in `cmd/api` for memory-admin service bridging:
   - `newMCPEngramCurationListAdapter`
   - `newMCPEngramCurationActionAdapter`
5. Added regression coverage:
   - admin service tests: `internal/admin/service_curation_test.go`
   - admin route tests: `internal/api/admin_memory_curation_routes_test.go`
   - MCP compatibility tests:
     - `internal/mcp/compatibility_service_engram_curation_list_test.go`
     - `internal/mcp/compatibility_service_engram_curation_action_test.go`
6. Validation:
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`

### 2026-03-03 (Phase 40 kickoff: memory curation suggestion schema/model/repository baseline)

1. Added schema baseline in `db/init/001_schema.sql`:
   - new table `memory_curation_suggestions`.
   - type/status checks:
     - `suggestion_type`: `auto_save`, `consolidate`, `contradiction`, `link`
     - `status`: `suggested`, `accepted`, `rejected`, `applied`
   - indexes:
     - `memory_curation_suggestions_project_status_idx`
     - `memory_curation_suggestions_session_type_idx`
2. Added model contracts in `internal/models/memory_curation_suggestion.go`:
   - `MemoryCurationSuggestionType` + parse helper.
   - `MemoryCurationSuggestionStatus` + parse helper.
   - `MemoryCurationSuggestion` persisted record shape.
3. Added repository baseline in `internal/repository/memory_curation_suggestions.go`:
   - `CreateMemoryCurationSuggestion`
   - `ListMemoryCurationSuggestions`
   - `ApplyMemoryCurationSuggestionAction`
   - normalized validation for project/reason/confidence/status inputs.
4. Added repository regression coverage in `internal/repository/memory_curation_suggestions_test.go`:
   - create defaults.
   - list filters + argument wiring.
   - action transition success, invalid status, and missing suggestion handling.
5. Validation:
   - `go test ./internal/models ./internal/repository -count=1`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`

### 2026-03-03 (Phase 39 extension: trace-aware relation/depth query constraints)

1. Extended engram query contracts with trace-aware filters:
   - `relation_type`
   - `trace_depth`
2. Added repository trace filter support:
   - `internal/repository/engram.go` now applies depth-1 `EXISTS` filtering over active `engram_links`.
   - optional `relation_type` filtering is applied within trace constraints.
3. Added REST + MCP parity:
   - `internal/api/session_engrams.go` validates relation/trace filter contracts and defaults `trace_depth` to `1` when `relation_type` is provided.
   - `internal/mcp/compatibility_dispatch_engram_query_support.go` parses/validates `relation_type` + `trace_depth` and applies the same default.
   - `internal/mcp/catalog_metadata_data.go` exposes the new `engram.query` schema fields.
4. Added regression coverage:
   - repository SQL/parameter coverage in `internal/repository/engram_unit_test.go`.
   - MCP parity/validation coverage in `internal/mcp/compatibility_service_engram_query_test.go`.
   - session route request parsing/validation coverage in `internal/api/session_engrams_test.go`.
5. Validation:
   - `go test ./internal/models ./internal/repository ./internal/mcp ./internal/api -count=1`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`

### 2026-03-03 (Phase 39 extension: recall/timeline temporal windows)

1. Extended engram query contracts with recall/timeline window filters:
   - `last_accessed_after`
   - `last_accessed_before`
   - `freshness_computed_after`
   - `freshness_computed_before`
2. Added repository query support:
   - `internal/repository/engram.go` now applies optional predicates on:
     - `COALESCE(last_accessed_at, created_at)`
     - `COALESCE(freshness_last_computed_at, created_at)`
3. Added REST + MCP parity:
   - `internal/api/session_engrams.go` validates temporal window ordering for:
     - created window
     - last-accessed window
     - freshness-computed window
   - `internal/mcp/compatibility_dispatch_engram_query_support.go` parses and validates the same windows.
   - `internal/mcp/catalog_metadata_data.go` exposes the new `engram.query` arguments.
4. Added regression coverage:
   - repository SQL/placeholder/arg coverage in `internal/repository/engram_unit_test.go`.
   - MCP parity/validation coverage in `internal/mcp/compatibility_service_engram_query_test.go`.
   - session route parsing/validation coverage in `internal/api/session_engrams_test.go`.
5. Validation:
   - `go test ./internal/models ./internal/repository ./internal/mcp ./internal/api -count=1`

### 2026-03-03 (Phase 39 extension: temporal query filters for engagement + freshness)

1. Extended engram query contracts with temporal/engagement filters:
   - `internal/models/engram.go` now includes:
     - `access_count_min`
     - `freshness_score_min`
2. Added repository query support:
   - `internal/repository/engram.go` now applies optional predicates:
     - `COALESCE(access_count, 0) >= access_count_min`
     - `COALESCE(freshness_score, 1.0) >= freshness_score_min`
3. Added MCP `engram.query` parser + catalog support:
   - `internal/mcp/compatibility_dispatch_engram_query_support.go` parses and validates the new filters.
   - `internal/mcp/catalog_metadata_data.go` exposes schema metadata for both arguments.
4. Added regression coverage:
   - repository SQL/placeholder/arg coverage in `internal/repository/engram_unit_test.go`.
   - MCP parity/validation coverage in `internal/mcp/compatibility_service_engram_query_test.go`.
5. Validation:
   - `go test ./internal/models ./internal/repository ./internal/mcp -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`
   - CodeScene scores on touched Go files: `10.0`

### 2026-03-03 (Phase 39 kickoff: cost-aware context token budget baseline)

1. Added bounded context-budget controls to chat send workflows:
   - new optional `context_token_budget` in `chat.ChatMessageCreateRequest`.
   - forwarded from MCP `chat.send_message` params via `SessionMessageSendRequest` and message-send adapters.
2. Added cost-aware context assembly enforcement:
   - `internal/chat/context_token_budget.go` introduces deterministic token estimation and section-budget truncation helpers.
   - `AssembleChatContext` now applies bounded markdown assembly using normalized token budgets.
3. Added retrieval-audit budget diagnostics in chat context metadata:
   - `context_token_budget`
   - `context_token_estimate`
   - `context_token_truncated`
4. Updated tool schema metadata:
   - `internal/mcp/catalog_metadata_data.go` now advertises `context_token_budget` for `chat.send_message`.
5. Added regression tests:
   - context-budget unit coverage in `internal/chat/context_token_budget_test.go`.
   - context-budget assembly audit coverage in `internal/chat/context_budget_assembly_test.go`.
   - message runtime forwarding coverage in `internal/chat/message_runtime_test.go`.
   - REST forwarding coverage in `internal/api/chat_api_messages_test.go`.
   - MCP forwarding/validation coverage in:
     - `internal/mcp/compatibility_service_chat_send_message_test.go`
     - `internal/mcp/compatibility_service_chat_send_message_stream_test.go`
6. Validation:
   - `go test ./internal/chat ./internal/mcp ./internal/api ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - `make acceptance-test-mock-docker`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`
   - CodeScene scores on touched Go files: `10.0`

### 2026-03-03 (Phase 38 closeout: contradiction quality acceptance enabled in default mock gate)

1. Fixed contradiction-link create SQL defect in `internal/repository/engram_links.go`:
   - `source_engram` and `target_engram` CTE membership filters referenced aliased columns without aliasing the `FROM engrams` relation.
   - updated CTEs to `FROM engrams source_engram` / `FROM engrams target_engram`, removing PostgreSQL missing-from-clause failures that surfaced as `500` in contradiction seed workflows.
2. Added regression guard in `internal/repository/engram_links_test.go`:
   - create-link SQL assertions now require explicit source/target CTE aliases.
3. Enabled contradiction warning quality scenario in default deterministic acceptance suite:
   - `acceptance-tests/features/phase38-contradiction-mock.feature` now includes `@mock` tag.
4. Validation:
   - targeted repo tests: `go test ./internal/repository -run 'TestCreateEngramLinkReturnsRecord|TestCreateEngramLinkReturnsDuplicateError' -count=1`
   - contradiction quality scenario: `ACCEPTANCE_BDD_TAGS='@phase38' docker compose --profile acceptance up --build --force-recreate --abort-on-container-exit acceptance-tests`
   - deterministic acceptance gate: `make acceptance-test-mock-docker`
   - backend quality gates: `make lint`, `make test-unit`

### 2026-03-03 (Phase 38 benchmark pass: contradiction warning synthesis latency baseline)

1. Added contradiction warning microbenchmarks in `internal/chat/context_contradictions_benchmark_test.go`:
   - `BenchmarkBuildContradictionWarnings50Paths`
   - `BenchmarkBuildContradictionWarnings200Paths`
2. Captured benchmark artifact in `docs/phase38-contradiction-benchmark.md`:
   - command, environment, measured `ns/op`, memory, and allocation profiles.
3. Added phase-scoped acceptance benchmark scenario scaffolding:
   - `acceptance-tests/features/phase38-contradiction-mock.feature`
   - `acceptance-tests/src/steps/phase38-contradiction-mock.steps.ts`
   - tagged for explicit Phase 38 runs (`@phase38`) and excluded from default `@mock` CI gate while contradiction-link seed path investigation continues.
4. Validation:
   - `go test ./internal/chat -run '^$' -bench 'BenchmarkBuildContradictionWarnings(50Paths|200Paths)$' -benchmem`
   - `make acceptance-bddgen`
   - `make acceptance-typecheck`
   - `make acceptance-test-mock`

### 2026-03-03 (Phase 38 continuation: contradiction alert admin API + MCP maintenance parity)

1. Added contradiction alert maintenance workflows in admin service:
   - new contracts and methods:
     - `RefreshEngramContradictionAlerts`
     - `ListEngramContradictionAlerts`
     - `ResolveEngramContradictionAlert`
   - repository dependency wiring for contradiction refresh/list/resolve paths.
   - admin-domain validation/not-found errors for contradiction resolve workflows.
2. Added admin REST routes for contradiction alerts:
   - `POST /api/v1/admin/memory/engrams/contradictions/refresh`
   - `GET /api/v1/admin/memory/engrams/contradictions/alerts`
   - `POST /api/v1/admin/memory/engrams/contradictions/alerts/{alert_id}/resolve`
   - route/query/payload validation for contradiction status (`open|resolved|dismissed`) with resolve-path guardrails (`resolved|dismissed` only).
3. Added MCP contradiction maintenance tools:
   - `engram.refresh_contradictions`
   - `engram.contradiction_list`
   - `engram.contradiction_resolve`
   - end-to-end MCP compatibility wiring: tool parsing, dispatch handlers, dependency interfaces, runtime dependencies, token project-policy scoping, and catalog metadata.
4. Added adapters and tests:
   - admin service tests in `internal/admin/service_contradiction_test.go`.
   - admin REST contradiction route tests in `internal/api/admin_memory_contradiction_routes_test.go`.
   - MCP compatibility tests:
     - `internal/mcp/compatibility_service_engram_refresh_contradictions_test.go`
     - `internal/mcp/compatibility_service_engram_contradiction_list_test.go`
     - `internal/mcp/compatibility_service_engram_contradiction_resolve_test.go`
   - API + MCP docs updated (`docs/api-reference.md`, `docs/mcp-guide.md`).
5. Validation:
   - `go test ./internal/admin ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`
   - CodeScene scores on touched Go files: `10.0` (catalog metadata data file reports `None` in score API).

### 2026-03-03 (Phase 38 continuation: contradiction alert persistence baseline)

1. Added contradiction alert persistence schema in `db/init/001_schema.sql`:
   - new `engram_contradiction_alerts` table keyed by `alert_id` + deterministic `alert_hash`.
   - status lifecycle (`open`/`resolved`/`dismissed`), contradiction link references, confidence, and resolve metadata.
   - supporting indexes for hash uniqueness, project/status recency reads, source-target lifecycle lookups, and link-id GIN lookup.
2. Added contradiction alert domain model in `internal/models/engram_contradiction.go`:
   - `ContradictionAlertStatus` enum with parser validation.
   - `EngramContradictionAlert` record used by repository + future API/MCP surfaces.
3. Added repository workflows in `internal/repository/engram_contradiction_alerts.go`:
   - `RefreshContradictionAlerts` groups active `contradicts` links and upserts deterministic alerts.
   - `ListContradictionAlerts` supports optional project/status filters and pagination.
   - `ResolveContradictionAlert` supports `resolved`/`dismissed` transitions for open alerts.
4. Added tests:
   - `internal/repository/engram_contradiction_alerts_test.go` for refresh/list/resolve behavior, filter forwarding, status validation, and missing-row handling.
   - `internal/models/engram_contradiction_test.go` for status parser coverage.
5. Validation:
   - `go test ./internal/models ./internal/repository -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene `pre_commit_code_health_safeguard`: `passed`
   - CodeScene scores: touched Go files `10.0`.

### 2026-03-03 (Phase 38 kickoff: contradiction warning baseline for chat + MCP)

1. Added contradiction trace metadata in linked-recall path assembly:
   - `internal/chat/context_links_trace.go` now marks contradiction-bearing paths when any traversed link relation is `contradicts`.
   - `EngramTracePath` now carries:
     - `has_contradiction`
     - `contradicting_link_ids`
2. Added contradiction warning synthesis in assembled chat context:
   - new warning model in `internal/chat/context.go`:
     - `ChatContradictionWarning`
     - `AssembledChatContext.contradiction_warnings`
   - new warning builder module `internal/chat/context_contradictions.go` with severity mapping and deterministic ordering.
3. Added response-payload parity across runtime surfaces:
   - `internal/chat/service.go`: send response now includes `contradiction_warnings`.
   - `internal/chat/message_runtime.go`: stream `meta`/`done` payloads now include `contradiction_warnings`.
   - `internal/mcp/compatibility_service.go` + `cmd/api/mcp_message_send_adapter.go`: MCP send-message response now forwards `contradiction_warnings`.
4. Expanded tests:
   - `internal/chat/context_test.go` now covers contradiction-warning generation for `contradicts` trace paths.
   - `internal/chat/message_runtime_test.go` and `internal/chat/service_test.go` now assert contradiction-warning propagation in send/stream payloads.
   - split linked-recall helper content into `internal/chat/context_linked_helpers_test.go` to keep test-module size maintainable and preserve code-health thresholds.
5. Roadmap and docs alignment:
   - `Plan.md`: added Phase 38 section and marked as in-progress with delivered baseline + remaining scope.
   - `migration/checkpoints/checkpoint.md`: added Phase 38 progress tracker and current-state summary.
   - `docs/api-reference.md` and `docs/mcp-guide.md`: chat response metadata now documents `contradiction_warnings`.
6. Validation:
   - `go test ./internal/chat ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 36 closeout: engagement/freshness weighting calibration + latency benchmarks)

1. Calibrated retrieval reranking with engagement/freshness signals:
   - `internal/repository/engram_store.go` now includes:
     - `COALESCE(access_count, 0) AS access_count`
     - `COALESCE(freshness_score, 1.0) AS freshness_score`
   - composite ranking weights now include five deterministic factors:
     - dense `0.55`
     - lexical `0.20`
     - feedback `0.10`
     - engagement `0.10`
     - freshness `0.05`
2. Refactored ranking logic into focused module for maintainability and code health:
   - moved ranking/tokenization/score-normalization routines into `internal/repository/engram_rerank.go`.
   - kept `internal/repository/engram.go` focused on retrieval text/context helpers.
3. Expanded deterministic coverage:
   - `internal/repository/engram_unit_test.go` now validates engagement+freshness preference behavior.
   - `internal/repository/engram_repository_test.go` asserts query projection includes calibrated ranking inputs.
   - added microbenchmarks in `internal/repository/engram_benchmark_test.go`:
     - `BenchmarkRerankByCombinedScore50Candidates`
     - `BenchmarkRerankByCombinedScore200Candidates`
4. Captured benchmark notes and calibration rationale:
   - `docs/phase36-relevance-calibration.md` records weight rationale, command, environment, and measured latency.
5. Roadmap/checkpoint alignment:
   - `Plan.md`: Phase 36 marked completed with calibration + benchmark documentation in delivered scope.
   - `migration/checkpoints/checkpoint.md`: Phase 36 summary/tracker marked completed.
6. Validation:
   - `go test ./internal/repository -count=1`
   - `go test ./internal/repository -run '^$' -bench 'BenchmarkRerankByCombinedScore(50Candidates|200Candidates)$' -benchmem`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 kickoff slice: freshness maintenance baseline)

1. Added freshness schema baseline in `db/init/001_schema.sql`:
   - `engrams.freshness_score` (`DOUBLE PRECISION`, default `1.0`).
   - `engrams.freshness_last_computed_at` (`TIMESTAMPTZ`).
   - `engrams_freshness_idx` for freshness/recency maintenance queries.
2. Added repository maintenance routine in `internal/repository/engram_freshness.go`:
   - `RefreshEngramFreshnessScores` recomputes freshness using exponential half-life decay (`exp(-ln(2) * age_days / half_life_days)`).
   - supports optional project scoping and deterministic defaults (`half_life_days=70`, `reference_time=utc now`).
3. Added admin service and API wiring for explicit maintenance execution:
   - `internal/admin/service.go`: `RefreshEngramFreshness`.
   - `internal/api/admin_memory_engrams.go`: `POST /api/v1/admin/memory/engrams/freshness/refresh`.
4. Added/updated tests:
   - `internal/repository/engram_freshness_test.go`.
   - `internal/admin/service_test.go`.
   - `internal/api/admin_memory_test.go`.
5. Documentation/state alignment:
   - `plan.md`: Phase 35 marked completed; Phase 36/37 set to in-progress with delivered/remaining details.
   - `migration/checkpoints/checkpoint.md`: added Phase 36 and Phase 37 progress trackers.
6. Validation:
   - `go test ./internal/repository ./internal/admin ./internal/api -count=1`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: MCP freshness maintenance tool)

1. Added MCP freshness maintenance dispatch path:
   - new tool `engram.refresh_freshness` (tools-call alias `engram_refresh_freshness`) in:
     - `internal/mcp/compatibility_dispatch_engram_freshness_support.go`
     - `internal/mcp/compatibility_dispatch_engram_mutation_handlers.go`
     - `internal/mcp/catalog.go`
     - `internal/mcp/catalog_metadata_data.go`
   - admin-only actor guard enforced in dispatch.
2. Added compatibility service + runtime wiring:
   - new compatibility interface/request/response contracts in `internal/mcp/compatibility_service.go`.
   - dependency wiring in `cmd/api/main.go`.
   - new adapter `cmd/api/mcp_engram_admin_freshness_adapter.go` forwarding to admin freshness service.
3. Added token project-policy support:
   - `internal/mcp/token_authorization_policy.go` now treats `engram.refresh_freshness` as an optional-project tool for project allowlist normalization/autofill behavior.
4. Added regression coverage:
   - `internal/mcp/compatibility_service_engram_refresh_freshness_test.go` verifies direct/tools parity, admin guard, parameter validation, and internal error mapping.
5. Documentation updates:
   - `docs/mcp-guide.md` tool catalog now includes `engram.feedback` and `engram.refresh_freshness`.
   - roadmap/checkpoint entries updated for Phase 37 MCP slice progress.
6. Validation:
   - `go test ./internal/mcp ./cmd/api -count=1`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: consolidation suggestion schema + repository baseline)

1. Added consolidation suggestion persistence baseline in `db/init/001_schema.sql`:
   - new table `engram_consolidation_suggestions`.
   - new indexes:
     - `engram_consolidation_suggestions_hash_uidx`
     - `engram_consolidation_suggestions_project_status_idx`
     - `engram_consolidation_suggestions_source_gin_idx`
2. Added consolidation suggestion domain model in `internal/models/engram_consolidation.go`:
   - suggestion type and status enums.
   - status parser (`ParseConsolidationSuggestionStatus`).
   - persisted entity contract (`EngramConsolidationSuggestion`).
3. Added repository baseline in `internal/repository/engram_consolidation_suggestions.go`:
   - `RefreshExactDuplicateConsolidationSuggestions` for deterministic exact-duplicate grouping (`LOWER(TRIM(title))`) with configurable minimum group size.
   - conflict-safe upsert keyed by deterministic `consolidation_hash`.
   - confidence scoring tied to duplicate cluster size.
   - `ListEngramConsolidationSuggestions` with project/status filtering and pagination.
4. Added repository coverage in `internal/repository/engram_consolidation_suggestions_test.go`:
   - default normalization and query argument assertions.
   - invalid min-group guardrail coverage.
   - list filtering and status parsing assertions.
5. Documentation/state alignment:
   - `plan.md`: Phase 37 delivered-scope updated to include consolidation schema/repository baseline.
   - `migration/checkpoints/checkpoint.md`: Phase 37 tracker and summary updated for consolidation baseline progress.
6. Validation:
   - `go test ./internal/models ./internal/repository -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: admin consolidation refresh/list service + REST routes)

1. Added admin-service contracts and methods for consolidation suggestions:
   - `RefreshEngramConsolidationSuggestions`
   - `ListEngramConsolidationSuggestions`
   - request/response contracts in `internal/admin/service.go` + implementation in `internal/admin/service_consolidation.go`.
2. Added memory-admin API routes:
   - `POST /api/v1/admin/memory/engrams/consolidation/refresh`
   - `GET /api/v1/admin/memory/engrams/consolidation/suggestions`
3. Added API parsing and error handling support:
   - status query parsing (`suggested|merged|rejected`) for consolidation listing.
   - explicit invalid min-group guardrail mapping to `400`.
4. Added regression coverage:
   - `internal/admin/service_test.go` consolidation refresh/list forwarding and validation tests.
   - `internal/api/admin_memory_test.go` consolidation refresh/list route tests + invalid-status coverage.
5. Refactored admin memory route wiring into focused route files and shared helper file to preserve maintainability and restore full CodeScene quality gates.
6. Documentation/state alignment:
   - `docs/api-reference.md` now documents the two consolidation admin endpoints.
   - `plan.md` and `migration/checkpoints/checkpoint.md` updated for Phase 37 admin-API progress.
7. Validation:
   - `go test ./internal/admin ./internal/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: MCP consolidation refresh/list parity tools)

1. Added MCP consolidation dispatch support:
   - `engram.refresh_consolidation` (alias `engram_refresh_consolidation`) for deterministic exact-duplicate suggestion refresh (admin-only).
   - `engram.consolidation_list` (alias `engram_consolidation_list`) for consolidation suggestion listing with optional `project_id`/`status` filters (admin-only).
2. Added compatibility service contracts and runtime wiring:
   - new request/response interfaces/types in `internal/mcp/compatibility_service.go`.
   - dispatch handlers in `internal/mcp/compatibility_dispatch_engram_consolidation_support.go`.
   - route registration in read/mutation handler registries.
3. Added admin-to-MCP adapters:
   - `cmd/api/mcp_engram_admin_consolidation_adapter.go`.
   - dependency wiring in `cmd/api/main.go` via extracted compatibility dependency builders.
4. Added token-policy + tool-catalog updates:
   - read/write tool classification and ordering in `internal/mcp/catalog.go`.
   - input schemas/metadata in `internal/mcp/catalog_metadata_data.go`.
   - optional-project token normalization support in `internal/mcp/token_authorization_policy.go`.
5. Added regression coverage:
   - `internal/mcp/compatibility_service_engram_refresh_consolidation_test.go`.
   - `internal/mcp/compatibility_service_engram_consolidation_list_test.go`.
6. Documentation/state alignment:
   - `docs/mcp-guide.md` tool catalog updated with consolidation MCP tools.
   - `plan.md` and `migration/checkpoints/checkpoint.md` updated for Phase 37 MCP parity progress.
7. Validation:
   - `go test ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: consolidation action workflow baseline in repository/admin REST)

1. Added repository action path in `internal/repository/engram_consolidation_suggestions.go`:
   - `ApplyEngramConsolidationSuggestionAction` updates suggestion status to `merged`/`rejected`.
   - records `actioned_at`, `action_taken_by`, and `updated_at` atomically.
   - validates actionable status (`merged`/`rejected`) and returns `nil` on missing suggestion IDs.
2. Added admin service action workflow:
   - `ActionEngramConsolidationSuggestion` in `internal/admin/service_consolidation.go`.
   - added service-level not-found and invalid-action errors with explicit status validation.
3. Added admin memory REST route:
   - `POST /api/v1/admin/memory/engrams/consolidation/suggestions/{suggestion_id}/action`.
   - actor attribution forwarded from authenticated admin actor to service/repository.
4. Added regression coverage:
   - repository tests for action success, invalid status, and missing suggestion behavior.
   - admin service tests for repository forwarding, invalid status rejection, and not-found mapping.
   - API tests for actor/payload forwarding and invalid-status rejection.
5. Documentation/state alignment:
   - `docs/api-reference.md` now documents consolidation action endpoint.
   - `plan.md` and `migration/checkpoints/checkpoint.md` updated for Phase 37 action-baseline progress.
6. Validation:
   - `go test ./internal/repository ./internal/admin ./internal/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0`.

### 2026-03-03 (Phase 37 extension: MCP consolidation action parity + project-scoped action guard)

1. Added MCP consolidation action parity tooling:
   - new admin-only tool `engram.consolidation_action` (alias `engram_consolidation_action`) to mark one suggestion as `merged` or `rejected`.
   - dispatch routing/wiring added across:
     - `internal/mcp/compatibility_dispatch_engram_mutation_handlers.go`
     - `internal/mcp/compatibility_dispatch_engram_consolidation_action_support.go`
     - `internal/mcp/compatibility_service.go`
     - `cmd/api/mcp_engram_admin_consolidation_adapter.go`
     - `cmd/api/main.go`
2. Added MCP tool catalog and token-policy alignment:
   - tool classification/order updates in `internal/mcp/catalog.go`.
   - input schema metadata in `internal/mcp/catalog_metadata_data.go`.
   - optional project-token normalization support in `internal/mcp/token_authorization_policy.go`.
3. Hardened consolidation action scoping across repository/admin/API:
   - `ApplyEngramConsolidationSuggestionAction` now supports optional project guard (`project_id`) for status updates.
   - admin action request object and REST payload now accept `project_id` and forward it to repository writes.
4. Added/updated regression coverage:
   - `internal/mcp/compatibility_service_engram_consolidation_action_test.go` for direct/tools parity, admin guard, validation, and internal/not-found mappings.
   - updated repository/admin/API tests for optional `project_id` forwarding and action-path behavior.
5. Documentation/state alignment:
   - `docs/mcp-guide.md` tool catalog updated with consolidation action tooling.
   - `Plan.md` and `migration/checkpoints/checkpoint.md` updated for narrowed remaining Phase 37 scope.
6. Validation:
   - `go test ./internal/repository ./internal/admin ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make lint`
   - `make test-unit`
   - CodeScene scores on touched Go files: `10.0` (with `internal/mcp/catalog_metadata_data.go` reported as non-scorable/null by CodeScene).

### 2026-03-03 (Phase 37 closeout: deterministic acceptance + precision/recall benchmark coverage)

1. Added deterministic Phase 37 acceptance scenario:
   - `acceptance-tests/features/phase37-consolidation-mock.feature`
   - `acceptance-tests/src/steps/phase37-consolidation-mock.steps.ts`
   - validates end-to-end admin consolidation flow in one isolated project:
     - seed duplicate/non-duplicate engrams.
     - refresh/list consolidation suggestions.
     - compute grouping precision/recall and gate at `>=0.95`.
     - action one suggestion (`merged`) and verify action fields via merged listing.
2. Added benchmark documentation:
   - `docs/phase37-consolidation-benchmark.md` captures fixture design, formulas, thresholds, and run commands.
3. Acceptance docs alignment:
   - `acceptance-tests/README.md` now documents the `@phase37` deterministic mock scenario and quality checks.
4. Roadmap/checkpoint alignment:
   - `Plan.md`: Phase 37 marked completed and delivered scope expanded with acceptance/benchmark coverage.
   - `migration/checkpoints/checkpoint.md`: Phase 37 summary/progress tracker marked completed.
5. Validation:
   - `cd acceptance-tests && npm run bdd:gen`
   - `cd acceptance-tests && npm run typecheck`
   - `make lint`
   - `make test-unit`

### 2026-03-01 (Security follow-up closeout: OIDC rollout validation + centralized audit sink regression)

1. Added explicit OIDC-to-sink integration coverage in `internal/api/session_ui_oidc_test.go`:
   - new test `TestMountSessionUIRoutesOIDCCallbackFailureEmitsAuditEventToSink`.
   - validates callback verification failures emit `oidc_login_failed` events to a centralized sink with bearer auth forwarding and expected failure detail (`token_exchange_or_verification_failed`).
2. Extended session UI test wiring in `internal/api/session_ui_test.go`:
   - `sessionUITestHandlerOptions` now supports an `auditLogger` override so OIDC/security tests can inject sink-backed audit loggers directly.
3. Realigned technical-debt tracking docs:
   - `todo.md`: marked production security follow-up (OIDC rollout validation + centralized audit sink integration) as completed.
   - `migration/checkpoints/checkpoint.md`: updated technical-debt closeout note to include centralized audit sink validation evidence.
4. Validation:
   - `go test ./internal/api -run 'TestMountSessionUIRoutesOIDCCallbackFailureEmitsAuditEventToSink|TestMountSessionUIRoutesOIDCCallbackFailurePaths|TestMountSessionUIRoutesOIDCCallbackRejectsReplayAfterPendingStateConsumed' -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Technical debt closeout: cross-provider engram reuse validation + docs realignment)

1. Expanded cross-provider fallback regression coverage in `internal/chat/service_test.go`:
   - fallback adapter stubs now capture provider requests so primary and fallback request payloads can be compared directly.
   - `TestSendMessageFallsBackToSecondaryProviderOnTransientFailure` now asserts:
     - primary and fallback requests reuse the same message history and assembled engram-context system prompt.
     - only provider/model changes (`primary-model` -> `fallback-model`), while response/persistence still carry the same `UsedEngramIDs`.
   - `TestStreamMessageEventsFallsBackAfterTransientProviderFailure` now asserts fallback stream provenance parity (`used_engram_ids`, `used_engram_link_ids`, `engram_trace_paths`, `retrieval_audit`) and assistant persistence metadata reuse.
2. Consolidated roadmap tracking docs to stay in sync with runtime state:
   - `todo.md`: marked cross-provider engram reuse validation as completed.
   - `migration/checkpoints/checkpoint.md`: updated Phase 32 timeline status to `Completed` and added a current-state note for cross-provider reuse validation coverage.
3. Validation:
   - `go test ./internal/chat -run 'TestSendMessageFallsBackToSecondaryProviderOnTransientFailure|TestStreamMessageEventsFallsBackAfterTransientProviderFailure|TestSendMessageReturnsUsedEngramIDsAndSources' -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Embeddings runtime upgrade: OpenAI provider with local fallback)

1. Added a real embedding provider path in `internal/embeddings/`:
   - introduced `OpenAIEmbeddingProvider` (`openai.go`) with `/v1/embeddings` calls, model/dimensions support, response ordering by index, and provider-error signaling for fallback handling.
   - introduced runtime embedding configuration (`runtime.go`) with process-wide default service, provider selection (`local` / `openai`), and optional local fallback behavior.
2. Wired startup provider configuration in `cmd/api/main.go`:
   - API boot now applies `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL`, `EMBEDDING_FALLBACK_TO_LOCAL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `EMBEDDING_TIMEOUT_SECONDS` to embedding runtime setup.
3. Updated repository write-path embedding defaults to runtime-configured providers:
   - `internal/repository/engram_write.go`
   - `internal/repository/document.go`
   - `internal/repository/admin_engram_update.go`
4. Added validation + tests:
   - `internal/config/config.go` now validates embedding provider and timeout semantics via `ValidateEmbeddingSettings`.
   - `internal/config/config_test.go` includes embedding-setting validation coverage.
   - `internal/embeddings/openai_test.go` and `internal/embeddings/runtime_test.go` validate provider behavior and runtime config rules.
5. Validation:
   - `go test ./internal/embeddings ./internal/config ./internal/repository ./cmd/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Security follow-up: OIDC callback replay abuse-path regression)

1. Added a replay-focused OIDC callback abuse-path test in `internal/api/session_ui_oidc_test.go`:
   - new test `TestMountSessionUIRoutesOIDCCallbackRejectsReplayAfterPendingStateConsumed`.
   - validates that once callback state is consumed into an authenticated session cookie, subsequent callback attempts with the consumed cookie are rejected (`403 invalid oidc state`).
   - asserts failed replay attempts emit `oidc_login_failed` audit logs with `state_mismatch`.
2. Validation:
   - `go test ./internal/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 32 closeout: retrieval-audit telemetry + cross-project usage signals)

1. Added retrieval-audit telemetry to chat context assembly in `internal/chat/context.go`:
   - introduced `ChatRetrievalAudit` with blocked candidate counts, trace suppression/filtering/truncation counts, and cross-project usage counters.
   - added `retrieval_audit` metadata to `AssembledChatContext` and populated it during engram context assembly.
   - included cross-project usage project IDs and per-trace/bundle cross-project counters based on packed bundles and filtered trace paths.
2. Propagated retrieval audit metadata through send/stream outputs:
   - `internal/chat/service.go`: `ChatSendResponse` now includes `retrieval_audit`.
   - `internal/chat/message_runtime.go`: stream `meta` and `done` payloads now include `retrieval_audit`.
   - `internal/mcp/compatibility_service.go` + `cmd/api/mcp_message_send_adapter.go`: MCP send-message responses now include `retrieval_audit`.
3. Added integration and propagation coverage:
   - `internal/chat/context_links_test.go`: verifies blocked linked-candidate backfill telemetry and cross-project usage telemetry.
   - `internal/chat/message_runtime_test.go` and `internal/chat/service_test.go`: verify `retrieval_audit` propagation in stream payloads and non-stream send responses.
4. Code health + quality-gate uplift:
   - refactored context and test fixture methods into smaller helpers to satisfy CodeScene guardrails (large-method/complexity thresholds).
5. Validation:
   - `go test ./internal/chat -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 32 extension: federated ranking/context-packing fusion + rehydration backfill)

1. Tuned linked-context candidate selection in `internal/chat/context_links.go`:
   - expanded federated linked candidate pool sizing beyond strict final budget to keep fallback options available.
   - added fused semantic + trace scoring for candidate ranking (`rankEngramContextCandidates`) with depth-aware tie-breaking.
   - enforced linked-candidate coverage in the active top selection window when federated traces are present.
2. Updated engram context assembly in `internal/chat/context.go`:
   - switched to ranked candidate ordering driven by fused semantic + trace signals.
   - added resilient packing behavior so failed/filtered rehydration lookups backfill from lower-ranked candidates until budget is filled.
3. Added regression coverage in `internal/chat/context_links_test.go`:
   - verifies linked candidate coverage in top ranked window under high-seed-score pressure.
   - verifies fallback packing behavior when a high-ranked linked candidate cannot be rehydrated.
4. Validation:
   - `go test ./internal/chat -count=1`

### 2026-03-01 (Phase 32 extension: federated cross-project link visibility/traversal baseline)

1. Updated link repository SQL in `internal/repository/engram_links.go` to remove same-project-only traversal/read constraints:
   - removed source/target same-project join requirement from `CreateEngramLink` SQL path.
   - removed same-project gate from visible link select/traversal SQL builder.
   - removed same-project gate from link update SQL path while preserving source-project write authorization checks.
2. Access guardrails remain enforced per node:
   - source and target engram visibility checks (`buildMembershipReadClause`) are still required for every returned link.
   - source-project write checks (`buildMembershipWriteClause`) remain in mutation paths.
3. Added regression assertions in `internal/repository/engram_links_test.go`:
   - create/traversal SQL no longer embeds same-project-only predicates.
   - traversal remains depth-limited and cycle-safe.
4. Validation:
   - `go test ./internal/repository ./internal/chat ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 32 kickoff: `cw>` query protocol parser + runtime metadata baseline)

1. Added `cw>` parser module in `internal/chat/query_protocol.go`:
   - detects first-line `cw>` directives.
   - supports bare prefix default (`mode=auto`), intent form (`cw> retrieve`), and key-value directives (`mode=...`, `project=...`, `citations=required`).
   - returns normalized query content with directive lines stripped.
2. Integrated query protocol parsing into runtime preparation in `internal/chat/message_runtime.go`:
   - `PrepareGeneration` now parses `content_text`, stores normalized plan in `PreparedGeneration.CWPlanApplied`, and uses normalized content for both persisted user message content and context assembly query.
3. Added additive protocol metadata to outputs:
   - `internal/chat/service.go`: `ChatSendResponse` now includes optional `cw_plan_applied`.
   - `internal/chat/message_runtime.go`: stream `meta` and `done` payloads now include `cw_plan_applied`.
   - `internal/mcp/compatibility_service.go` + `cmd/api/mcp_message_send_adapter.go`: MCP send-message responses now include `cw_plan_applied`.
4. Added tests:
   - `internal/chat/query_protocol_test.go` for parser normalization/precedence behavior.
   - `internal/chat/message_runtime_test.go` for parser integration, sanitized user-query behavior, and stream payload metadata propagation.
5. Validation:
   - `go test ./internal/chat ./internal/mcp ./cmd/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 31 closeout: AGENT/skills realignment + acceptance mock evidence refresh)

1. Completed Phase 31 documentation closeout and skills realignment:
   - updated `AGENT.md` with an explicit rule to keep active skills aligned to the Go runtime module layout (`internal/`, `cmd/api/`, `web/src/`) and remove deprecated `api/app`/`api/tests` references.
   - refreshed skill playbooks to current Go architecture and test surfaces:
     - `skills/domain-module-layout/SKILL.md`
     - `skills/chat-rag-operator/SKILL.md`
     - `skills/document-ingestion-rag/SKILL.md`
     - `skills/engram-lifecycle/SKILL.md`
     - `skills/engram-auto-metadata-enrichment/SKILL.md`
     - `skills/memory-lifecycle-policies/SKILL.md`
     - `skills/mcp-http-stream-tools/SKILL.md`
     - `skills/mcp-token-authz/SKILL.md`
2. Updated phase tracking and status alignment:
   - `Plan.md` now marks Phase 31 as completed and marks the docs/skills closeout deliverable as done.
   - `migration/checkpoints/checkpoint.md` now reflects current Phase 31 acceptance evidence and Go module references for implemented backend scope.
3. Refreshed acceptance mock validation evidence:
   - `make acceptance-bddgen` passed.
   - `make acceptance-typecheck` passed.
   - `make acceptance-test-mock` initially failed due missing Playwright browser binaries (`chromium_headless_shell`).
   - installed browsers with `npx playwright install` in `acceptance-tests/`, then reran `make acceptance-test-mock` successfully (`20 passed`).

### 2026-03-01 (Phase 20 closeout: OIDC abuse-path coverage + callback hardening)

1. Hardened OIDC callback state handling in `internal/api/session_auth.go`:
   - callbacks now consume pending OIDC state/nonce/next values once callback request validation succeeds.
   - this prevents reuse of pending callback state after provider exchange or identity-to-user mapping failures.
2. Extended OIDC failure auditing in `internal/api/session_auth.go`:
   - identity-to-user mapping failures now emit `oidc_login_failed` audit entries with explicit details:
     - `identity_missing_username`
     - `user_lookup_not_configured`
     - `user_lookup_error`
     - `user_not_authorized`
3. Expanded OIDC negative-path test coverage in `internal/api/session_ui_oidc_test.go`:
   - unsafe next-path sanitization test coverage for OIDC start.
   - callback request rejection coverage (`state_mismatch`, `missing_code`) with audit assertions.
   - provider failure and identity mapping failure coverage (missing username, unmapped user, inactive user) with audit assertions.
   - pending OIDC state-consumption assertions for validated callback attempts.
4. Test harness extension in `internal/api/session_ui_test.go`:
   - added optional lookup overrides in `sessionUITestHandlerOptions` for targeted OIDC authorization edge-case simulation.
5. Documentation realignment:
   - updated `Plan.md` and `migration/checkpoints/checkpoint.md` to mark Phase 20 completed and align remaining execution order.
6. Validation:
   - `go test ./internal/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 20 extension: centralized audit sink rollout baseline)

1. Extended audit runtime for centralized sink delivery in `internal/audit/audit.go`:
   - added optional sink transport (`AUDIT_SINK_URL`) with HTTP/HTTPS POST of sanitized JSON events.
   - added optional bearer auth header support (`AUDIT_SINK_AUTH_TOKEN`).
   - added required/fail-open behavior control (`AUDIT_SINK_REQUIRED`).
   - added sink timeout control (`AUDIT_SINK_TIMEOUT_SECONDS`).
2. Refactored audit logging call contract:
   - `LogRequestEvent` now accepts typed `audit.RequestEvent` input to reduce primitive-heavy argument usage and improve code health.
   - updated session auth/runtime audit wiring in `cmd/api/main.go` and test helpers in `internal/api/session_ui_test.go`.
3. Added config validation and redaction coverage in `internal/config/config.go`:
   - `ValidateAuditSettings` now validates required sink URL semantics, absolute HTTP/HTTPS URL shape, and positive timeout.
   - `BuildDebugSettingsSnapshot` redacts `audit_sink_auth_token`.
4. Added/updated tests:
   - `internal/audit/audit_test.go` (sink success, fail-open behavior, required sink failure behavior).
   - `internal/config/config_test.go` (audit sink validation and redaction assertions).
   - `internal/api/session_ui_test.go` and `cmd/api` wiring tests updated for typed audit events.
5. Validation:
   - `go test ./internal/audit ./internal/config ./internal/api ./cmd/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 28 closeout: configurable noisy-link suppression controls)

1. Added bounded noisy-link suppression controls in chat context assembly:
   - `internal/chat/context.go` now normalizes:
     - `link_noise_suppression_enabled` (default `true`)
     - `link_noise_score_threshold` (default `0.30`, bounded `0..1`)
   - `internal/chat/context_links.go` now filters low-score trace paths when suppression is enabled.
2. Added runtime policy defaults in API chat runtime wiring:
   - `cmd/api/chat_runtime.go` injects configured graph suppression defaults into context requests.
3. Added configuration controls and validation:
   - `internal/config/config.go` settings:
     - `GRAPH_LINK_NOISE_SUPPRESSION_ENABLED`
     - `GRAPH_LINK_NOISE_SCORE_THRESHOLD`
   - added bounded validation in `ValidateGraphSettings`.
4. Extended request and MCP contracts:
   - chat payload supports optional overrides:
     - `link_noise_suppression_enabled`
     - `link_noise_score_threshold`
   - MCP `chat.send_message` parsing, adapter forwarding, and catalog metadata updated with the same controls.
5. Added/updated tests:
   - `internal/chat/context_test.go` (suppression filter behavior and override policy).
   - `internal/chat/message_runtime_test.go` (forwarding of noisy-link controls).
   - `cmd/api/chat_runtime_test.go` (runtime default injection behavior).
   - `internal/api/chat_api_messages_test.go` (REST payload forwarding).
   - `internal/mcp/compatibility_service_chat_send_message_test.go`
   - `internal/mcp/compatibility_service_chat_send_message_stream_test.go`
   - `internal/config/config_test.go` (graph setting bounds validation).
6. Validation:
   - `go test ./internal/chat ./internal/config ./internal/mcp ./internal/api ./cmd/api -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 28 extension: scheduled hygiene execution + auto-archival baseline)

1. Extended successful link reinforcement runtime in `cmd/api/chat_link_reinforcement.go`:
   - added per-source hygiene cadence tracker (`linkHygieneRunTracker`) with interval-based due checks.
   - added scheduled hygiene executor that reuses `internal/graph` recommendations.
   - integrated automatic archival for recommendation-driven stale/low-value links (`archive_stale_low_value` action).
2. Kept hygiene execution non-blocking for chat completion semantics:
   - reinforcement and scheduled hygiene continue to run after successful assistant persistence.
   - failures still surface through existing reinforcement lifecycle tracing/error path without breaking persistence logic.
3. Added unit coverage for scheduled hygiene behavior in `cmd/api/chat_link_reinforcement_test.go`:
   - cadence interval gating
   - recommendation-action filtering + dedupe for auto-archive candidates
   - due/not-due execution cycle assertions.
4. Validation:
   - `go test ./cmd/api ./internal/chat -count=1`
   - `go test ./... -count=1`
   - `make eval`
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 28 extension: graph-trace EvalOps coverage + docs realignment)

1. Expanded EvalOps suite contracts in `internal/evalops/types.go`:
   - added dimension `graph_trace`.
   - added `EvalCase` graph-trace fields:
     - `used_engram_link_ids`
     - `trace_target_ids`
     - `min_used_engram_link_count`
     - `required_trace_targets`
2. Expanded deterministic fixtures in `internal/evalops/fixtures.go`:
   - refactored fixture groups into helper constructors.
   - increased baseline fixture set from 6 to 8 cases by adding 2 `graph_trace` cases.
3. Added graph-trace checks to evaluator in `internal/evalops/runner.go`:
   - `used_engram_link_count` minimum-count check.
   - `required_trace_targets` presence check.
   - shared helper refactor for required-value matching to keep code-health clean.
4. Updated eval regression expectations:
   - `internal/evalops/runner_test.go` now expects 8 cases and 4 dimensions.
   - `evals/baselines/eval-suite-v1.json` updated with `graph_trace` dimension summary and 8-case totals.
5. Documentation cleanup and alignment:
   - updated `Plan.md` and `migration/checkpoints/checkpoint.md` for Phase 28 progress and remaining scope.
   - updated `docs/evalops-governance-v1.md` and `docs/testing-guide.md` with `graph_trace` dimension.
6. Validation:
   - `go test ./internal/evalops ./cmd/evalops -count=1`
   - `go test ./... -count=1`
   - `make eval` (8/8, delta gate pass)
   - CodeScene pre-commit safeguard (`quality_gates=passed`; MCP server update notice only).

### 2026-03-01 (Phase 28 extension: graph hygiene recommendation route)

1. Added graph hygiene models and service:
   - `internal/models/engram_link_hygiene.go` defines recommendation categories/shape.
   - `internal/graph/link_hygiene.go` detects:
     - duplicate target links
     - conflicting relation types
     - stale low-value link candidates
2. Added authenticated REST route:
   - `POST /api/v1/engrams/{engram_id}/links/hygiene`
   - wired through `internal/api/session_auth.go` and `internal/api/session_engrams_links.go`.
3. Added runtime dependency wiring:
   - `cmd/api/main.go` now provides `HygieneEngramLinks` via `hygieneEngramLinksDependency(...)`.
4. Added/updated tests:
   - `internal/graph/link_hygiene_test.go`
   - `internal/api/session_engrams_links_test.go` (hygiene route contract)
   - `internal/api/session_engrams_test.go` (test harness wiring update)
5. Validation:
   - `go test ./internal/graph ./internal/api ./cmd/api -count=1`
   - `go test ./... -count=1`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 28 kickoff: temporal decay + reinforcement in graph recall)

1. Added temporal weighting helpers in `internal/chat/link_temporal.go`:
   - decayed temporal-weight computation with half-life decay.
   - reinforcement boost computation for links reused in successful sessions.
   - shared recency scoring helper for link freshness.
2. Updated graph-aware context scoring in `internal/chat/context_links.go`:
   - link quality now uses decayed temporal weight instead of raw persisted value.
3. Added successful-session reinforcement wiring in `internal/chat/service.go`:
   - send/stream paths now invoke reinforcement hook after successful assistant persistence.
   - reinforcement failures are non-blocking and traced via lifecycle stage `link_reinforce_failed`.
4. Added runtime DB dependency wiring in `cmd/api/chat_link_reinforcement.go` + `cmd/api/chat_runtime.go`:
   - dedupe used link IDs, load links, skip archived/rejected links.
   - update `temporal_weight`, `last_reinforced_at`, and promote `suggested` links to `active` on reinforcement.
5. Added/updated tests:
   - `internal/chat/link_temporal_test.go`
   - `internal/chat/service_test.go`
   - `cmd/api/chat_link_reinforcement_test.go`
6. Validation:
   - `go test ./internal/chat ./cmd/api -count=1`
   - `go test ./... -count=1`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 27 closeout: linked-memory panel + suggestion workflow)

1. Added dedicated linked-memory panel in `web/src/components/LinkedEngramPanel.tsx`:
   - relation-aware edge cards with weight/confidence and freshness-age display.
   - explainability summary chips for seed engrams, trace paths, linked edges, and citations.
2. Added suggestion queue UX:
   - accept/reject actions on scored candidates.
   - pending-action disabling and deterministic source-target keying.
3. Added typed engram-link API client module in `web/src/api/engramLinks.ts`:
   - `createEngramLink`
   - `listEngramLinks`
   - `suggestEngramLinks`
4. Added linked-insight orchestration hook in `web/src/hooks/useLinkedEngramInsights.ts`:
   - source engram derivation from trace roots + used engram ids.
   - bounded per-source fetch, dedupe, recency/weight ordering, and used-link prioritization.
   - accept/reject mutation bridge with panel refresh and notice/error reporting.
5. Wired app integration in `web/src/App.tsx`:
   - added linked-insight panel in right rail.
   - propagated `used_engram_ids` state through stream metadata handling to insight loaders.
6. Added/updated tests:
   - `web/src/components/LinkedEngramPanel.test.tsx`
   - `web/src/hooks/useLinkedEngramInsights.test.ts`
   - `web/src/api/engramLinks.test.ts`
7. Validation:
   - `make web-check`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 27 UX baseline: linked traceability + recall controls in web chat)

1. Extended web chat API/client contracts for linked trace metadata:
   - added `EngramTracePath` type.
   - added `used_engram_link_ids` + `engram_trace_paths` support in send and stream payloads.
   - added optional per-message recall options (`link_recall_enabled`, `link_recall_depth`, `link_recall_max_neighbors`) in web chat send/stream helpers.
2. Updated prompt-stream hook wiring in `web/src/hooks/useChatActions.ts`:
   - propagate recall options on send.
   - capture/reset linked trace metadata from stream `meta` and `done` events.
3. Added chat UI explainability baseline in `web/src/components/ChatPanel.tsx`:
   - chat-composer controls for linked recall enable/depth/max-neighbors.
   - "Linked trace paths used" transcript strip with compact path rendering and score/depth hints.
4. Updated `web/src/App.tsx` orchestration:
   - session-scoped linked trace state reset on session change.
   - pass recall controls and trace metadata through `ChatPanel` and `usePromptActions`.
5. Added/updated tests:
   - `web/src/components/ChatPanel.test.tsx` (trace strip + recall control behavior).
   - `web/src/hooks/useChatActions.test.ts`
   - `web/src/api/chat.test.ts`
6. Validation:
   - `make web-check`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 26 backend baseline: graph-aware context assembly + trace metadata)

1. Upgraded chat context assembly with linked-memory recall:
   - added depth-bounded traversal integration into `internal/chat/context.go`.
   - default recall depth is `1` with bounded controls for depth and neighbor expansion.
2. Added configurable recall controls to chat send payloads:
   - `link_recall_enabled`
   - `link_recall_depth`
   - `link_recall_max_neighbors`
   - wired through REST + MCP send/stream paths into chat context assembly.
3. Added link-trace metadata in chat outputs:
   - `used_engram_link_ids`
   - `engram_trace_paths`
   - emitted in send responses and stream `meta`/`done` events.
4. Added graph scoring/pruning policy:
   - fused seed relevance + link quality (`weight`, `confidence`, `temporal_weight`) + recency + depth penalty.
   - bounded context merge logic keeps prior `used_engram_ids` behavior backward compatible.
5. Refactored context dependency wiring for code-health:
   - extracted dependency builders into `internal/chat/context_dependencies.go`.
6. Added/updated tests:
   - `internal/chat/context_test.go`
   - `internal/chat/message_runtime_test.go`
   - `internal/chat/service_test.go`
   - `internal/api/chat_api_messages_test.go`
   - `internal/mcp/compatibility_service_chat_send_message_test.go`
   - `internal/mcp/compatibility_service_chat_send_message_stream_test.go`
7. Validation:
   - `go test ./... -count=1`
   - CodeScene pre-commit safeguard (`quality_gates=passed`).

### 2026-03-01 (Phase 25 closeout: link REST/MCP + suggestion pipeline)

1. Added session-auth link REST routes in `internal/api/session_engrams_links.go`:
   - create/list/update/archive links
   - suggestion and trace endpoints.
2. Added MCP link tools and dispatch wiring:
   - `engram.link_create`, `engram.link_list`, `engram.link_update`
   - `engram.link_archive`, `engram.link_suggest`, `engram.trace_path`
   - token project-scope policy support for link resources.
3. Added hybrid suggestion service in `internal/graph/link_suggestions.go`:
   - semantic overlap
   - source overlap
   - lexical continuity hints
   - recency-aware scoring.
4. Added runtime wiring adapters in `cmd/api` for REST + MCP link services.
5. Added/updated tests:
   - `internal/api/session_engrams_links_test.go`
   - `internal/graph/link_suggestions_test.go`
   - `internal/mcp/compatibility_service_engram_link_test.go`
   - `internal/mcp/compatibility_service_engram_link_token_scope_test.go`
   - `internal/repository/engram_links_test.go`
6. Validation:
   - `go test ./internal/repository ./internal/graph ./internal/api ./internal/mcp ./cmd/api -count=1`
   - CodeScene branch safeguard clean after refactors.

### 2026-03-01 (Phase 24 kickoff: link graph schema + repository foundation)

1. Added graph persistence schema foundation in `db/init/001_schema.sql`:
   - `engram_links` directed edge table with:
     - `source_engram_id`, `target_engram_id`, `relation_type`
     - `weight`, `temporal_weight`, `confidence`
     - `origin`, `status`, `evidence_json`
     - `created_by_user_id`, `last_reinforced_at`, timestamps
   - optional lifecycle/audit table `engram_link_events`.
2. Added index coverage for graph query paths:
   - project/status/relation/recency lookup
   - source-node and target-node weighted traversal ordering
   - status + reinforcement recency lookups.
3. Added typed link models in `internal/models/engram_link.go`:
   - relation type enum + parser
   - origin enum + parser
   - status enum + parser
   - link and traversal record contracts.
4. Added repository baseline in `internal/repository/engram_links.go`:
   - `CreateEngramLink`
   - `ListEngramLinks`
   - `UpdateEngramLink`
   - `ArchiveEngramLink`
   - `TraverseEngramLinks` (depth-limited, cycle-safe expansion)
5. Added visibility-safe graph access semantics:
   - source/target engram membership/visibility checks on reads.
   - write access checks for owner/editor/admin in graph mutations.
6. Added tests:
   - `internal/models/engram_link_test.go`
   - `internal/repository/engram_links_test.go`
7. Validation:
   - `go test ./internal/models ./internal/repository -count=1`

### 2026-03-01 (Phase 23 closeout: EvalOps + prompt/policy governance)

1. Added governance version constants and runtime config:
   - `internal/governance/versions.go` now defines:
     - `chat-prompt-policy-v1`
     - `mcp-tool-policy-v1`
     - `eval-suite-v1`
   - `internal/config/config.go` now supports:
     - `CHAT_PROMPT_POLICY_VERSION`
     - `MCP_TOOL_POLICY_VERSION`
     - `EVAL_SUITE_VERSION`
2. Exposed policy/eval metadata in runtime contracts:
   - chat send response + stream meta/done payloads now include `prompt_policy_version`.
   - MCP `initialize` now includes `policy.tool_policy_version` and `policy.eval_suite_version`.
   - `/api/v1/version` now includes:
     - `chat_prompt_policy_version`
     - `mcp_tool_policy_version`
     - `eval_suite_version`
3. Added deterministic EvalOps suite in Go:
   - `internal/evalops` with case runner, delta-gate evaluator, history storage, and trend reporting.
   - suite dimensions:
     - continuity
     - citation trust
     - memory drift
4. Added EvalOps CLI runner:
   - `cmd/evalops/main.go`
   - writes:
     - `data/evals/latest.json`
     - `data/evals/history.jsonl`
     - `data/evals/trend-report.md`
5. Added baseline and gate controls:
   - baseline file: `evals/baselines/eval-suite-v1.json`
   - delta thresholds:
     - overall >= `-0.03`
     - dimension >= `-0.05`
   - compares current run against baseline and previous run.
6. Integrated quality/release automation:
   - Makefile:
     - `make eval`
     - `make eval-report`
     - `make check` now includes eval gate.
   - CI:
     - Go backend job now runs `make eval`.
7. Added/updated test coverage:
   - `internal/evalops/runner_test.go`
   - `internal/evalops/gate_test.go`
   - `internal/evalops/storage_report_test.go`
   - updated config/router/MCP tests for new governance metadata fields.
8. Docs consolidation and alignment:
   - added `docs/evalops-governance-v1.md`
   - updated `README.md`, `docs/testing-guide.md`, `docs/env-reference.md`, `docs/api-reference.md`, `docs/mcp-guide.md`, `Plan.md`, `todo.md`, and `migration/checkpoints/checkpoint.md`.
9. Validation:
   - `go test ./internal/evalops ./cmd/evalops ./internal/config ./internal/api ./internal/mcp ./cmd/api -count=1`
   - `make eval`

### 2026-03-01 (Phase 22 closeout: release automation + deployment profiles)

1. Split CI into explicit release stages:
   - `.github/workflows/ci.yml` now runs backend, web, deterministic acceptance, and release-smoke jobs.
2. Added optional gated live-provider release gate:
   - CI supports `workflow_dispatch` with `run_live_provider=true` to run Bedrock/triage live acceptance checks.
3. Standardized compose profiles:
   - `docker-compose.yml` now declares `dev`, `acceptance`, and `release-smoke`.
   - added `release-smoke` probe service for API/web readiness and observability endpoint checks.
4. Added Makefile release automation targets:
   - `release-smoke-docker`
   - `release-gate`
   - `release-live-provider-gate`
5. Added versioned release operational docs:
   - `docs/release-checklist-v1.md`
   - `docs/release-rollback-runbook-v1.md`
6. Consolidated docs/roadmap alignment:
   - `README.md`, `docs/testing-guide.md`, `docs/user-workflows.md`, `docs/go-rollout-playbook.md`, `Plan.md`, `todo.md`, and checkpoint trackers.
7. Validation:
   - `docker compose --profile acceptance config`
   - `docker compose --profile release-smoke config`
   - `go test ./... -count=1`

### 2026-03-01 (Phase 21 closeout: chat reliability + observability expansion)

1. Added provider reliability primitives:
   - `internal/chat/provider_circuit.go` implements transient-failure circuit breaker policy (threshold + cooldown).
   - `internal/chat/provider_fallback.go` implements ordered fallback provider/model candidate strategy.
2. Wired reliability policies into chat send/stream execution:
   - `internal/chat/service.go` now executes provider attempts with fallback on transient failures and circuit-open short-circuiting.
   - persisted assistant metadata now uses actual serving provider/model (`internal/chat/message_runtime.go`).
3. Added lifecycle trace hooks:
   - chat service now emits prepare/provider/persist/lifecycle trace samples for send and stream paths.
   - `internal/chat/observability.go` defines chat observability contracts.
4. Expanded `/api/v1/metrics` payload:
   - `internal/api/request_observability.go` now includes:
     - `provider_failures` counters by operation/provider/error code,
     - `stream_health` counters and latency/chunk aggregates by operation/provider/outcome,
     - `lifecycle_traces` counters by operation/stage/error class.
5. Wired runtime dependencies for both REST and MCP chat paths:
   - `cmd/api/chat_runtime.go`, `cmd/api/main.go`, `cmd/api/mcp_message_send_adapter.go`.
6. Added/updated regression tests:
   - `internal/chat/provider_circuit_test.go`
   - `internal/chat/provider_fallback_test.go`
   - `internal/chat/service_test.go`
   - `internal/api/request_observability_test.go`
   - `cmd/api/chat_runtime_test.go`
7. Validation:
   - `go test ./internal/chat -count=1`
   - `go test ./cmd/api ./internal/api ./internal/chat -count=1`

### 2026-02-28 (Phase 19: collaboration, sharing, and membership-safe access)

1. Added collaboration schema and persistence:
   - `project_members` table + active/revoked indexes and owner-membership backfill in `db/init/001_schema.sql`.
   - `project_audit_events` table + query indexes.
2. Added repository support:
   - `internal/repository/project_membership.go` (membership CRUD + actor role resolution).
   - `internal/repository/project_audit.go` (audit insert/list).
   - `internal/repository/engram_share.go` (share-target read + visibility update).
3. Enforced membership-gated visibility reads across core paths:
   - introduced shared SQL helpers in `internal/repository/access_policy_sql.go`.
   - updated engram/chat/chat_message/chat_pinning/document/rehydration read predicates for owner/admin/membership policy.
4. Added Phase 19 project service behavior:
   - member list/add/update/remove methods with owner/admin-only management checks.
   - audit list method with owner/admin policy.
   - engram `share`/`unshare` methods with owner/editor/viewer/admin role matrix.
   - hardened `ResolveProjectIDForWrite` for inaccessible existing project IDs and viewer write denial.
5. Added REST API routes:
   - project member CRUD and audit list in `internal/api/projects_api.go`.
   - `POST /api/v1/engrams/{engram_id}/share` and `/unshare` in session-auth routing.
6. Added MCP parity:
   - new tools `project.member_list`, `project.member_add`, `project.member_update`, `project.member_remove`, `engram.share`, `engram.unshare`.
   - updated MCP catalog metadata, dispatch wiring, and token project-scope policy maps.
7. Added audit emission for pin/unpin:
   - `chat.pin_engram` and `chat.unpin_engram` now write DB audit rows.
8. Extended admin UI:
   - `AdminMemoryPage` now includes project member management and project audit timeline panels.
   - extended web API/type clients for member/audit routes and share/unshare helpers.
9. Added/updated tests:
   - fixed placeholder/index regressions in repository query builders and updated SQL expectation tests.
   - added API tests for project member/audit handlers and engram share/unshare handlers.
   - extended projects service tests for new member/share authorization behavior.
   - extended web API and admin UI tests for member/audit workflows.
10. Validation:
   - `go test ./internal/api ./internal/projects ./internal/repository ./internal/mcp ./cmd/api`
   - `npm test -- --run src/api/projects.test.ts src/api/memoryAdmin.test.ts src/components/AdminMemoryPage.test.tsx` (from `web/`)
   - `npm run build` (from `web/`)

### 2026-02-22 (Go migration CP1: module scaffold + config parity)

1. Started phased Go migration per `migration/migrate.md` with a dedicated checkpoint tracker:
   - `checkpoint-go-migration.md`
2. Added Go module scaffold and first internal package:
   - `go.mod`
   - `internal/config/config.go`
3. Ported config behavior from Python:
   - production hardening validation parity (`APP_SESSION_SECRET`, `MCP_TOKEN_PEPPER`, `OAUTH_CLIENT_SECRET_PEPPER`, `UI_DEMO_PASSWORD`, protected OAuth registration)
   - debug snapshot redaction parity for sensitive fields
   - environment helpers for dev/prod gating
4. Ported config tests from `api/tests/test_config_settings.py`:
   - `internal/config/config_test.go`
5. Executed migrated Go tests one-by-one:
   - `go test ./internal/config -run '^TestBuildDebugSettingsSnapshotRedactsSecrets$' -v`
   - `go test ./internal/config -run '^TestShouldLogSettingsOnlyForDevModes$' -v`
   - `go test ./internal/config -run '^TestProductionSettingsRejectInsecureDefaults$' -v`
   - `go test ./internal/config -run '^TestProductionSettingsAcceptHardenedValues$' -v`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP2: DB transaction/bootstrap parity)

1. Added Go DB baseline package:
   - `internal/db/db.go`
2. Ported DB runtime behavior from Python:
   - transaction commit/rollback semantics via `WithTransaction`
   - schema bootstrap execution via `EnsureSchemaInitialized`
   - production bootstrap-admin credential hardening parity
   - pgx pool wiring helpers (`NewPool`, `Ping`, `PgxPoolBeginner`)
3. Ported DB tests from `api/tests/test_db.py`:
   - `internal/db/db_test.go`
4. Executed migrated Go tests one-by-one:
   - `go test ./internal/db -run '^TestWithTransactionCommitsOnSuccess$' -v`
   - `go test ./internal/db -run '^TestWithTransactionRollsBackOnError$' -v`
   - `go test ./internal/db -run '^TestEnsureSchemaInitializedExecutesSchemaSQL$' -v`
   - `go test ./internal/db -run '^TestHardenBootstrapAdminCredentialsUpdatesDefaultHash$' -v`
   - `go test ./internal/db -run '^TestHardenBootstrapAdminCredentialsSkipsNonDefaultHash$' -v`
5. Package-level verification:
   - `go test ./internal/config ./internal/db`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP3: API entrypoint + health/version parity)

1. Added Go API entrypoint:
   - `cmd/api/main.go`
2. Added initial Chi router skeleton:
   - `internal/api/router.go`
   - `GET /healthz` parity response (`{\"status\":\"ok\"}`)
   - `GET /api/v1/version` parity response (`semantic_version`, `release`, `commit_id`)
3. Ported basic API unit tests from `api/tests/test_api_unit.py`:
   - `internal/api/router_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/api -run '^TestHealthz$' -v`
   - `go test ./internal/api -run '^TestVersionEndpoint$' -v`
5. Full Go verification:
   - `go test ./...`
6. Code health quality pass (file-level checks before commit):
   - refactored `internal/config/config.go` to reduce nested/complex default handling and redaction logic.
   - refactored `internal/db/db.go` `EnsureSchemaInitialized` signature to use options struct.
   - refactored `internal/db/db_test.go` into table-driven tests to reduce duplication.
   - file-level CodeScene scores:
     - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
     - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - attempted non-code file checks for `/Users/mukundhan/Projects/engram/checkpoint-go-migration.md` and `/Users/mukundhan/Projects/engram/go.mod`; CodeScene reported unsupported file types (`.md`, `.mod`).
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - improvements observed:
     - `internal/config/config.go`: fixed prior `Complex Method` and `Deep, Nested Complexity` findings.
     - `internal/db/db.go`: fixed prior `Excess Number of Function Arguments` finding.
     - `internal/db/db_test.go`: fixed prior duplication finding; remaining findings are low-severity test complexity smells.

### 2026-02-22 (Go migration CP4: auth parity)

1. Added Go auth primitives:
   - `internal/auth/password.go`
   - `GenerateCSRFToken` with URL-safe random encoding.
   - `HashPassword` + `VerifyPassword` with Python-compatible `pbkdf2_sha256` format and 390000 iterations.
2. Ported auth tests:
   - `internal/auth/password_test.go`
3. Executed migrated tests one-by-one:
   - `go test ./internal/auth -run '^TestHashPasswordWithProvidedSaltProducesExpectedFormat$' -v`
   - `go test ./internal/auth -run '^TestVerifyPasswordRoundTrip$' -v`
   - `go test ./internal/auth -run '^TestVerifyPasswordMatchesBootstrapAdminHash$' -v`
   - `go test ./internal/auth -run '^TestVerifyPasswordRejectsInvalidEncodings$' -v`
   - `go test ./internal/auth -run '^TestGenerateCSRFTokenIsURLSafeAndRandom$' -v`
4. Full Go verification:
   - `go test ./...`
5. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP5: user model + repository parity)

1. Added Go user model primitives:
   - `internal/models/user.go`
   - `UserRole`, role parser, `UserRecord`, `UserAuthRecord`
2. Added Go user repository baseline:
   - `internal/repository/user.go`
   - `GetUserAuthRecord`, `GetUserAuthRecordByID`, `ListUsers`, `CreateUser`, `UpdateUser`
   - duplicate username mapping to `ErrUsernameExists`
3. Ported repository tests from `api/tests/test_user_repository.py`:
   - `internal/repository/user_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestGetUserAuthRecordLooksUpUsername$' -v`
   - `go test ./internal/repository -run '^TestListUsersReturnsRecords$' -v`
   - `go test ./internal/repository -run '^TestCreateUserReturnsCreatedUser$' -v`
   - `go test ./internal/repository -run '^TestCreateUserReturnsUsernameExistsOnDuplicate$' -v`
   - `go test ./internal/repository -run '^TestUpdateUserReturnsNilWhenNotFound$' -v`
   - `go test ./internal/repository -run '^TestUpdateUserAppliesProvidedFields$' -v`
5. Full Go verification:
   - `go test ./...`
6. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP6: embeddings local + fallback parity)

1. Added Go embeddings baseline package:
   - `internal/embeddings/errors.go`
   - `internal/embeddings/local.go`
   - `internal/embeddings/service.go`
2. Ported embeddings tests from Python (`api/tests/test_embedding.py`, `api/tests/test_embeddings_service.py`):
   - `internal/embeddings/local_test.go`
   - `internal/embeddings/service_test.go`
3. Executed migrated tests one-by-one:
   - `go test ./internal/embeddings -run '^TestEmbedTextLocalIsDeterministicAndFixedDim$' -v`
   - `go test ./internal/embeddings -run '^TestEmbedTextLocalHandlesEmptyText$' -v`
   - `go test ./internal/embeddings -run '^TestEmbedTextLocalRejectsInvalidDim$' -v`
   - `go test ./internal/embeddings -run '^TestEmbeddingServiceFallsBackToLocalProvider$' -v`
   - `go test ./internal/embeddings -run '^TestEmbeddingServiceEmbedManyUsesProviderIDFromActiveProvider$' -v`
4. Full Go verification:
   - `go test ./...`
5. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP7: engram repository helper/query parity)

1. Added engram model primitives required for repository helper migration:
   - `internal/models/engram.go`
2. Added engram repository helper baseline:
   - `internal/repository/engram.go`
   - ported helper logic from Python repository:
     - retrieval text composition
     - vector literal formatting
     - lexical overlap + combined rerank scoring
     - engram query `WHERE` clause builder
     - citation/decision/open-question formatting
     - rehydration context markdown composition
     - compact summary resolution + assistant excerpt extraction
     - engram JSON payload serialization
3. Ported helper-focused tests from:
   - `api/tests/test_repository_helpers.py`
   - `api/tests/test_repository_unit.py`
   - new files:
     - `internal/repository/engram_helpers_test.go`
     - `internal/repository/engram_unit_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestVectorLiteralFormat$' -v`
   - `go test ./internal/repository -run '^TestBuildRetrievalTextUsesOverride$' -v`
   - `go test ./internal/repository -run '^TestBuildRetrievalTextFallbackComposesFields$' -v`
   - `go test ./internal/repository -run '^TestLexicalOverlapScorePrefersMatchingTerms$' -v`
   - `go test ./internal/repository -run '^TestCombinedRankScoreUsesDenseAndLexicalSignals$' -v`
   - `go test ./internal/repository -run '^TestPackCitationsDeduplicatesURLs$' -v`
   - `go test ./internal/repository -run '^TestResolveCompactSummaryUsesDetailedForGenericChatSnapshot$' -v`
   - `go test ./internal/repository -run '^TestExtractDetailedExcerptPrefersAssistantSection$' -v`
   - `go test ./internal/repository -run '^TestBuildEngramQueryWhereIncludesAllFilters$' -v`
   - `go test ./internal/repository -run '^TestRerankByCombinedScorePrefersLexicalOverlap$' -v`
   - `go test ./internal/repository -run '^TestFormatCitationsTruncatesAndStripsNewlines$' -v`
   - `go test ./internal/repository -run '^TestFormatCitationsReturnsDefaultForEmptyList$' -v`
   - `go test ./internal/repository -run '^TestFormatDecisionsFormatsEntriesAndDefaults$' -v`
   - `go test ./internal/repository -run '^TestFormatOpenQuestionsFormatsEntriesAndDefaults$' -v`
   - `go test ./internal/repository -run '^TestBuildRehydrationContextMarkdownIncludesExpectedSections$' -v`
   - `go test ./internal/repository -run '^TestBuildEngramJSONPayloadSerializesReportAndSourceSessionID$' -v`
5. Full Go verification:
   - `go test ./...`
6. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.11`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP8: engram repository DB read parity)

1. Added DB-facing engram repository layer:
   - `internal/repository/engram_store.go`
   - `ListEngrams` with actor/project visibility filtering + pagination parity
   - `QueryEngrams` with candidate vector distance query + lexical rerank parity
2. Added typed operation inputs to reduce argument sprawl:
   - `ListEngramsInput`
   - `QueryEngramsInput`
3. Refactored helper/store cohesion:
   - moved store logic out of `internal/repository/engram.go`
   - extracted helper payload/section functions to reduce method complexity and restore code health
4. Added DB-path tests:
   - `internal/repository/engram_repository_test.go`
   - `TestListEngramsAppliesVisibilityAndProjectFilters`
   - `TestListEngramsWithoutActorOmitsVisibilityClause`
   - `TestQueryEngramsBuildsQueryAndReranks`
5. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestListEngramsAppliesVisibilityAndProjectFilters$' -v`
   - `go test ./internal/repository -run '^TestListEngramsWithoutActorOmitsVisibilityClause$' -v`
   - `go test ./internal/repository -run '^TestQueryEngramsBuildsQueryAndReranks$' -v`
6. Full Go verification:
   - `go test ./...`
7. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-03-04 (Phase 79: UI workflow polish + light theme softening)

1. Applied UI consistency polish across workspace + marketing surfaces:
   - normalized chip/pill radii to `9999px` and centralized CTA styling usage via `--cta-gradient`.
   - aligned marketing shell to theme-driven surface tokens and subtle interaction transitions.
2. Refined animation/diagram flow behavior:
   - updated `FlowLoopDiagram` connector paths and flow-dot keyframes for cleaner continuous motion.
3. Reduced light-theme glare:
   - tuned `lightColors` in `web/src/styles/theme.ts` to darker/more neutral background and surface tones, lower glow intensities, and softer highlight/border opacities.
   - reduced global CTA/focus glow intensity in `web/src/styles/globalStyles.ts`.
4. Added favicon polish:
   - linked `web/index.html` favicon metadata and added `web/public/favicon.svg` to remove browser console `favicon` 404 noise.
5. Validation:
   - `make web-check` (lint/test/build) passed after theme updates.
   - Playwright MCP smoke checks run on `/`, `/pricing`, `/login`/`/app/workspace` and mobile navigation toggle behavior.
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-03-01 (Code health uplift + ContinuWitty target-state guide)

1. Prioritized code-health uplift to `10.0` for active chat service surface:
   - refactored `internal/chat/service.go` into focused helper modules:
     - `internal/chat/service_stream_helpers.go`
     - `internal/chat/service_generation_helpers.go`
     - `internal/chat/service_fallback_helpers.go`
     - `internal/chat/service_observability_helpers.go`
   - kept behavior stable while reducing complexity/duplication and argument-smell hotspots.
2. Added test-side code-health uplift:
   - `internal/chat/service_test.go` now uses trace expectation helpers for reduced conditional complexity while preserving assertions.
3. Added high-priority strategic documentation:
   - new `docs/continuwitty-target-state.md` describing full-phase end-state value, workflows, role-specific benefits, KPI model, and rollout guidance once the roadmap is complete.
4. Validation executed:
   - `go test ./internal/chat`
   - `go test ./...`
   - `code_health_review` confirmed `10.0` for:
     - `internal/chat/service.go`
     - `internal/chat/service_stream_helpers.go`
     - `internal/chat/service_generation_helpers.go`
     - `internal/chat/service_fallback_helpers.go`
     - `internal/chat/service_observability_helpers.go`
     - `internal/chat/service_test.go`
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)` => `quality_gates=passed`.

### 2026-03-01 (Phase 35 kickoff: memory engagement tracking baseline)

1. Roadmap alignment and docs consolidation:
   - updated `Plan.md` with a canonical "Memory Improvements Alignment" section mapping `docs/memory-improvements.md` to Phase 35-40 execution.
   - added explicit Phase 35/36/37 sections and near-term execution order updates to avoid roadmap drift.
2. Schema baseline for engagement telemetry:
   - `db/init/001_schema.sql`
   - added engram counters: `access_count`, `last_accessed_at`, `useful_count`, `contradiction_count`.
   - added `engram_access_events` table and indexes for engram/session/source + recency access patterns.
3. Repository implementation:
   - added `internal/repository/engram_access.go` with `RecordEngramAccessEvents`.
   - write path appends access events and updates engram aggregate counters in one SQL flow per event.
4. Chat runtime integration:
   - `internal/chat/service.go` now records engram access usage for successful send and stream flows.
   - access recording failures are explicitly non-blocking and captured as lifecycle trace signals.
   - refactored stream-success handling into helper methods to keep code-health gates green.
5. Tests added/updated:
   - `internal/repository/engram_access_test.go`
   - `internal/chat/service_test.go`
   - coverage includes normalization defaults, dedupe behavior, and side-effect failure isolation.
6. Verification:
   - `go test ./...` passed.
   - CodeScene pre-commit safeguard passed (`quality_gates=passed`).
   - CodeScene reported a tooling notice: MCP server update available (`MCP-0.2.1`).

### 2026-02-22 (Go migration CP51: non-checkpoint code-health uplift for chat pinning repository tests)

1. Improved legacy non-checkpoint chat pinning repository tests:
   - `internal/repository/chat_pinning_test.go`
   - consolidated duplicated missing-row pin/unpin tests into:
     - `TestPinnedDocumentOperationsReturnZeroValueWhenRowMissing`
   - consolidated duplicated pinned-list tests into:
     - `TestListPinnedResourcesBuildsExpectedQueryAndArgs`
   - preserved engram/document query SQL assertions and argument contract checks.
2. Executed chat pinning tests one-by-one:
   - `TestPinEngramToSessionReturnsPinnedRecord`
   - `TestUnpinEngramFromSessionReturnsTrueWhenRemoved`
   - `TestPinnedDocumentOperationsReturnZeroValueWhenRowMissing`
   - `TestListPinnedResourcesBuildsExpectedQueryAndArgs`
   - `TestListPinnedEngramSummariesAppliesVisibilityFilters`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` improved from `9.38` to `9.51`
   - remaining note is a non-blocking large-test threshold edge.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - duplication fixed across the prior four pinning tests
     - one non-blocking large-method note introduced for the consolidated list test.

### 2026-02-22 (Go migration CP50: non-checkpoint code-health uplift for admin service implementation)

1. Improved legacy non-checkpoint admin service implementation:
   - `internal/admin/service.go`
   - reduced duplicated list input construction across session/engram/collection list operations via shared mapping helpers:
     - `sharedListRequestInput`
     - `toSharedListRequestInput`
     - `sessionInput`
     - `engramInput`
     - `collectionInput`
   - centralized repeated bool-result + not-found handling:
     - `boolResultNotFoundError`
   - centralized project resolution for write operations:
     - `resolveProjectIDForWrite`
   - extracted actor-structured move implementation in `moveEngramWithActor` while keeping public `MoveEngram` compatibility.
2. Executed affected admin service tests one-by-one:
   - `TestListMemoryAdminRequestsForwardSharedObject`
   - `TestListEngramsUsesRequestObject`
   - `TestUpdateCollectionRejectsStaleExpectedUpdatedAt`
   - `TestUpdateEngramRejectsStaleExpectedUpdatedAt`
   - `TestUpdateEngramUsesRepositoryRequestObject`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` improved from `8.54` to `9.68`
   - remaining note is a non-blocking public signature argument-count edge.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none.

### 2026-02-22 (Go migration CP49: non-checkpoint code-health uplift for admin service tests)

1. Improved legacy non-checkpoint admin service tests:
   - `internal/admin/service_test.go`
   - consolidated duplicated list-forwarding tests into one table-driven test:
     - `TestListMemoryAdminRequestsForwardSharedObject`
   - introduced `sharedListRequestCapture` to centralize forwarding assertions.
2. Executed admin service tests one-by-one:
   - `TestListMemoryAdminRequestsForwardSharedObject`
   - `TestListEngramsUsesRequestObject`
   - `TestUpdateCollectionRejectsStaleExpectedUpdatedAt`
   - `TestUpdateEngramRejectsStaleExpectedUpdatedAt`
   - `TestUpdateEngramUsesRepositoryRequestObject`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` improved from `9.38` to `10.0`
   - no remaining findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none.

### 2026-02-22 (Go migration CP48: non-checkpoint code-health uplift for admin engram repository tests)

1. Improved legacy non-checkpoint admin engram repository tests:
   - `internal/repository/admin_engram_test.go`
   - replaced high-argument row helper signatures with fixture structs:
     - `adminEngramRowFixture`
     - `adminEngramSourceRowFixture`
   - updated admin engram and admin engram update test call sites to use typed fixtures instead of long positional helper arguments.
2. Executed affected tests one-by-one:
   - `TestListAdminEngramsBuildsFiltersAndSearch`
   - `TestListAdminEngramSourcesReturnsRows`
   - `TestGetAdminEngramReturnsNilWhenMissing`
   - `TestGetAdminEngramHydratesSources`
   - `TestMoveAdminEngramProjectReturnsUpdatedRecordAndRunsDetachQuery`
   - `TestMoveAdminEngramProjectReturnsNilWhenNotFound`
   - `TestSoftDeleteEngramReturnsBool`
   - `TestRestoreEngramReturnsBool`
   - `TestBuildAdminEngramUpdateFieldsUsesPayloadValuesAndDefaults`
   - `TestBuildAdminEngramRetrievalTextUsesUpdateFields`
   - `TestBuildAdminEngramJSONPayloadOverridesMutableFields`
   - `TestReplaceAdminEngramSourcesReplacesRows`
   - `TestUpdateAdminEngramReturnsNilWhenMissing`
   - `TestUpdateAdminEngramPersistsFieldsAndOptionallySources`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` improved from `9.38` to `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` remained `10.0` after helper migration.
   - no remaining findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none.

### 2026-02-22 (Go migration CP47: non-checkpoint code-health uplift for admin engram update repository tests)

1. Improved legacy non-checkpoint admin engram update repository tests:
   - `internal/repository/admin_engram_update_test.go`
   - reduced large/complex update-path test by extracting fixture-driven setup/assert helpers:
     - `buildUpdateAdminEngramFixture`
     - `buildUpdateAdminEngramFakeQueryer`
     - `setupUpdateAdminEngramStubs`
     - `assertUpdateAdminEngramRecord`
     - `assertUpdateAdminEngramWrites`
   - preserved JSON payload assertions, SQL argument checks, source replacement verification, and embedding contract checks.
2. Executed admin engram update tests one-by-one:
   - `TestBuildAdminEngramUpdateFieldsUsesPayloadValuesAndDefaults`
   - `TestBuildAdminEngramRetrievalTextUsesUpdateFields`
   - `TestBuildAdminEngramJSONPayloadOverridesMutableFields`
   - `TestReplaceAdminEngramSourcesReplacesRows`
   - `TestUpdateAdminEngramReturnsNilWhenMissing`
   - `TestUpdateAdminEngramPersistsFieldsAndOptionallySources`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` improved from `9.25` to `10.0`
   - no remaining findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none.

### 2026-02-22 (Go migration CP46: non-checkpoint code-health uplift for engram write repository tests)

1. Improved legacy non-checkpoint engram write repository tests:
   - `internal/repository/engram_write_test.go`
   - reduced large/complex primary write-path test by extracting fixture-driven helpers:
     - `buildCreateEngramWithReportFixture`
     - `buildCreateEngramWithReportFakeQueryer`
     - `setupCreateEngramWithReportStubs`
     - `assertCreateEngramWithReportResult`
     - `assertCreateEngramWithReportWrites`
   - preserved SQL/argument assertions and enrichment report behavior while reducing method size/complexity.
2. Executed engram write tests one-by-one:
   - `TestCreateEngramWithReportPersistsEngramSourcesAndArtifacts`
   - `TestCreateEngramWithReportReturnsEmbedErrorAndSkipsWrites`
   - `TestCreateEngramReturnsCreatedResponse`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` improved from `9.26` to `10.0`
   - no remaining findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none.

### 2026-02-22 (Go migration CP45: non-checkpoint code-health uplift for chat pinning repository implementation)

1. Improved legacy non-checkpoint chat pinning repository implementation:
   - `internal/repository/chat_pinning.go`
   - reduced duplicated wrapper logic by extracting generic helpers:
     - `pinResourceRecord`
     - `listPinnedResourceRecords`
     - `mapPinnedResourceRows`
   - introduced shared mutation builders:
     - `engramMutationInput`
     - `documentMutationInput`
   - replaced high-argument internal mutation helper signatures with:
     - `pinnedResourceMutationInput`
2. Executed chat pinning tests one-by-one:
   - `TestPinEngramToSessionReturnsPinnedRecord`
   - `TestPinDocumentToSessionReturnsNilWhenResourceNotVisible`
   - `TestUnpinEngramFromSessionReturnsTrueWhenRemoved`
   - `TestUnpinDocumentFromSessionReturnsFalseWhenMissing`
   - `TestListPinnedEngramsReturnsRows`
   - `TestListPinnedDocumentsAppliesVisibilityFilter`
   - `TestListPinnedEngramSummariesAppliesVisibilityFilters`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` improved from `8.81` to `9.68`
   - remaining note is a non-blocking helper argument-count threshold edge.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - fixed code duplication across pin/unpin/list wrappers
     - fixed argument-count findings on `pinResourceToSession` and `unpinResourceFromSession`
     - introduced one non-blocking helper arg-count note.

### 2026-02-22 (Go migration CP44: non-checkpoint code-health uplift for document repository implementation)

1. Improved legacy non-checkpoint document repository implementation:
   - `internal/repository/document.go`
   - reduced query-path complexity by extracting focused helpers:
     - `normalizeDocumentChunkTopK`
     - `buildDocumentChunkQuerySQLAndParams`
     - `queryDocumentChunkCandidates`
     - `buildDocumentChunkQueryResults`
   - replaced argument-heavy chunk replacement input with:
     - `documentChunkReplaceInput`
   - split chunk replacement flow into dedicated helpers:
     - `deleteDocumentChunks`
     - `insertDocumentChunk`
2. Executed document repository tests one-by-one:
   - `TestUpsertDocumentWithChunksPersistsDocumentAndChunks`
   - `TestUpsertDocumentWithChunksFailsOnEmbeddingCountMismatch`
   - `TestListDocumentsAppliesProjectFilter`
   - `TestQueryDocumentChunksBuildsQueryAndReranks`
   - `TestBuildDocumentChunkWhereDefaultsToActorScopeOnly`
   - `TestUpsertDocumentWithChunksRejectsInvalidVisibility`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` improved from `8.81` to `9.68`
   - remaining note is a non-blocking helper arg-count threshold edge.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - fixed `Complex Method` and `Overall Code Complexity`
     - replaced previous argument-count issue on `replaceDocumentChunks` with a helper arg-count note.

### 2026-02-22 (Go migration CP43: non-checkpoint code-health uplift for document repository tests)

1. Improved legacy non-checkpoint document repository tests:
   - `internal/repository/document_test.go`
   - replaced high-argument row helper with fixture struct:
     - `documentRecordRowFixture`
     - `documentRecordRowValues(fixture documentRecordRowFixture)`
   - reduced large tests by extracting focused setup/assertion helpers for:
     - deterministic clock and embed stubs
     - payload construction
     - SQL/args/result assertions
2. Executed document repository tests one-by-one:
   - `TestUpsertDocumentWithChunksPersistsDocumentAndChunks`
   - `TestUpsertDocumentWithChunksFailsOnEmbeddingCountMismatch`
   - `TestListDocumentsAppliesProjectFilter`
   - `TestQueryDocumentChunksBuildsQueryAndReranks`
   - `TestBuildDocumentChunkWhereDefaultsToActorScopeOnly`
   - `TestUpsertDocumentWithChunksRejectsInvalidVisibility`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` improved from `8.72` to `9.68`
   - remaining notes are non-blocking helper arg-count threshold edges.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - fixed both large-method findings
     - replaced old argument-heavy helper finding with new helper arg-count notes.

### 2026-02-22 (Go migration CP42: non-checkpoint code-health uplift for collection repository tests)

1. Improved legacy non-checkpoint collection repository tests:
   - `internal/repository/collection_test.go`
   - replaced high-argument row-value helper with fixture struct:
     - `collectionRowFixture`
     - `collectionRowValues(fixture collectionRowFixture)`
   - consolidated duplicated missing-row tests:
     - merged `TestGetCollectionReturnsNilWhenMissing` and `TestUpdateCollectionReturnsNilWhenMissing`
       into `TestGetAndUpdateCollectionReturnNilWhenMissing` with subtests.
2. Executed collection repository tests one-by-one:
   - `TestListCollectionsBuildsFilters`
   - `TestGetAndUpdateCollectionReturnNilWhenMissing`
   - `TestCreateCollectionUsesGeneratedID`
   - `TestCreateCollectionMapsDuplicateNameError`
   - `TestSoftDeleteCollectionReturnsBool`
   - `TestAddCollectionItemsReturnsCountAndSkipsEmpty`
   - `TestRemoveCollectionItemReturnsBool`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` improved from `9.09` to `10.0`
   - `code_health_review` now reports no findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP41: non-checkpoint code-health uplift for OAuth repository tests)

1. Improved legacy non-checkpoint OAuth repository tests:
   - `internal/repository/oauth_test.go`
   - replaced high-argument row-value helpers with fixture structs:
     - `oauthClientRowFixture`
     - `oauthAuthorizationCodeRowFixture`
   - updated helper signatures:
     - `oauthClientRowValues(fixture oauthClientRowFixture)`
     - `oauthAuthorizationCodeRowValues(fixture oauthAuthorizationCodeRowFixture)`
2. Executed OAuth repository tests one-by-one:
   - `TestCreateOAuthClientReturnsCreatedRecord`
   - `TestGetOAuthClientReturnsNilWhenMissing`
   - `TestCreateOAuthAuthorizationCodeReturnsRecord`
   - `TestGetOAuthAuthorizationCodeByHashReturnsRecord`
   - `TestConsumeOAuthAuthorizationCodeReturnsNilWhenAlreadyConsumed`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` improved from `9.38` to `10.0`
   - `code_health_review` now reports no findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP40: non-checkpoint code-health uplift for chat repository payload normalization)

1. Improved legacy non-checkpoint chat repository implementation:
   - `internal/repository/chat.go`
   - refactored payload normalization flow:
     - create path split into defaults and enum validation helpers.
     - update path switched to shared optional enum normalizer.
   - added helpers:
     - `applyCreatePayloadDefaults`
     - `validateCreatePayloadEnums`
     - `normalizeOptionalEnum[T ~string]`
2. Executed chat repository tests one-by-one:
   - `TestCreateChatSessionReturnsInsertedRecord`
   - `TestListChatSessionsAppliesVisibilityAndProjectFilter`
   - `TestGetChatSessionAdminRecordReturnsRecord`
   - `TestChatSessionGetAndUpdateReturnNilWhenRowMissing`
   - `TestUpdateChatSessionValidatesProviderValue`
   - `TestNormalizeCreatePayloadRejectsInvalidVisibility`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` improved from `9.02` to `9.68`
   - `code_health_review` retains a non-blocking threshold-edge note:
     - `applyCreatePayloadDefaults` with `cc = 9`.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - fixed `Bumpy Road Ahead` and `Overall Code Complexity`
     - one `Complex Method` finding moved to new helper at threshold edge (`cc = 9`).

### 2026-02-22 (Go migration CP39: non-checkpoint code-health uplift for chat repository tests)

1. Improved legacy non-checkpoint chat repository tests:
   - `internal/repository/chat_test.go`
   - consolidated duplicated nil-row tests into one subtest-based test:
     - `TestChatSessionGetAndUpdateReturnNilWhenRowMissing`
   - replaced high-argument row helper with fixture struct:
     - added `chatSessionRowFixture`
     - changed `chatSessionRowValues` to accept fixture struct instead of 16 parameters.
2. Executed chat repository tests one-by-one:
   - `TestCreateChatSessionReturnsInsertedRecord`
   - `TestListChatSessionsAppliesVisibilityAndProjectFilter`
   - `TestGetChatSessionAdminRecordReturnsRecord`
   - `TestChatSessionGetAndUpdateReturnNilWhenRowMissing`
   - `TestUpdateChatSessionValidatesProviderValue`
   - `TestNormalizeCreatePayloadRejectsInvalidVisibility`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` improved from `9.09` to `10.0`
   - `code_health_review` now reports no findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP38: non-checkpoint code-health uplift for OAuth repository fetch paths)

1. Improved legacy non-checkpoint OAuth repository querying:
   - `internal/repository/oauth.go`
   - replaced duplicated `QueryRow + scan + ErrNoRows` patterns with shared helper:
     - `queryOptionalRecord[T any]`
   - applied helper in:
     - `GetOAuthClient`
     - `GetOAuthAuthorizationCodeByHash`
     - `ConsumeOAuthAuthorizationCode`
2. Executed OAuth repository tests one-by-one:
   - `TestCreateOAuthClientReturnsCreatedRecord`
   - `TestGetOAuthClientReturnsNilWhenMissing`
   - `TestCreateOAuthAuthorizationCodeReturnsRecord`
   - `TestGetOAuthAuthorizationCodeByHashReturnsRecord`
   - `TestConsumeOAuthAuthorizationCodeReturnsNilWhenAlreadyConsumed`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` improved from `9.38` to `10.0`
   - `code_health_review` now reports no findings.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP37: non-checkpoint code-health uplift for embeddings fallback flow)

1. Improved legacy non-checkpoint embedding service fallback handling:
   - `internal/embeddings/service.go`
   - removed duplicated fallback logic by introducing shared generic helper:
     - `callWithFallback[T any]`
   - `embedWithFallback` and `embedManyWithFallback` now route through one fallback execution path.
2. Executed embeddings tests one-by-one:
   - `TestEmbeddingServiceFallsBackToLocalProvider`
   - `TestEmbeddingServiceEmbedManyUsesProviderIDFromActiveProvider`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` improved from `9.09` to `9.68`
   - remaining note is non-blocking module-level `String Heavy Function Arguments`.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP36: non-checkpoint code-health uplift for user repository scans)

1. Improved legacy non-checkpoint repository mapping:
   - `internal/repository/user.go`
   - replaced duplicated scan-to-model field assignment by introducing shared helper:
     - `buildScannedUserRecord`
   - `userRecordFromScan` and `userAuthRecordFromScan` now reuse shared scanned user fields mapping.
2. Executed repository user tests one-by-one:
   - `TestGetUserAuthRecordLooksUpUsername`
   - `TestListUsersReturnsRecords`
   - `TestCreateUserReturnsCreatedUser`
   - `TestCreateUserReturnsUsernameExistsOnDuplicate`
   - `TestUpdateUserReturnsNilWhenNotFound`
   - `TestUpdateUserAppliesProvidedFields`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` improved from `9.38` to `10.0`
   - `code_health_review` now reports no findings for this file.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP35: non-checkpoint code-health uplift for session token decode)

1. Improved legacy non-checkpoint auth utility:
   - `internal/auth/session.go`
   - refactored `Decode` into focused helpers:
     - `parseSessionToken`
     - `validateSessionTokenSignature`
     - `decodeSessionStatePayload`
     - `validateSessionTTL`
   - preserved behavior for invalid tokens, signature verification, and issued-at/TTL expiry handling.
2. Executed auth session tests one-by-one:
   - `TestSessionManagerEncodeDecodeRoundTrip`
   - `TestSessionManagerDecodeRejectsTamperedToken`
   - `TestSessionManagerDecodeRequestReadsCookie`
   - `TestNewSessionManagerRejectsEmptySecret`
   - `TestSessionManagerDecodeRejectsExpiredToken`
3. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
4. CodeScene checks:
   - `/Users/mukundhan/Projects/engram/internal/auth/session.go` improved from `9.38` to `9.68`
   - `code_health_review` now has no `Complex Method` or `Complex Conditional` findings on `Decode`.
5. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings:
     - fixed `Complex Method` and `Complex Conditional` in `Decode`
     - introduced non-blocking module-level `String Heavy Function Arguments` note.

### 2026-02-22 (Go migration CP34: session-auth engram route parity + >9.5 code-health gate)

1. Added session-auth engram route set:
   - `internal/api/session_engrams.go` (new)
   - mounted in `internal/api/session_auth.go`:
     - `POST /api/v1/engrams`
     - `GET /api/v1/engrams`
     - `POST /api/v1/engrams/query`
     - `GET /api/v1/engrams/{engram_id}/sources`
     - `GET /api/v1/engrams/{engram_id}/rehydrate`
2. Wired runtime dependencies and project-resolution bridge:
   - `cmd/api/main.go`
   - added repository-backed `SessionAuthDependencies` callbacks for engram create/list/query/rehydrate/sources.
   - added explicit project/default-project resolution helpers for session engram create behavior parity.
   - refactored dependency builders into focused helper functions to keep CodeScene score at `10.0`.
3. Added repository helper:
   - `internal/repository/engram.go`
   - `BuildLocalQueryLiteral(query string, embeddingDim int)` for deterministic local query embedding literal generation.
4. Added/updated migrated tests:
   - `internal/api/session_engrams_test.go` (new):
     - `TestMountSessionAuthRoutesEngramCollectionRoutesUseRepository`
     - `TestMountSessionAuthRoutesCreateEngramUsesProjectResolution`
     - `TestMountSessionAuthRoutesRehydrateReturns404WhenMissing`
     - `TestMountSessionAuthRoutesListEngramSourcesUsesRepository`
     - `TestMountSessionAuthRoutesCreateEngramRequiresProjectOrDefault`
   - `internal/api/router_test.go`:
     - added route mount assertions for `/api/v1/engrams` with/without required session engram dependencies.
5. Executed migrated tests one-by-one:
   - `TestMountSessionAuthRoutesEngramCollectionRoutesUseRepository`
   - `TestMountSessionAuthRoutesCreateEngramUsesProjectResolution`
   - `TestMountSessionAuthRoutesRehydrateReturns404WhenMissing`
   - `TestMountSessionAuthRoutesListEngramSourcesUsesRepository`
   - `TestMountSessionAuthRoutesCreateEngramRequiresProjectOrDefault`
   - `TestSessionAuthRoutesNotMountedWithoutDependencies`
   - `TestSessionAuthRoutesMountedWithDependencies`
6. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
7. File-level CodeScene checks (checkpoint-touched files):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/session_engrams.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/session_engrams_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - finding: unchanged non-blocking `Primitive Obsession` note in `internal/repository/engram.go`

### 2026-02-22 (Go migration CP33: role-aware `/api/v1/users` parity + auth/session code-health uplift)

1. Added session-auth user-management API routes:
   - `internal/api/session_users.go` (new)
   - mounted under `internal/api/session_auth.go`:
     - `GET /api/v1/users` (admin-only list with limit/offset validation)
     - `POST /api/v1/users` (admin-only create with role/password/username validation + duplicate conflict mapping)
     - `PATCH /api/v1/users/{user_id}` (admin-only partial update with empty-payload guard)
   - preserved `/api/v1/me` behavior via shared authenticated actor resolution helper.
2. Wired runtime dependencies for new routes:
   - `cmd/api/main.go`
   - added repository-backed list/create/update callbacks and password hashing dependency to `SessionAuthDependencies`.
3. Added/updated migrated tests:
   - `internal/api/session_users_test.go` (new):
     - `TestMountSessionAuthRoutesAdminCanManageUsers`
     - `TestMountSessionAuthRoutesNonAdminCannotAccessAdminRoutes`
     - `TestMountSessionAuthRoutesCreateUserReturnsConflictForDuplicateUsername`
     - `TestMountSessionAuthRoutesUpdateUserRequiresFields`
   - `internal/api/router_test.go`:
     - route-mount assertions for `/api/v1/users` with and without session-auth dependencies.
4. Executed migrated tests one-by-one:
   - `TestSessionAuthRoutesNotMountedWithoutDependencies`
   - `TestSessionAuthRoutesMountedWithDependencies`
   - `TestMountSessionUIRoutesHomeRedirectsToLoginWhenUnauthenticated`
   - `TestMountSessionUIRoutesDashboardRedirectsToLoginWhenUnauthenticated`
   - `TestMountSessionUIRoutesAdminRedirectsToLoginWhenUnauthenticated`
   - `TestMountSessionUIRoutesLoginRejectsInvalidCredentials`
   - `TestMountSessionUIRoutesLoginRejectsInvalidCSRF`
   - `TestMountSessionUIRoutesLoginRateLimitAfterRepeatedFailures`
   - `TestMountSessionUIRoutesLoginAndLogoutWorkflow`
   - `TestMountSessionUIRoutesAdminRejectsNonAdminRole`
   - `TestMountSessionUIRoutesAdminAllowsAdminRole`
   - `TestMountSessionUIRoutesLoginRedirectPathSanitization`
   - `TestMountSessionUIRoutesLogoutRejectsInvalidCSRF`
   - `TestMountSessionUIRoutesLoginFailureWritesAuditLog`
   - `TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie`
   - `TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag`
   - `TestMountSessionAuthRoutesLoginSetsSessionCookie`
   - `TestMountSessionAuthRoutesLoginRejectsInvalidCSRF`
   - `TestMountSessionAuthRoutesMeUsesSessionActorMiddleware`
   - `TestSessionActorMiddlewareInjectsActorFromSessionCookie`
   - `TestSessionActorMiddlewareSkipsInactiveUsers`
   - `TestSessionActorMiddlewareIgnoresInvalidSessionCookie`
   - `TestMountSessionAuthRoutesAdminCanManageUsers`
   - `TestMountSessionAuthRoutesNonAdminCannotAccessAdminRoutes`
   - `TestMountSessionAuthRoutesCreateUserReturnsConflictForDuplicateUsername`
   - `TestMountSessionAuthRoutesUpdateUserRequiresFields`
5. Additional code-health uplift while in this slice:
   - `internal/api/session_actor_middleware.go`: extracted actor-resolution helpers to reduce complexity.
   - `cmd/api/main.go`: split runtime auth wiring into smaller helper functions to satisfy CodeScene pre-commit gate.
6. Full Go verification:
   - `go test ./...` passed.
7. CodeScene health checks:
   - scored all `.go` files in repository (79 files), including struct-only model review follow-up.
   - touched/uplifted file scores:
     - `cmd/api/main.go` -> `10.0`
     - `internal/api/session_auth.go` -> `10.0`
     - `internal/api/session_users.go` -> `10.0`
     - `internal/api/session_users_test.go` -> `9.68`
     - `internal/api/session_actor_middleware.go` -> `9.68`
     - `internal/api/router_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP31: distributed limiter parity baseline)

1. Added distributed `rate_limit_state` persistence for Go auth limiter state:
   - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit_store_pgx.go`
   - introduced `PGXRateLimitStore` with row-lock + mutate semantics for namespace/key limiter entries.
2. Refactored auth limiter code into focused modules while preserving behavior:
   - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit.go` (shared limiter contracts/helpers)
   - `/Users/mukundhan/Projects/engram/internal/auth/login_guard.go` (`LoginAttemptGuard`)
   - `/Users/mukundhan/Projects/engram/internal/auth/request_limiter.go` (`RequestRateLimiter`)
   - added options-based constructors and `SetDistributedStore(...)` hooks for runtime wiring.
3. Updated runtime wiring:
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go`
   - login guard now uses `auth.NewPGXRateLimitStore(pool)` and enables distributed state under `login_attempts`.
4. Added/updated migrated tests:
   - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit_test.go`
   - added distributed/fallback coverage:
     - `TestLoginAttemptGuardDistributedStateSharedAcrossInstances`
     - `TestLoginAttemptGuardFallsBackToLocalStateWhenDistributedStoreFails`
     - `TestRequestRateLimiterDistributedStateSharedAcrossInstances`
     - `TestRequestRateLimiterFallsBackToLocalStateWhenDistributedStoreFails`
   - refactored request limiter threshold assertions into helpers to reduce test complexity.
5. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestRegisterFailureLocksAfterMaxAttempts$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestCheckUnlocksAfterLockoutExpiry$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestFailureWindowDropsStaleAttempts$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestRegisterSuccessClearsPriorFailures$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestLoginAttemptGuardDistributedStateSharedAcrossInstances$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestLoginAttemptGuardFallsBackToLocalStateWhenDistributedStoreFails$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestRequestRateLimiterThresholdBehavior$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestRequestRateLimiterDistributedStateSharedAcrossInstances$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestRequestRateLimiterFallsBackToLocalStateWhenDistributedStoreFails$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginRateLimitAfterRepeatedFailures$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginFailureWritesAuditLog$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$' -v`
6. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
7. File-level CodeScene checks (all Go files before commit):
   - scored all `.go` files in repository (78 files at this checkpoint).
   - struct-only model files reviewed with `code_health_review`:
     - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `score=null`, findings none
   - checkpoint-touched file scores:
     - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/login_guard.go` -> `9.68`
     - `/Users/mukundhan/Projects/engram/internal/auth/request_limiter.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit_store_pgx.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit_test.go` -> `9.68`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: non-blocking arg-count warning in test helper (`assertConsumeBlocked`)

### 2026-02-22 (Go migration CP32: UI/admin auth integration hardening)

1. Added admin UI route parity with role enforcement:
   - `/Users/mukundhan/Projects/engram/internal/api/session_ui.go`
   - added `GET /ui/admin` behavior:
     - redirects unauthenticated requests to `/login`
     - returns `403` JSON (`Admin role required`) for authenticated non-admin actors
     - renders admin migration page for admin users
2. Hardened auth/session UI helpers and reduced complexity:
   - `/Users/mukundhan/Projects/engram/internal/api/session_ui.go`
   - added shared user+csrf state resolver for UI route handlers.
   - replaced argument-heavy helpers with request structs.
   - encapsulated repeated auth/session conditionals.
3. Hardened session auth CSRF + auth record validation:
   - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go`
   - unified required/optional CSRF validation paths.
   - reduced duplicated and complex conditional branches in login/logout validation helpers.
4. Expanded migrated tests:
   - `/Users/mukundhan/Projects/engram/internal/api/session_ui_test.go`
     - added:
       - `TestMountSessionUIRoutesAdminRedirectsToLoginWhenUnauthenticated`
       - `TestMountSessionUIRoutesAdminRejectsNonAdminRole`
       - `TestMountSessionUIRoutesAdminAllowsAdminRole`
     - refactored test helpers to reduce duplication/complexity.
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go`
     - route mount assertions now include `/ui/admin` behavior when session routes are mounted/unmounted.
5. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionAuthRoutesNotMountedWithoutDependencies$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionAuthRoutesMountedWithDependencies$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesHomeRedirectsToLoginWhenUnauthenticated$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesDashboardRedirectsToLoginWhenUnauthenticated$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesAdminRedirectsToLoginWhenUnauthenticated$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCredentials$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCSRF$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginRateLimitAfterRepeatedFailures$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginAndLogoutWorkflow$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesAdminRejectsNonAdminRole$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesAdminAllowsAdminRole$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginRedirectPathSanitization$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLogoutRejectsInvalidCSRF$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionUIRoutesLoginFailureWritesAuditLog$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesLoginRejectsInvalidCSRF$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesMeUsesSessionActorMiddleware$' -v`
6. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
7. File-level CodeScene checks (all Go files before commit):
   - scored all `.go` files in repository (78 files at this checkpoint).
   - struct-only model files reviewed:
     - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `score=null`, findings none
     - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `score=null`, findings none
   - CP32 touched files:
     - `/Users/mukundhan/Projects/engram/internal/api/session_ui.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/session_ui_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP30: login guard + audit parity baseline)

1. Added Go login/rate-limit primitives:
   - `internal/auth/ratelimit.go`
   - `LoginAttemptGuard` and `RequestRateLimiter` parity semantics with configurable thresholds/windows and test clock injection.
2. Added Go audit event logger:
   - `internal/audit/audit.go`
   - JSONL request-event writer with sanitization/truncation and optional stdout mirroring.
3. Wired runtime dependencies:
   - `cmd/api/main.go`
   - session auth dependencies now include:
     - login-attempt guard (`LOGIN_RATE_LIMIT_*` settings)
     - audit logger (`AUDIT_LOG_*` settings)
4. Updated session auth/UI flow:
   - `internal/api/session_auth.go`
     - added dependency hooks (`LoginAttemptGuard`, `LogAuditEvent`).
     - refactored audit helper signature to satisfy CodeScene argument-count gate.
   - `internal/api/session_ui.go`
     - login preconditions now include login-attempt guard enforcement.
     - login/logout paths now emit audit events (`login_success`, `login_failed`, `login_csrf_rejected`, `login_rate_limited`, `logout_success`, `logout_csrf_rejected`).
     - lockout responses return `429` JSON with retry detail.
5. Added/updated tests:
   - `internal/auth/ratelimit_test.go`
   - `internal/audit/audit_test.go`
   - `internal/api/session_ui_test.go`:
     - `TestMountSessionUIRoutesLoginRateLimitAfterRepeatedFailures`
     - `TestMountSessionUIRoutesLoginFailureWritesAuditLog`
6. Executed migrated tests one-by-one:
   - `go test ./internal/auth -run '^TestRegisterFailureLocksAfterMaxAttempts$'`
   - `go test ./internal/auth -run '^TestCheckUnlocksAfterLockoutExpiry$'`
   - `go test ./internal/auth -run '^TestFailureWindowDropsStaleAttempts$'`
   - `go test ./internal/auth -run '^TestRegisterSuccessClearsPriorFailures$'`
   - `go test ./internal/auth -run '^TestRequestRateLimiterThresholdBehavior$'`
   - `go test ./internal/audit -run '^TestLogRequestEventWritesJSONLine$'`
   - `go test ./internal/audit -run '^TestLogRequestEventTruncatesOversizedPayload$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesHomeRedirectsToLoginWhenUnauthenticated$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesDashboardRedirectsToLoginWhenUnauthenticated$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCredentials$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRateLimitAfterRepeatedFailures$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginAndLogoutWorkflow$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRedirectPathSanitization$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLogoutRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginFailureWritesAuditLog$'`
   - `go test ./internal/api -run '^TestSessionAuthRoutesNotMountedWithoutDependencies$'`
   - `go test ./internal/api -run '^TestSessionAuthRoutesMountedWithDependencies$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesMeUsesSessionActorMiddleware$'`
   - `go test ./internal/auth -run '^TestSessionManagerEncodeDecodeRoundTrip$'`
   - `go test ./internal/auth -run '^TestSessionManagerDecodeRejectsExpiredToken$'`
7. Full Go verification:
   - `go test ./...` passed.
8. File-level CodeScene checks before commit:
   - scored all Go files in repository (73 files at this checkpoint).
   - struct-only model files explicitly reviewed:
     - `internal/models/oauth.go`
     - `internal/models/project.go`
     - `internal/models/collection.go`
     - `internal/models/engram.go`
     - `code_health_review` returned `score=null`, `review=[]`.
   - changed-file score highlights:
     - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/ratelimit_test.go` -> `9.61`
     - `/Users/mukundhan/Projects/engram/internal/audit/audit.go` -> `9.68`
     - `/Users/mukundhan/Projects/engram/internal/audit/audit_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/session_ui.go` -> `8.81`
     - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `8.28`
     - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
9. CodeScene pre-commit safeguard:
   - initial run failed on:
     - `handleLoginSubmit` complexity threshold
     - `logAuditEventRequest` argument-count threshold
   - refactored and reran:
     - final `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)` -> `quality_gates=passed`

### 2026-02-22 (Go migration CP29: UI/login parity baseline)

1. Added session-backed UI auth routes:
   - `internal/api/session_ui.go`
   - `GET /` redirects to `/login` when unauthenticated and `/ui` when authenticated.
   - `GET /login` renders login form with hidden `csrf_token`.
   - `POST /login` authenticates against user repository and refreshes session/CSRF state.
   - `POST /logout` validates form CSRF token and clears session cookie.
   - `GET /ui` renders authenticated dashboard and logout form with CSRF token.
2. Updated router composition to mount UI routes alongside session API routes:
   - `internal/api/router.go`
3. Refactored shared session helpers for route parity:
   - `internal/api/session_auth.go`
   - extracted reusable CSRF session-state helper and authenticated-session state builder.
4. Added migrated tests:
   - `internal/api/session_ui_test.go`
   - updated `internal/api/router_test.go` for `/login` mounting expectations.
5. Executed migrated tests one-by-one:
   - `go test ./internal/api -run '^TestMountSessionUIRoutesHomeRedirectsToLoginWhenUnauthenticated$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesDashboardRedirectsToLoginWhenUnauthenticated$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCredentials$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginAndLogoutWorkflow$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLoginRedirectPathSanitization$'`
   - `go test ./internal/api -run '^TestMountSessionUIRoutesLogoutRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestSessionAuthRoutesNotMountedWithoutDependencies$'`
   - `go test ./internal/api -run '^TestSessionAuthRoutesMountedWithDependencies$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesMeUsesSessionActorMiddleware$'`
   - `go test ./internal/auth -run '^TestSessionManagerEncodeDecodeRoundTrip$'`
   - `go test ./internal/auth -run '^TestSessionManagerDecodeRejectsExpiredToken$'`
6. Full Go verification:
   - `go test ./...` passed.
7. File-level CodeScene checks before commit:
   - scored all 71 Go files via `code_health_score`.
   - struct-only model files explicitly reviewed:
     - `internal/models/oauth.go`
     - `internal/models/project.go`
     - `internal/models/collection.go`
     - `internal/models/engram.go`
     - `code_health_review` results: `score=null`, `review=[]`.
   - changed-file score highlights:
     - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `8.28`
     - `/Users/mukundhan/Projects/engram/internal/api/session_ui.go` -> `8.81`
     - `/Users/mukundhan/Projects/engram/internal/api/session_ui_test.go` -> `8.81`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP28: session hardening baseline)

1. Hardened session token lifecycle semantics:
   - `internal/auth/session.go`
   - added `SessionState.IssuedAt`.
   - added `SessionManagerOptions` (`CookieName`, `TTL`, `Now`) and `NewSessionManagerWithOptions`.
   - `NewSessionManager` now applies a default 24-hour TTL.
   - `Encode` now backfills issued-at when empty; `Decode` rejects missing/invalid/expired issued-at.
2. Hardened session-auth cookie behavior and improved route maintainability:
   - `internal/api/session_auth.go`
   - session cookie write path now sets `Secure`, `MaxAge`, and `Expires` using runtime config and session TTL.
   - logout clear-cookie path now preserves secure-flag parity.
   - refactored `MountSessionAuthRoutes` by extracting csrf/login/logout/me handlers and helper functions to satisfy code-health gates.
3. Updated runtime wiring:
   - `cmd/api/main.go`
   - `SessionAuthDependencies` now receives `CookieSecure` from `config.IsProductionEnv`.
4. Added/updated tests:
   - `internal/auth/session_test.go`
     - `TestSessionManagerEncodeDecodeRoundTrip` now validates issued-at population.
     - `TestSessionManagerDecodeRejectsExpiredToken` verifies TTL expiry handling with deterministic clock injection.
   - `internal/api/session_auth_test.go`
     - added `TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag`.
     - strengthened `TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie` to assert positive cookie `MaxAge`.
5. Executed migrated tests one-by-one:
   - `go test ./internal/auth -run '^TestSessionManagerEncodeDecodeRoundTrip$'`
   - `go test ./internal/auth -run '^TestSessionManagerDecodeRejectsExpiredToken$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFCookieHonorsSecureFlag$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesLoginRejectsInvalidCSRF$'`
   - `go test ./internal/api -run '^TestMountSessionAuthRoutesMeUsesSessionActorMiddleware$'`
6. Full Go verification:
   - `go test ./...` passed.
7. File-level CodeScene checks before commit:
   - scored all Go files in the repository via `code_health_score`.
   - struct-only model files with unavailable score were explicitly reviewed:
     - `internal/models/oauth.go`
     - `internal/models/project.go`
     - `internal/models/collection.go`
     - `internal/models/engram.go`
     - `code_health_review` results: `score=null`, `review=[]`.
   - changed-file score highlights:
     - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `8.28`
     - `/Users/mukundhan/Projects/engram/internal/api/session_auth_test.go` -> `10.0`
     - `/Users/mukundhan/Projects/engram/internal/auth/session.go` -> `9.38`
     - `/Users/mukundhan/Projects/engram/internal/auth/session_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - first run failed due complexity findings in `MountSessionAuthRoutes` and `TestSessionManagerEncodeDecodeRoundTrip`.
   - applied refactors:
     - extracted session-auth handlers/helpers in `internal/api/session_auth.go`.
     - extracted assertion helpers in `internal/auth/session_test.go`.
   - reran tests and safeguard:
     - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
     - result: `quality_gates=passed`
     - notes: `MountSessionAuthRoutes` complex-method issue fixed; remaining findings were non-blocking.

### 2026-02-22 (Go migration CP9: rehydration/source read-path parity)

1. Added rehydration/source repository operations:
   - `internal/repository/engram_rehydration.go`
   - `GetRehydrationBundle`
   - `GetEngramSources`
   - actor-scoped visibility checks for parity with Python read-path access control
2. Added response model shapes:
   - `internal/models/engram.go`
   - `RehydrationBundle`
   - `EngramSourceRecord`
3. Added rehydration/source tests:
   - `internal/repository/engram_rehydration_test.go`
   - `TestGetRehydrationBundleReturnsNilWhenNotFound`
   - `TestGetRehydrationBundleBuildsContextWithVisibilityFilter`
   - `TestGetEngramSourcesReturnsRowsWhenVisible`
   - `TestGetEngramSourcesReturnsEmptyWhenNotVisible`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestGetRehydrationBundleReturnsNilWhenNotFound$' -v`
   - `go test ./internal/repository -run '^TestGetRehydrationBundleBuildsContextWithVisibilityFilter$' -v`
   - `go test ./internal/repository -run '^TestGetEngramSourcesReturnsRowsWhenVisible$' -v`
   - `go test ./internal/repository -run '^TestGetEngramSourcesReturnsEmptyWhenNotVisible$' -v`
5. Full Go verification:
   - `go test ./...`
6. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP10: engram write-path parity)

1. Added engram write-path repository operations:
   - `internal/repository/engram_write.go`
   - `CreateEngramWithReport`
   - `CreateEngram`
   - insert helpers for engram/source/artifact persistence.
2. Added create response model:
   - `internal/models/engram.go`
   - `EngramCreateResponse`
3. Added deterministic write seams for testability:
   - `newEngramUUID`
   - `newWriteUUID`
   - `nowUTC`
   - `embedEngramText`
   - `resolveEnrichedPayload`
4. Added write-path tests:
   - `internal/repository/engram_write_test.go`
   - `TestCreateEngramWithReportPersistsEngramSourcesAndArtifacts`
   - `TestCreateEngramWithReportReturnsEmbedErrorAndSkipsWrites`
   - `TestCreateEngramReturnsCreatedResponse`
5. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestCreateEngramWithReportPersistsEngramSourcesAndArtifacts$' -v`
   - `go test ./internal/repository -run '^TestCreateEngramWithReportReturnsEmbedErrorAndSkipsWrites$' -v`
   - `go test ./internal/repository -run '^TestCreateEngramReturnsCreatedResponse$' -v`
6. Full Go verification:
   - `go test ./...`
7. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP11: chat session repository baseline)

1. Added chat models and enum parsers:
   - `internal/models/chat.go`
   - `ChatProvider`, `VisibilityScope`, `ChatAutosaveStrategy`
   - `ChatSessionCreateRequest`, `ChatSessionUpdateRequest`, `ChatSessionRecord`
2. Added chat session repository operations:
   - `internal/repository/chat.go`
   - `CreateChatSession`
   - `ListChatSessions`
   - `GetChatSession`
   - `UpdateChatSession`
3. Added chat repository tests:
   - `internal/repository/chat_test.go`
   - `TestCreateChatSessionReturnsInsertedRecord`
   - `TestListChatSessionsAppliesVisibilityAndProjectFilter`
   - `TestGetChatSessionReturnsNilWhenMissing`
   - `TestUpdateChatSessionReturnsNilWhenNoRows`
   - `TestUpdateChatSessionValidatesProviderValue`
   - `TestNormalizeCreatePayloadRejectsInvalidVisibility`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestCreateChatSessionReturnsInsertedRecord$' -v`
   - `go test ./internal/repository -run '^TestListChatSessionsAppliesVisibilityAndProjectFilter$' -v`
   - `go test ./internal/repository -run '^TestGetChatSessionReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestUpdateChatSessionReturnsNilWhenNoRows$' -v`
   - `go test ./internal/repository -run '^TestUpdateChatSessionValidatesProviderValue$' -v`
   - `go test ./internal/repository -run '^TestNormalizeCreatePayloadRejectsInvalidVisibility$' -v`
5. Full Go verification:
   - `go test ./...`
6. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP12: project repository baseline)

1. Added project model:
   - `internal/models/project.go`
   - `ProjectRecord`
2. Added project repository operations:
   - `internal/repository/project.go`
   - `ListProjectsForActor`
   - `GetProjectForActor`
   - `CreateProject`
   - `EnsureProjectExists`
   - `GetUserDefaultProjectID`
   - `SetUserDefaultProjectID`
3. Added project repository tests:
   - `internal/repository/project_test.go`
   - `TestListProjectsForActorScopesNonAdminAndArchived`
   - `TestGetProjectForActorReturnsNilWhenMissing`
   - `TestCreateProjectReturnsRecord`
   - `TestEnsureProjectExistsReturnsExistingBeforeCreate`
   - `TestGetUserDefaultProjectIDReturnsValueAndNil`
   - `TestSetUserDefaultProjectIDReturnsBool`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestListProjectsForActorScopesNonAdminAndArchived$' -v`
   - `go test ./internal/repository -run '^TestGetProjectForActorReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestCreateProjectReturnsRecord$' -v`
   - `go test ./internal/repository -run '^TestEnsureProjectExistsReturnsExistingBeforeCreate$' -v`
   - `go test ./internal/repository -run '^TestGetUserDefaultProjectIDReturnsValueAndNil$' -v`
   - `go test ./internal/repository -run '^TestSetUserDefaultProjectIDReturnsBool$' -v`
5. Full Go verification:
   - `go test ./...`
6. File-level CodeScene checks (all current Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `N/A` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (CodeScene pre-commit safeguard for immediate-phase closeout bundle)

1. Ran CodeScene MCP pre-commit health gate on the working tree:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
  - result: `quality_gates=passed`
  - findings: none

### 2026-02-22 (Phase 34 security audit remediation program)

1. Implemented production config hardening with fail-fast validation:
   - `api/app/config.py`
   - production startup now rejects insecure defaults/short values for:
     - `APP_SESSION_SECRET`
     - `MCP_TOKEN_PEPPER`
     - `OAUTH_CLIENT_SECRET_PEPPER`
     - `UI_DEMO_PASSWORD`
   - added `OAUTH_REQUIRE_PROTECTED_REGISTRATION` enforcement for production.
2. Hardened bootstrap auth behavior for production deployments:
   - `api/app/db.py`
   - if seeded bootstrap admin hash is detected in production, rotate to configured secure password/hash during schema initialization.
3. Added distributed rate limiting backed by `rate_limit_state`:
   - `db/init/001_schema.sql` (`rate_limit_state` table + indexes)
   - `api/app/login_guard.py` now supports DB-backed login lockout state.
   - added `RequestRateLimiter` and wired MCP transport throttling into:
     - `api/app/main.py`
     - `api/app/mcp/api.py`
4. Applied OAuth hardening:
   - `PKCE S256` only (`plain` removed from supported methods).
   - dynamic client registration (`POST /oauth/register`) now requires an authenticated admin session when protected registration is enabled.
5. Applied ingestion and audit hardening:
   - ingestion file MIME allowlist + metadata JSON size guard.
   - audit logging now sanitizes payloads, truncates oversized events, and supports stdout emission for centralized log collection.
6. Added security-focused regression coverage:
   - API/unit/integration:
     - `api/tests/test_config_settings.py`
     - `api/tests/test_db.py`
     - `api/tests/test_login_guard.py`
     - `api/tests/test_mcp_api_integration.py`
     - `api/tests/test_oauth_api_unit.py`
     - `api/tests/test_oauth_service.py`
     - `api/tests/test_mcp_oauth_integration.py`
     - `api/tests/test_ingestion_service.py`
     - `api/tests/test_ingestion_api_integration.py`
     - `api/tests/test_audit.py`
   - acceptance:
     - `acceptance-tests/features/authentication.feature`
     - `acceptance-tests/src/steps/auth.steps.ts`
7. Updated docs and env references:
   - `.env.example`
   - `docs/env-reference.md`
   - `docs/api-reference.md`
   - `docs/mcp-guide.md`
   - `AGENT.md` security contracts.
8. Verification:
   - `cd api && uv run ruff check ...` (all touched backend/test files)
   - `cd api && uv run pytest -q tests/test_config_settings.py tests/test_oauth_service.py tests/test_oauth_api_unit.py tests/test_mcp_oauth_integration.py tests/test_login_guard.py tests/test_mcp_api_integration.py tests/test_ingestion_service.py tests/test_ingestion_api_integration.py tests/test_audit.py tests/test_db.py`
   - `cd acceptance-tests && npm run bdd:gen`
   - `cd acceptance-tests && npm run typecheck`

### 2026-02-22 (Phase 16 CLI smoke utility: `engram-cli mcp-call`)

1. Added a new CLI subcommand in `api/app/cli.py`:
   - `engram-cli mcp-call`
   - supports:
     - `--method` (required)
     - `--params-json` or `--params-file`
     - `--request-id`
     - `--base-url`
     - bearer auth (`--bearer-token`) or form login (`--username` + `--password`)
2. Integrated CLI smoke call with the typed MCP client:
   - uses `McpSseClient` transport against `/api/v1/mcp/stream`
   - prints request + parsed JSON-RPC frames as JSON output for debugging
   - returns non-zero when an RPC error frame is returned
3. Added CLI regression tests in `api/tests/test_cli.py` for:
   - bearer-token MCP call path
   - username/password session-login MCP call path
   - explicit auth validation failure path
4. Updated docs:
   - `docs/user-workflows.md` (MCP smoke call examples)
   - `docs/testing-guide.md` (`test_cli.py` coverage row)
5. Validation:
   - `cd api && uv run pytest -q tests/test_cli.py`
   - `cd api && uv run ruff check app/cli.py tests/test_cli.py`

### 2026-02-22 (Phase 18 timeline consolidation semantics follow-up)

1. Added explicit consolidation timeline semantics in lifecycle policy:
   - `api/app/chat/lifecycle_policy.py` now parses consolidation tag metadata:
     - `consolidation_group_key:<value>`
     - `consolidation_merged_count:<int>`
   - added `TimelineEventSemantics` and expanded event-type classification:
     - `consolidation`
     - `consolidation_group`
     - `consolidation_merge`
2. Extended timeline response contract:
   - `api/app/models.py::ChatTimelineEvent` now includes optional
     - `consolidation_group_key`
     - `consolidation_merged_count`
   - `api/app/chat/session_operations.py` now emits those semantics per event.
3. Implemented timeline grouping semantics in UI rendering:
   - `web/src/components/ChatPanel.tsx` now groups consolidation events sharing a `consolidation_group_key` into a single rendered timeline row with grouped/merged counts.
   - added explicit user-facing labels for lifecycle event types.
4. Added regression coverage:
   - `api/tests/test_chat_lifecycle_policy.py`
   - `api/tests/test_chat_session_operations.py`
   - `web/src/components/ChatPanel.test.tsx`
5. Validation:
   - `cd api && uv run pytest -q tests/test_chat_lifecycle_policy.py tests/test_chat_session_operations.py`
   - `cd api && uv run ruff check app/chat/lifecycle_policy.py app/chat/session_operations.py tests/test_chat_lifecycle_policy.py tests/test_chat_session_operations.py`
   - `cd web && npm run test -- src/components/ChatPanel.test.tsx`
   - `cd web && npm run lint`

### 2026-02-22 (Phase 31 closeout docs + acceptance validation evidence)

1. Finalized Phase 31 contributor contracts in `AGENT.md`:
   - explicit default-project write resolution invariants.
   - explicit soft-delete/restore invariants for sessions/engrams/collections.
   - explicit collection project-boundary invariants (including auto-detach on cross-project engram moves).
   - explicit MCP organization tool contract set and dotted/underscored naming compatibility.
2. Updated skill docs with the same Phase 31 invariants:
   - `skills/mcp-http-stream-tools/SKILL.md`
   - `skills/engram-lifecycle/SKILL.md`
   - `skills/testing-and-evals/SKILL.md`
3. Fixed deterministic acceptance coverage for transfer-page suggestion checks:
   - `acceptance-tests/src/steps/project-export-import.steps.ts`
   - the dataset prep step now sets workspace project to the prepared export project before suggestion assertions, matching project-scoped collection suggestion behavior.
4. Validation evidence:
   - `make acceptance-test-mock` -> `18 passed` (includes `@phase31 @memory-admin` scenarios).

### 2026-02-22 (Phase 33 web export/import page + test coverage)

1. Added a dedicated Phase 33 project transfer page in `web/src/components/ProjectTransferPage.tsx`:
   - new export form (format, optional collection subset, optional embeddings flag).
   - new import form (bundle upload + deterministic conflict policy selector).
   - import result summary panel with per-counter visibility.
2. Added frontend export/import API client in `web/src/api/export.ts`:
   - `exportProjectBundle(...)` handles query construction, authenticated download, and filename parsing.
   - `importProjectBundle(...)` handles multipart upload with conflict-policy query.
3. Wired route and navigation integration:
   - `web/src/App.tsx` new route: `/projects/transfer`.
   - `web/src/components/WorkspaceTopNav.tsx` new top-nav action: `Export / Import`.
4. Added frontend regression tests:
   - `web/src/components/ProjectTransferPage.test.tsx`
   - `web/src/api/export.test.ts`
   - updated `web/src/components/WorkspaceTopNav.test.tsx`
5. Added acceptance scenarios for export/import options using real API endpoints:
   - creates real projects/engrams/collections during setup.
   - covers separate scenarios for `include_embeddings`, `collection_ids`, `json/zip` export formats, and import conflict policies (`skip`, `rename`, `overwrite`).
   - files:
     - `acceptance-tests/features/project-export-import.feature`
     - `acceptance-tests/src/steps/project-export-import.steps.ts`
6. Verification:
   - `cd web && npm run lint`
   - `cd web && npm run test`
   - `cd web && npm run build`
   - `cd acceptance-tests && npm run bdd:gen`
   - `cd acceptance-tests && npm run typecheck`
7. Tightened contribution contract in `AGENT.md`:
   - CodeScene pre-commit safeguard is now required before **every** commit (via `skills/codescene/SKILL.md` workflow), not only non-trivial changes.
8. CodeScene pre-commit safeguard re-run after acceptance-step refactor:
   - `pre_commit_code_health_safeguard` -> `quality_gates=passed`.
   - remaining finding: minor duplication across three export step wrappers in `acceptance-tests/src/steps/project-export-import.steps.ts`; retained for readability of explicit scenario-step mapping.

### 2026-02-22 (Phase 33 export service code-health pass)

1. Refactored `api/app/export/service.py` to remove duplicated lookup patterns in import flows and consolidate lookup logic through a shared helper.
2. Kept export/import behavior unchanged while reducing duplication flagged by CodeScene.
3. Verification:
   - `cd api && uv run ruff check app/export/service.py`
   - `cd api && uv run pytest -q tests/test_export_api.py tests/test_export_api_integration.py`
   - CodeScene Code Health review for `api/app/export/service.py`: `10.0`

### 2026-02-22 (Dev workflow contract test fix)

1. Fixed a single backend test failure in `tests/test_dev_workflow_contract.py::test_readme_quick_start_uses_new_local_run_defaults` by aligning `README.md` quick-start wording with the expected local workflow contract.
2. Added explicit quick-start phrases for:
   - preferred local run mode (`make dev`)
   - optional split-terminal mode (`make api`, `make web`)
   - container stack usage as occasional debugging mode (`make stack-up`).
3. Verification:
   - `cd api && uv run pytest -q tests/test_dev_workflow_contract.py`
   - `cd api && uv run pytest -q`

### 2026-02-15 (Engram panel UX pass)

1. Updated engram cards to show only titles by default and reveal full markdown abstract on hover/focus.
2. Added pinned-state visual highlighting so selected engrams are clearly distinguishable.
3. Switched pinned/unpinned layout to a fixed split with a stable dotted mid-divider.
4. Added frontend tests for split layout, pinned selected-state semantics, and markdown-link rendering.
5. Verification:
   - `make web-check` -> all lint, unit tests, and production build checks passed.

### 2026-02-15 (Engram tooltip refinement pass)

1. Replaced inline abstract expansion with a floating tooltip that keeps card height stable.
2. Kept tooltip content markdown-rendered and scrollable for long abstracts.
3. Reduced engram action button sizing to keep the panel compact and readable.
4. Switched tooltip to an opaque card surface and tightened markdown alignment/spacing for cleaner readability.
5. Added markdown normalization before tooltip rendering so mixed inline separators/headings format correctly.
6. Increased tooltip viewport size and line spacing for clearer long-form abstract previews.
7. Verified behavior in Playwright against local UI (`http://localhost:5173`) and retained panel split/divider behavior.
8. Updated tooltip sizing/positioning to be viewport-aware so it no longer overflows or breaks compact screens.
9. Verification:
   - `make web-check` -> all lint, unit tests, and production build checks passed.

### 2026-02-15 (User flow screenshot documentation pass)

1. Added a dedicated UI workflow document:
   - `docs/user-flow-engram-workflow.md`.
2. Re-captured an expanded ordered screenshot set for the full local flow under:
   - `docs/screenshots/user-flow/01-login.png`
   - ...
   - `docs/screenshots/user-flow/27-engram-4-saved-final-catalog.png`
3. Documented a complete continuity chain with the enforced pattern:
   - save engram
   - continue in new chat
   - pin all available engrams
   - continue conversation
4. The final documented flow now covers 4 engrams across 4 linked sessions using the same default model.
4. Updated README docs navigation and file-by-file guide to include the new workflow doc and screenshot assets.
5. Verification:
   - confirmed all workflow screenshot files are present and embedded in order in the user-flow document.

### 2026-02-15 (Unified roadmap phase 16: MCP interoperability + typed clients)

1. Added MCP interoperability methods in `api/app/mcp/service.py` for external MCP clients:
   - `initialize`
   - `tools/list`
   - `tools/call`
2. Kept existing direct tool methods (`chat.*`, `engram.*`, `user.*`) for backward compatibility.
3. Added streaming compatibility for `tools/call` when invoking `chat.send_message`:
   - emits `mcp.event` progress frames with stable request correlation.
   - returns tool-call style final result payload in JSON-RPC success frame.
4. Added typed Python client helper:
   - `api/app/mcp/client.py` (`McpSseClient`, typed frame models, SSE parser, login helper).
5. Added typed TypeScript client helper:
   - `web/src/api/mcpClient.ts` (`streamMcpCall`, frame parsers, final-frame helpers).
6. Added contract tests:
   - `api/tests/test_mcp_api_integration.py`: compatibility envelopes and `tools/call` stream flow.
   - `api/tests/test_mcp_client.py`: Python helper auth/transport/protocol coverage.
   - `web/src/api/mcpClient.test.ts`: TypeScript helper protocol parsing and SSE handling.
7. Updated docs and skills:
   - README MCP usage expanded with compatibility invocation paths and tool-group examples.
   - `skills/mcp-http-stream-tools/SKILL.md` updated with compatibility and client-helper expectations.
   - `AGENT.md` updated with MCP contract synchronization rule for typed clients.
8. Validation:
   - `cd api && uv run ruff check app/mcp tests/test_mcp_api_integration.py tests/test_mcp_client.py`
   - `cd api && uv run pytest -q tests/test_mcp_api_integration.py tests/test_mcp_client.py`
   - `cd web && npm run lint`
   - `cd web && npm run test -- src/api/mcpClient.test.ts`
9. Future consideration:
   - evaluate `FastMCP` as an optional adapter layer for broader third-party MCP ecosystem integration.
   - keep current FastAPI MCP implementation as the source of truth unless an explicit migration phase is approved.

### 2026-02-15 (Completed in this pass)

1. Read `deep-research-report.md` and extracted MVP scope into this README.
2. Created local-first architecture and data flow.
3. Added `docker-compose.yml` with local `pgvector/pgvector:pg16`.
4. Added base SQL schema: `engrams`, `sources`, `artifacts`.
5. Added FastAPI project with endpoints for create/list/query/rehydrate.
6. Added deterministic local embedding to keep everything provider-free.
7. Performed validation:
   - `python3 -m compileall api/app` passed.
   - `docker compose config` passed.
   - `docker compose up -d db` required Docker daemon startup.

### 2026-02-15 (Testing pass)

1. Added full test suite under `api/tests`:
   - unit tests for embedding and repository helper logic
   - API unit tests using repository function mocks
   - integration tests with local Postgres/pgvector
2. Added test markers and commands:
   - `api/pyproject.toml` (`tool.pytest.ini_options`)
   - `make test`
   - `make test-unit`
   - `make test-integration`
3. Ran the full suite locally:
   - `make test` -> `13 passed`
   - `make test-unit` -> `11 passed, 2 deselected`
   - `make test-integration` -> `2 passed, 11 deselected`

### 2026-02-15 (uv + lint hardening pass)

1. Migrated to `uv`:
   - added `api/pyproject.toml`
   - generated `api/uv.lock`
   - removed legacy `api/requirements.txt` and standalone `api/pytest.ini`
2. Added quality gates:
   - `make lint` (`ruff check`)
   - `make format` / `make format-check` (`ruff format`)
   - `make check` (lint + format-check + tests)
3. Applied lint-driven code cleanups:
   - modern typing imports
   - `datetime.UTC` usage
   - single combined context managers for DB operations
4. Re-ran verification:
   - `make lint` -> all checks passed
   - `make format-check` -> all files formatted
   - `make test` -> `13 passed`

### 2026-02-15 (UI login phase)

1. Added local browser UI with session-based login:
   - `/login` sign-in page
   - `/ui` authenticated dashboard for manual API testing
2. Added UI dependencies and config:
   - `jinja2`, `python-multipart`, `itsdangerous`
   - new settings: `APP_SESSION_SECRET`, `UI_DEMO_USERNAME`, `UI_DEMO_PASSWORD`
3. Added auth workflow tests:
   - unauthenticated redirect checks
   - invalid login rejection
   - login/logout session behavior
4. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `17 passed`

### 2026-02-15 (LangGraph durability phase)

1. Added LangGraph-backed agent workflow service:
   - state graph nodes: collect -> synthesize -> snapshot -> persist
   - SQLite checkpointing for thread persistence
   - resume support by `thread_id`
2. Added agent-run API endpoints:
   - `POST /api/v1/agent-runs`
   - `GET /api/v1/agent-runs/{thread_id}`
   - `POST /api/v1/agent-runs/{thread_id}/resume`
3. Added automatic engram persistence at workflow completion (`auto_persist_engram` toggle).
4. Added optional periodic snapshot engrams for long runs:
   - `snapshot_enabled`
   - `snapshot_every_n_notes`
   - tracked `snapshot_engram_ids` and `snapshot_count`
5. Added integration tests for run/create/resume/state retrieval and snapshot behavior.
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `23 passed`

### 2026-02-15 (Auth hardening + provenance inspection phase)

1. Added UI auth hardening:
   - CSRF token validation for `/login` and `/logout`
   - optional hashed password support via `UI_DEMO_PASSWORD_HASH`
2. Added provenance inspection support:
   - endpoint `GET /api/v1/engrams/{engram_id}/sources`
   - dashboard `Inspect Sources` action in `/ui`
3. Added tests:
   - CSRF and logout protection tests
   - sources endpoint integration tests
4. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `27 passed`

### 2026-02-15 (Multi-user RBAC phase)

1. Added multi-user store with seeded local admin account (`users` table).
2. Added role model (`admin`, `analyst`, `viewer`) and session role propagation.
3. Added role-protected admin APIs:
   - `GET /api/v1/users`
   - `POST /api/v1/users`
   - `PATCH /api/v1/users/{user_id}`
   - `GET /api/v1/me`
4. Added admin UI route:
   - `GET /ui/admin` (admin role required)
5. Added tests for admin management and non-admin access denial.
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `29 passed`

### 2026-02-15 (Evaluation harness phase)

1. Added a local evaluation harness under `api/evals`:
   - fact recall
   - cross-engram reasoning proxy
   - temporal correctness
   - abstention on empty results
2. Added `make eval` and JSON output write to `api/evals/last_eval.json`.
3. Added integration test coverage for harness execution:
   - `api/tests/test_eval_harness.py`
4. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `30 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Local CLI workflow phase)

1. Added terminal CLI entrypoint (`api/app/cli.py`) for operator workflows:
   - `upload` from JSON file (single object or list)
   - `search` with semantic query + metadata filters
   - `rehydrate` by engram id
2. Added Makefile CLI passthrough:
   - `make cli ARGS="..."`
3. Added CLI tests:
   - `api/tests/test_cli.py`
4. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `34 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Retrieval quality phase)

1. Added retrieval reranking in `query_engrams`:
   - combines dense vector distance with lexical token overlap
   - fetches a wider candidate window, then reranks locally
2. Added citation packing improvements in `get_rehydration_bundle`:
   - deduplicates citations by URL
   - preserves latest-first order
   - includes snippet previews in context markdown
3. Added/updated tests:
   - helper tests for lexical overlap, combined score, and citation dedupe
   - integration test verifying unique citation packing in rehydration output
4. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `38 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Consolidation maintenance phase)

1. Added local consolidation service (`api/app/consolidation.py`) to create periodic summary engrams.
2. Added guardrails:
   - skip when a recent consolidation engram already exists
   - require a minimum number of non-consolidated source engrams
   - support dry-run mode
3. Extended CLI:
   - `engram-cli consolidate`
   - `make consolidate ARGS="--project-id <id> [--dry-run]"`
4. Added tests:
   - `api/tests/test_consolidation.py`
   - CLI coverage for `consolidate` command
5. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `42 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Local security baseline phase)

1. Added local audit logging (`api/app/audit.py`):
   - append-only JSONL events with timestamp, route, IP, actor, and outcome
2. Added login protection guard (`api/app/login_guard.py`):
   - per-user+IP attempt tracking
   - rate-limit window + lockout duration controls
3. Hardened auth and admin routes:
   - login CSRF rejection events
   - login failed/success/rate-limited events
   - logout CSRF rejection/success events
   - user create/update audit events
4. Added environment toggles in `.env.example`:
   - `AUDIT_LOG_PATH`
   - `LOGIN_RATE_LIMIT_MAX_ATTEMPTS`
   - `LOGIN_RATE_LIMIT_WINDOW_SECONDS`
   - `LOGIN_LOCKOUT_SECONDS`
5. Added tests:
   - rate-limit behavior after repeated failed logins
   - audit-log write on failed login
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `44 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Unified roadmap phase 10: schema and repository layer)

1. Added schema extensions for continuity and access control:
   - `engrams.owner_user_id`
   - `engrams.visibility_scope` (`private`/`project`)
   - `engrams.source_session_id`
   - new tables: `chat_sessions`, `chat_messages`, `session_pinned_engrams`
2. Added compatibility bootstrap:
   - `ensure_schema_initialized()` runs schema DDL at app startup for existing local databases.
3. Added chat repository module:
   - `api/app/chat_repository.py` with create/list/get/update session operations
   - message write/list operations
   - pin/unpin/list pinned engrams with visibility enforcement
4. Extended data contracts in `api/app/models.py`:
   - chat/session/message/pin request-response models
   - visibility and provider enums
   - MCP JSON-RPC request/response types
5. Added integration tests:
   - `api/tests/test_chat_repository.py`
   - `api/tests/test_engram_visibility.py`
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `49 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Unified roadmap phase 11: provider adapter layer)

1. Added provider domain package under `api/app/providers`:
   - shared adapter contract (`base.py`)
   - provider errors (`errors.py`)
   - concrete adapters: OpenAI, Anthropic, Bedrock
   - central registry resolver (`registry.py`)
2. Added provider configuration keys:
   - `DEFAULT_CHAT_PROVIDER`, `DEFAULT_CHAT_MODEL`
   - OpenAI/Anthropic API settings
   - AWS region/credential settings for Bedrock
3. Added runtime dependencies for provider integration:
   - `httpx` (runtime)
   - `boto3`
   - updated `api/uv.lock`
4. Added unit tests:
   - `api/tests/test_provider_registry.py`
   - `api/tests/test_provider_adapters.py`
5. Updated maintainability guidance:
   - `AGENT.md` now includes explicit domain module layout rules
   - added `skills/domain-module-layout/SKILL.md`
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `58 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Unified roadmap phase 12: chat API and continuity flow)

1. Added chat domain package under `api/app/chat`:
   - `api.py`: `/api/v1/chat/*` route layer
   - `service.py`: session/message/pin/save/continue orchestration
   - `context.py`: pinned + retrieval context assembler with source reference packing
   - `errors.py`: chat service error mapping contract
2. Implemented chat API surface:
   - session create/list/get/update
   - message send and stream (`text/event-stream`)
   - pin/unpin engram
   - save session as engram
   - continue session with pinned engram carry-forward
3. Added response metadata for continuity:
   - `used_engram_ids` in assistant replies
   - `source_references` from packed rehydration citations
4. Added compatibility fix for legacy local engrams:
   - ownerless engrams (`owner_user_id IS NULL`) remain readable for authenticated users.
5. Added tests:
   - `api/tests/test_chat_context.py`
   - `api/tests/test_chat_service.py`
   - `api/tests/test_chat_api_integration.py`
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `67 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Unified roadmap phase 13: MCP HTTP stream server)

1. Added MCP domain package under `api/app/mcp`:
   - `api.py`: `/api/v1/mcp/stream` transport endpoint
   - `service.py`: JSON-RPC tool dispatcher and event framing
   - `errors.py`: structured RPC error model
2. Implemented JSON-RPC over SSE behavior:
   - SSE events carry JSON-RPC frames (`result`, `error`, and `mcp.event` notifications)
   - deterministic request `id` correlation in all frames
3. Implemented initial MCP tool handlers:
   - `chat.create_session`, `chat.list_sessions`, `chat.get_session`, `chat.send_message`, `chat.save_as_engram`, `chat.continue_session`
   - `engram.create`, `engram.query`, `engram.rehydrate`, `engram.pin_to_session`
   - `user.get_profile`, `user.list_projects`
4. Enforced auth/visibility parity with API contracts:
   - endpoint requires authenticated session role
   - tool calls reuse chat/engram service/repository authorization paths
5. Added integration tests:
   - `api/tests/test_mcp_api_integration.py` for success/error/auth paths and streaming behavior
6. Verification:
   - `make lint` -> all checks passed
   - `make test` -> `72 passed`
   - `make eval` -> `4/4` cases passed (score `1.0`)

### 2026-02-15 (Unified roadmap phase 14: React chat UI)

1. Initialized `web/` with Vite + React + TypeScript.
2. Implemented full local chat workbench:
   - login workflow using existing server session auth
   - session list/create (provider/model/visibility selectors)
   - streaming transcript UI with retry and error handling
   - pinned engram panel with search, pin/unpin, copy engram ID
   - save-as-engram modal and continue-in-new-chat action
3. Added frontend domain modules for long-run maintainability:
   - `web/src/api/*` for transport contracts
   - `web/src/components/*` for workflow UI modules
   - `web/src/utils/sse.ts` for stream parsing
4. Added frontend tests and quality gates:
   - Vitest + Testing Library setup
   - tests for CSRF token parsing, SSE parsing, and login submit behavior
   - `make web-check` target (`lint`, `test`, `build`)
5. Extended backend chat API for UI parity:
   - `GET /api/v1/chat/sessions/{session_id}/engrams` for pinned engram list state.
6. Verification:
   - `make check` -> all backend checks passed
   - `make web-check` -> all frontend checks passed
   - backend tests: `72 passed`
   - frontend tests: `7 passed`

### 2026-02-15 (UI style-system + backend config debug pass)

1. Migrated frontend styling to shared `styled-components` + Tailwind architecture:
   - added token source: `web/src/styles/theme.ts`
   - added global token/cssvar bridge: `web/src/styles/globalStyles.ts`
   - added reusable shells/cards/typography primitives: `web/src/styles/primitives.ts`
   - replaced legacy class-based CSS usage in `App.tsx` and all primary UI components
2. Added Tailwind pipeline for reusable utility classes:
   - `web/postcss.config.cjs`
   - `web/tailwind.config.ts`
   - simplified `web/src/index.css` to Tailwind layers
3. Added backend dev-mode config logging with safe redaction:
   - `APP_ENV` + `LOG_CONFIG_IN_DEV` settings
   - redacted config snapshot printer on app startup in dev/local environments
4. Added tests for new behavior:
   - `api/tests/test_config_settings.py` for redaction and env gating
   - updated React component tests to render with shared theme provider
5. Verification:
   - `make check` -> all backend checks passed
   - `make web-check` -> all frontend checks passed
   - backend tests: `74 passed`
   - frontend tests: `7 passed`
   - one-time debug sanity check:
     - `cd api && APP_ENV=development LOG_CONFIG_IN_DEV=true uv run python -c "...build_debug_settings_snapshot(...)"` prints a redacted config snapshot

### 2026-02-15 (UI spacing and layout stabilization pass)

1. Restored stable pane spacing and paddings with styled primitives:
   - `TopNavShell`, `GlassPane`, and grid gap defaults now enforce consistent layout without relying on utility-only classes.
2. Added reusable layout primitives for consistent section structure:
   - `PaneHeader`, `SectionDivider`, `FormGrid`, `SplitGrid`, `ScrollColumn`
3. Updated session/chat/pinned panels to use these primitives for predictable spacing on desktop and smaller breakpoints.
4. Fixed workspace growth bug during repeated session creation:
   - root cause: grid row used auto height, so growing session list expanded all panes.
   - fix: constrained workspace row with `grid-template-rows: minmax(0, 1fr)` and `flex: 1` container sizing, with pane-internal scroll.
5. Fixed frontend sign-in redirect handling in dev:
   - root cause: `fetch(..., redirect: 'manual')` can return `status=0` + `opaqueredirect`, which was incorrectly treated as login failure even when server auth succeeded.
   - fix: treat manual redirect responses (`303`/`302`/`307`/`308`, `opaqueredirect`, `status=0`) as success for login/logout flow.
6. Refined base controls:
   - button text centering and form-control line-height/min-height adjustments in global styles.
7. Verification:
   - `make web-check` -> all frontend checks passed
   - frontend tests: `10 passed`

### 2026-02-15 (Bedrock error diagnostics and request mapping pass)

1. Fixed Bedrock provider error handling to surface real AWS error code/message instead of generic credential failure text.
2. Added provider error classification:
   - `ValidationException` -> provider request error (`400`)
   - auth-signature/token credential errors -> provider auth error (`503`)
   - throttling errors -> provider rate-limit error (`429`)
   - other AWS client errors -> provider API error (`502`)
3. Added `ProviderRequestError` and mapped it in chat service to HTTP `400`.
4. Added tests:
   - Bedrock validation-message propagation and credential error mapping
   - chat service mapping for provider request errors
5. Validation:
   - `make check` passed
   - backend tests: `77 passed`

### 2026-02-15 (Unified roadmap phase 15: dockerized acceptance baseline)

1. Dockerized runtime surfaces:
   - added `api/Dockerfile` for uv-locked API container runtime
   - added `web/Dockerfile` for Vite runtime with API proxy behavior
   - expanded `docker-compose.yml` to orchestrate `db`, `api`, `web`, and `acceptance-tests` profile
   - added `.dockerignore` to keep image build contexts lean
2. Added acceptance framework in `acceptance-tests/`:
   - Playwright-BDD feature specs + step definitions
   - `bddgen` generated test pipeline + shared fixture model + failure screenshot capture
   - feature coverage for login handoff, layout drift guardrail, and continuation flow
3. Added workflow commands:
   - `make stack-up`, `make stack-down`, `make stack-logs`
   - `make acceptance-sync`, `make acceptance-bddgen`, `make acceptance-typecheck`, `make acceptance-test`, `make acceptance-test-docker`
4. Added docker/acceptance config hardening:
   - env-driven Vite proxy target (`VITE_API_PROXY_TARGET`)
   - Vite allowed host support (`VITE_ALLOWED_HOSTS`) to enable Playwright access from compose network hostnames
   - docker env matrix expanded in `.env.example`
5. Validation:
   - `make check` passed
   - `make web-check` passed
   - `make acceptance-typecheck` passed
   - `make acceptance-test-docker` passed (`3` scenarios, `13` steps)

### 2026-02-15 (Chat snapshot continuity fix: transcript-aware rehydration)

1. Root cause fixed:
   - chat snapshot engrams were saved with detailed transcript markdown, but rehydration/context assembly used only `abstract` as compact summary.
   - default snapshot abstracts (for example `Snapshot from active chat session.`) led to low-signal context in pinned engram prompts.
2. Backend improvements:
   - rehydration now derives compact summary from transcript content when abstract is generic.
   - rehydration context now includes a `Detailed Notes Excerpt` section.
   - `RehydrationBundle` now carries `detailed_summary_markdown`.
3. Save-as-engram improvements:
   - when saving with a generic snapshot abstract, backend auto-derives a stronger abstract from latest assistant/user message.
4. Frontend improvements:
   - save modal now accepts a `defaultAbstract` and pre-fills it from recent chat content.
5. Added tests:
   - repository helper tests for transcript fallback and assistant-section extraction.
   - chat service test for abstract auto-derivation.
   - integration test for generic-abstract rehydration fallback.
   - frontend test for save modal abstract prefill behavior.
6. Validation:
   - `make check` passed (`81` backend tests + eval `4/4`)
   - `make web-check` passed (`11` frontend tests)

### 2026-02-15 (Unified roadmap phase 15 extension: Bedrock live acceptance coverage)

1. Added a tagged live-provider acceptance scenario:
   - `acceptance-tests/features/bedrock-live.feature` with `@bedrock-live` tag.
   - asserts Bedrock session creation from UI default model and non-empty live assistant response.
2. Added Bedrock step bindings:
   - `acceptance-tests/src/steps/bedrock.steps.ts`.
   - non-deterministic assertion strategy uses response length threshold and explicit provider-error-text guard.
3. Added acceptance env controls:
   - `ACCEPTANCE_BDD_TAGS`, `BEDROCK_LIVE_EXPECTED_MODEL`, `BEDROCK_LIVE_PROMPT`, `BEDROCK_LIVE_MIN_RESPONSE_CHARS`.
   - wired through `acceptance-tests/src/support/env.ts`, `docker-compose.yml`, `.env.example`, and `acceptance-tests/.env.example`.
4. Added workflow commands:
   - `make acceptance-test-bedrock-live`
   - `make acceptance-test-bedrock-live-docker`
5. Validation:
   - `make acceptance-typecheck` passed
   - `make acceptance-test` passed
   - `make acceptance-test-bedrock-live` passed
   - `make acceptance-test-bedrock-live-docker` passed

### 2026-02-15 (Chat UI markdown rendering support)

1. Added markdown rendering in chat transcript bubbles:
   - integrated `react-markdown` with `remark-gfm` and `remark-breaks`.
   - links in markdown now open in a new tab with `rel="noreferrer"`.
2. Added markdown-aware transcript styling:
   - list spacing, blockquote, inline code, and code block styles in shared primitives.
3. Added frontend regression coverage:
   - `ChatPanel` test verifies markdown headings/lists/links are rendered correctly.
4. Validation:
   - `make web-check` passed (`12` frontend tests)

### 2026-02-15 (Live triage continuity acceptance scenario)

1. Added a new non-deterministic triage workflow feature:
   - `acceptance-tests/features/triage-live.feature` tagged with `@triage-live @bedrock-live`.
   - covers live triage memo generation, save-as-engram, continue-in-new-chat, pinning, and continuity handoff brief generation.
2. Added triage step bindings:
   - `acceptance-tests/src/steps/triage.steps.ts`.
   - asserts only structural continuity signals (keywords + length thresholds), not exact deterministic wording.
3. Added reusable live-response helper:
   - `acceptance-tests/src/support/chat.ts` for robust assistant text extraction compatible with markdown-rendered messages.
4. Expanded execution commands:
   - `make acceptance-test-triage-live`
   - `make acceptance-test-triage-live-docker`
   - `npm run test:triage-live`
5. Validation:
   - `make acceptance-typecheck` passed
   - `npm run test:triage-live -- --list` confirmed triage scenario generation and selection

### 2026-02-15 (Frontend save-as-engram cutoff fix)

1. Fixed frontend truncation of default save abstract:
   - removed the `320`-character truncation from chat-to-engram default abstract generation.
   - extracted logic into `web/src/utils/chat.ts` for maintainable reuse.
2. Added regression tests:
   - `web/src/utils/chat.test.ts` verifies full latest assistant message is preserved and fallback behavior to user message.
3. Validation:
   - `make web-check` passed

### 2026-02-15 (Streaming parser and visual refresh pass)

1. Restored robust SSE parsing for chat streaming:
   - updated `web/src/utils/sse.ts` to handle both `\n\n` and `\r\n\r\n` framing via normalization.
   - added end-of-stream buffer flush behavior for partial final frames.
2. Added regression coverage:
   - `web/src/utils/sse.test.ts` now includes CRLF + chunk-boundary frame parsing.
3. Refreshed UI away from green:
   - updated theme tokens in `web/src/styles/theme.ts`.
   - removed green background accents in `web/src/styles/globalStyles.ts`.
   - switched assistant bubble/notice/surface accents to blue-amber family in `web/src/styles/primitives.ts`.
4. Improved markdown readability:
   - richer heading, table, blockquote, and horizontal-rule styles in transcript message renderer.
5. Validation:
   - `make web-check` passed

### 2026-02-15 (Dark theme mode and toggle support)

1. Added dual theme definitions:
   - `web/src/styles/theme.ts` now exports `lightTheme`, `darkTheme`, and `appThemes`.
   - both themes include complete color tokens for panels, bubbles, markdown surfaces, and modal layers.
2. Added persistent theme-mode state:
   - `web/src/styles/themeMode.tsx` introduces `ThemeModeProvider`.
   - `web/src/styles/useThemeMode.ts` provides theme-mode hook access.
   - `web/src/styles/themeModeUtils.ts` centralizes mode normalization/initial-resolution logic.
   - mode is stored in `localStorage` and restored on load.
3. Wired runtime theme switching:
   - `web/src/main.tsx` + `web/src/ThemedApp.tsx` now select `ThemeProvider` theme from active mode.
   - `web/src/App.tsx` top-nav toggle switches between Light/Dark themes.
4. Updated style layers for mode-aware rendering:
   - `web/src/styles/globalStyles.ts` adds CSS variables for surfaces/background glows/markdown UI.
   - `web/src/styles/primitives.ts` consumes those variables for cards, panes, notices, bubbles, tables, blockquotes, and modals.
5. Added tests:
   - `web/src/styles/themeMode.test.ts` validates mode normalization and initial mode resolution logic.
6. Validation:
   - `make web-check` passed
   - `make acceptance-test` passed

### 2026-02-15 (Dark scrollbar contrast and sidebar scroll-layout pass)

1. Improved themed scrollbar styling:
   - added light/dark scrollbar tokens in `web/src/styles/theme.ts`.
   - applied global scrollbar styling in `web/src/styles/globalStyles.ts` for both WebKit and Firefox (`scrollbar-color`).
2. Improved session-sidebar ergonomics:
   - split sidebar into two independent scroll zones in `web/src/components/SessionSidebar.tsx`:
     - create-session panel (`session-create-panel`) remains scrollable.
     - session list panel (`session-list-panel`) gets larger relative height and independent scrolling.
3. Validation:
   - `make web-check` passed

### 2026-02-15 (Session sidebar sticky controls and active-state UX pass)

1. Made creator controls permanent and sticky:
   - `web/src/components/SessionSidebar.tsx` now keeps the create button in a sticky footer area.
   - create panel remains independently scrollable for long forms.
2. Added optional creator collapse toggle:
   - `Hide Creator` / `Show Creator` toggle in sidebar create header.
3. Added explicit session-list label:
   - bottom panel now includes sticky section heading `Previous Sessions`.
4. Improved active session highlighting:
   - stronger active card colors via theme tokens.
   - selected session now sets `aria-current="true"` for accessibility/testing hooks.
5. Added regression tests:
   - `web/src/components/SessionSidebar.test.tsx` validates list label, creator toggle, and selected-session marker.
6. Validation:
   - `make web-check` passed

### 2026-02-15 (Unified roadmap merge and next-phase design pass)

1. Merged planning sources:
   - combined historical baseline and chat/MCP expansion roadmap into one canonical unified `Plan.md`.
2. Added concrete next implementation phases in unified plan:
   - phase 16: MCP developer tooling and typed clients.
   - phase 17: document ingestion and RAG-ready retrieval.
   - phase 18: memory lifecycle policies (autosave/retention/consolidation).
   - phase 19: collaboration and sharing model.
   - phase 20+: security hardening, observability, release automation, evalops.
3. Updated README references and file maps:
   - switched roadmap references from dual-plan status to unified-plan status.
   - refreshed repository/file guides with current web theme-mode modules and acceptance artifacts.

### 2026-02-15 (Architecture playbook documentation pass)

1. Added architecture playbook with mermaid diagrams and multi-model continuity runbooks.
2. Added architecture guide:
   - created `docs/architecture-playbook.md` with dual-layer narrative (newcomer + technical deep dive).
   - added system/call-flow/data-model Mermaid diagrams and cross-model continuity visuals.
3. Added multi-model runbooks:
   - incident triage continuity flow (OpenAI -> Bedrock -> Anthropic).
   - product strategy research flow.
   - support escalation handoff flow.
4. Added explicit call-surface mapping:
   - REST, MCP JSON-RPC/SSE, and UI button-to-endpoint mappings.
   - documented where `used_engram_ids` and source references appear.
5. Added interface impact statement:
   - no new runtime APIs.
   - no schema or type changes.
   - documentation clarifies existing contracts only.
6. Updated README indexing:
   - added top-level docs pointer.
   - added file-map entry for architecture playbook.

### 2026-02-15 (PlantUML architecture/workflow map pass)

1. Added detailed PlantUML diagram:
   - created `docs/architecture-workflows.puml`.
   - diagram includes architecture layers and four core workflows (stream chat, save-as-engram, continue-in-new-chat, MCP tool flow).
2. Added color-coded flow paths:
   - REST/UI flow.
   - MCP JSON-RPC/SSE flow.
   - provider generation/stream flow.
   - persistence/retrieval continuity flow.
3. Updated README docs/file map:
   - added docs pointer for PlantUML map.
   - added file guide entry for `docs/architecture-workflows.puml`.

### 2026-02-15 (PlantUML render portability pass)

1. Added Docker-based PlantUML renderer script:
   - created `docs/render-plantuml.sh`.
   - renders all `docs/*.puml` to `docs/rendered/` as `svg` or `png`.
2. Added Makefile shortcuts:
   - `make diagram-render`
   - `make diagram-render-png`
3. Added troubleshooting guidance:
   - documented fallback for local Graphviz path errors such as `/opt/local/bin/dot` not found.

### 2026-02-15 (PlantUML use-case diagram pass)

1. Added detailed use-case diagram:
   - created `docs/model-switch-engram-usecases.puml`.
   - covers actors, model switching, save/pin/continue lifecycle, query/rehydrate, and MCP tool usage.
2. Added relationship semantics:
   - explicit `<<include>>` and `<<extend>>` relations for session, continuity, and metadata-inspection paths.
3. Updated README docs/file map:
   - added docs pointer for use-case map.
   - added file guide entry for `docs/model-switch-engram-usecases.puml`.
4. Updated render automation:
   - `make diagram-render` and `make diagram-render-png` now target both PlantUML diagram sources explicitly.

### 2026-02-15 (Fresh-reset session FK fix pass)

1. Fixed stale-session user mapping after DB reset:
   - API/UI auth now reconciles session user payload against current `users` table by username.
   - stale cookie `user_id` values are auto-corrected to the active DB user record before chat routes run.
2. Hardened demo user bootstrap for clean starts:
   - moved local demo user bootstrap into `db/init/001_schema.sql` for fresh setup.
   - removed startup-time user seeding from API lifespan path.
   - login now authenticates against DB users only (no env-only fallback identity).
3. Added reset scripts for clean local starts:
   - `make db-reset` (drop volumes + clear local runtime files + start DB)
   - `make stack-reset` (drop volumes + clear local runtime files + start DB/API/Web)
4. Added regression test:
   - integration test validates chat session creation still works when session cookie has stale `user_id` after DB identity change.
5. Validation:
   - `make test` passed (`82` tests)
   - `make lint` passed
   - `make format-check` passed

### 2026-02-15 (Phase 17 - ingestion and blended retrieval pass)

1. Added ingestion domain and schema:
   - new `documents` and `document_chunks` tables with owner/project/visibility indexes and vector index for chunk retrieval.
   - added `api/app/ingestion/*` package (models, chunking, repository, service, API router).
2. Added embedding abstraction for RAG-ready storage:
   - new `api/app/embeddings/*` package with local deterministic provider and optional OpenAI embeddings provider.
   - repository embedding calls now route through abstraction with provider metadata persisted in `embedding_model`.
3. Added query blending behavior:
   - chat context now merges engram snapshots with document chunk retrieval.
   - chat responses/stream metadata now include `used_document_chunk_ids` alongside `used_engram_ids`.
4. Added React ingestion UX:
   - `DocumentIngestionPanel` for file/text ingest with status/error feedback.
   - project-scoped recent document list surfaced in the right rail.
5. Added tests:
   - API: chunking determinism, embedding fallback, ingestion service, ingestion integration lifecycle, chat-context chunk blend assertions.
   - Web: ingestion panel interaction tests.
6. Validation:
   - `cd api && uv run ruff check app tests` passed.
   - `cd api && uv run pytest -q` passed (`99` tests).
   - `cd web && npm run lint` passed.
   - `cd web && npm run test` passed (`36` tests).
   - `cd web && npm run build` passed.

### 2026-02-16 (Phase 17 follow-up - pinned document continuity pass)

1. Added pinned-document chat APIs:
   - `GET /api/v1/chat/sessions/{session_id}/documents`
   - `POST /api/v1/chat/sessions/{session_id}/documents/pin`
   - `DELETE /api/v1/chat/sessions/{session_id}/documents/{document_id}`
2. Upgraded chat context assembly:
   - session-pinned documents are queried first and merged with normal document retrieval.
   - context now includes a dedicated `Pinned Document Context` block when pinned chunks are available.
3. Added continuation carry-forward:
   - pinned documents now carry into newly continued sessions (same behavior as pinned engrams).
4. Added UI support:
   - recent document cards now support `Pin to Chat` and `Unpin`.
   - pinned documents are visually highlighted and tagged in the ingestion panel.
   - removed top-nav docs hide toggle so the document panel is always visible.
5. Added regression tests:
   - API integration for pin/list/unpin documents and continuation carry-forward.
   - repository integration for document pin lifecycle.
   - context and service unit tests for pinned document usage and copy-on-continue behavior.
   - web interaction tests for document pin/unpin controls.
6. Validation:
   - `make check` passed (`100` API tests + eval suite).
   - `make web-check` passed (`38` web tests + build).

### 2026-02-16 (Phase 17 follow-up - multi-document pin context pass)

1. Upgraded pinned-document context assembly:
   - pinned document retrieval now guarantees one representative chunk per pinned document.
   - this prevents a single high-similarity document from crowding out other pinned docs in the same session.
2. Expanded integration coverage:
   - chat API integration now validates pinning two documents to one session, using both, carrying both into continuation, and unpinning both.
3. Expanded context coverage:
   - added unit test to ensure all pinned documents appear in `used_document_chunk_ids` and document source references.
4. Validation:
   - `make check` passed (`103` API tests + eval suite).

### 2026-02-16 (Phase 16 follow-up - MCP workflow expansion pass)

1. Expanded MCP chat workflow coverage:
   - added tool methods for message history and pin lifecycle:
     - `chat.list_messages`
     - `chat.list_pinned_engrams`, `chat.pin_engram`, `chat.unpin_engram`
     - `chat.list_pinned_documents`, `chat.pin_document`, `chat.unpin_document`
     - `chat.list_project_documents`
2. Fixed MCP non-stream `chat.send_message` path:
   - `tools/call` with `stream: false` now resolves through a direct success result instead of method fallback errors.
3. Added integration tests for new MCP flows:
   - tool catalog assertions include all newly exposed methods.
   - end-to-end MCP test validates: create session, list docs, pin 2 docs, list pinned docs, send message, and unpin.
4. Added admin-console runbook:
   - documented manual validation sequence for admin login, ingest, multi-pin, continuity, and MCP parity checks.
5. Validation:
   - `make check` passed (`104` API tests + eval suite).

### 2026-02-16 (Observability pass - debug traces + optional Langfuse)

1. Added structured chat debug trace payloads:
   - includes embedding timing, LLM call timing, token usage, input/output snapshots, and provider request previews.
   - debug trace now appears in chat send responses and stream completion payloads.
2. Added embedding observability hooks:
   - `embed` and `embed_many` now record provider, duration, text size, batch size, and fallback usage under chat context.
3. Added optional Langfuse publisher:
   - configured by `LANGFUSE_ENABLED`, `LANGFUSE_HOST`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`.
   - failures are non-blocking and never interrupt chat flow.
4. Added UI debug panel:
   - displays response-level timing/tokens and full JSON trace for inspection.
5. Added tests:
   - embedding observability unit tests.
   - chat service response test now validates debug trace presence and token data.
6. Validation:
   - `make check` passed (`107` API tests + eval suite).
   - `make web-check` passed (`39` web tests + build).

### 2026-02-16 (Observability hardening - Langfuse v3 API + debug UX)

1. Switched Langfuse integration to latest API only:
   - uses `start_as_current_observation` and `update_current_trace`.
   - legacy `trace()/generation()` branch removed for simpler long-term maintenance.
2. Added explicit telemetry diagnostics:
   - startup logs now clearly indicate disabled, missing dependency, missing keys, or incompatible client shape.
   - publish logs now include success and exception traces for faster debugging in dev.
3. Improved debug trace UI usability:
   - debug trace panel now uses bounded scroll containers so large JSON payloads are inspectable without breaking chat layout.
4. Expanded tests:
   - added telemetry publisher tests for success, failure, missing credentials, and incompatible client behaviors.
5. Validation:
   - `make check` passed (`111` API tests + eval suite).
   - `make web-check` passed (`39` web tests + build).

### 2026-02-18 (Phase 18 - memory lifecycle policy controls pass)

1. Added session lifecycle schema controls:
   - `autosave_strategy`, `autosave_interval_minutes`, `autosave_min_messages`.
   - `retention_days`, `retention_max_snapshots`.
   - idempotent schema alter support and value constraints in `db/init/001_schema.sql`.
2. Added lifecycle policy contracts and pure-policy module:
   - new models for policy read/update and timeline events in `api/app/models.py`.
   - new `api/app/chat/lifecycle_policy.py` for normalization, trigger guards, retention selectors, and event typing.
3. Added chat lifecycle APIs and service wiring:
   - `GET/PATCH /api/v1/chat/sessions/{session_id}/lifecycle-policy`
   - `GET /api/v1/chat/sessions/{session_id}/timeline`
   - autosave snapshot + retention pruning maintenance on assistant completion (sync + stream).
4. Added MCP lifecycle tool coverage:
   - `chat.get_lifecycle_policy`
   - `chat.update_lifecycle_policy`
   - `chat.list_timeline`
5. Added UI lifecycle controls and timeline visibility:
   - session creator now captures autosave strategy and retention settings.
   - chat panel renders lifecycle timeline entries for newcomers/operators.
6. Added tests:
   - `api/tests/test_chat_lifecycle_policy.py`
   - lifecycle policy/repository/service/API/MCP coverage expansions.
   - web updates for session sidebar and chat panel lifecycle rendering checks.
7. Validation:
   - `make check` passed (`123` API tests + eval suite).
   - `make web-check` passed (`39` web tests + build).

### 2026-02-18 (Phase 18 follow-up - autosave configuration trigger tests)

1. Expanded lifecycle integration tests to validate autosave behavior by policy configuration:
   - `off`: no autosave snapshots are created after chat messages.
   - `message_count` (threshold 2): autosave triggers on threshold and not before.
   - `interval` (60 minutes): first autosave is created, immediate second message does not create another snapshot.
2. Validation:
   - `make check` passed (`126` API tests + eval suite).

### 2026-02-18 (Acceptance follow-up - mocked autosave lifecycle scenario)

1. Added deterministic mocked acceptance scenario:
   - `acceptance-tests/features/lifecycle-autosave-mock.feature`
   - validates autosave `message_count` threshold trigger and autosave `off` no-trigger behavior.
2. Added stateful mock step bindings:
   - `acceptance-tests/src/steps/lifecycle-mock.steps.ts`
   - intercepts chat/session endpoints and emits deterministic SSE stream events.
3. Added runner commands:
   - `make acceptance-test-mock`
   - `cd acceptance-tests && npm run test:mock`
4. Validation:
   - `make acceptance-bddgen` passed
   - `make acceptance-typecheck` passed
   - `make acceptance-test-mock` passed

### 2026-02-19 (Phase 29 - optional auto-metadata enrichment for engram persistence)

1. Added deterministic fill-empty-only metadata enrichment domain:
   - `api/app/engram_enrichment/models.py`
   - `api/app/engram_enrichment/service.py`
   - derives `abstract`, `keywords`, and `tags` only when caller values are empty.
2. Centralized enrichment in repository create flow so all create paths share behavior:
   - REST `POST /api/v1/engrams`
   - chat save/autosave persistence
   - MCP `engram.create`
   - CLI/agent/consolidation create paths
3. Added MCP conversation-first tool:
   - `engram.create_from_conversation`
   - returns created engram plus enrichment report metadata.
4. Added traceability metadata:
   - `engram_json.auto_metadata` now stores derivation report and origin/source details.
5. Added/updated tests:
   - `api/tests/test_engram_enrichment.py`
   - `api/tests/test_api_integration.py`
   - `api/tests/test_chat_api_integration.py`
   - `api/tests/test_mcp_api_integration.py`
   - `acceptance-tests/features/engram-auto-metadata-mock.feature`
   - `acceptance-tests/src/steps/engram-auto-metadata-mock.steps.ts`
6. Validation:
   - `cd api && uv run ruff check app tests/test_api_integration.py tests/test_engram_enrichment.py` passed.
   - `cd api && uv run pytest -q tests/test_engram_enrichment.py tests/test_api_integration.py tests/test_chat_api_integration.py tests/test_mcp_api_integration.py tests/test_api_unit.py tests/test_chat_service.py tests/test_cli.py tests/test_consolidation.py` passed (`57 passed`).
   - `cd acceptance-tests && npm run bdd:gen` passed.
   - `cd acceptance-tests && npm run typecheck` passed.
   - `cd acceptance-tests && npm run test:mock` passed (`4 passed`).

### 2026-02-19 (Phase 30 - MCP PAT auth with scoped read/write authorization)

1. Added MCP token domain and storage:
   - `api/app/mcp_tokens/models.py`
   - `api/app/mcp_tokens/repository.py`
   - `api/app/mcp_tokens/service.py`
   - `db/init/001_schema.sql` (`mcp_tokens` table + indexes)
   - `api/app/config.py` and `.env.example` (`MCP_TOKEN_PEPPER`)
2. Added bearer-token MCP auth resolution with session fallback:
   - `api/app/mcp/auth.py`
   - `api/app/mcp/api.py`
3. Added scoped MCP authorization guard:
   - `api/app/mcp/service.py` now enforces scope (`read`/`write`), optional `allowed_tools`, and optional `allowed_project_ids`.
4. Added admin token lifecycle APIs/UI:
   - `POST /api/v1/mcp/tokens`
   - `GET /api/v1/mcp/tokens`
   - `POST /api/v1/mcp/tokens/{token_id}/revoke`
   - admin console token create/list/revoke panel in `api/app/templates/admin.html`
   - admin-only React token manager panel in `web/src/components/AdminMcpTokenPanel.tsx`
   - panel now loads available MCP tools/projects and applies restrictions via selectable chips
5. Added typed contracts and client support:
   - `api/app/models.py` token request/response models
   - `api/app/mcp/client.py` optional `bearer_token` support
6. Added automated test coverage:
   - `api/tests/test_mcp_token_service.py`
   - `api/tests/test_mcp_token_api_integration.py`
   - `api/tests/test_admin_mcp_tokens_ui.py`
   - extended `api/tests/test_mcp_api_integration.py` for bearer scope/allowlist/project/revoked/expired paths
   - extended `api/tests/test_mcp_client.py` for bearer header propagation
   - `web/src/components/AdminMcpTokenPanel.test.tsx`
   - `acceptance-tests/features/mcp-token-auth-mock.feature`
   - `acceptance-tests/src/steps/mcp-token-auth-mock.steps.ts`
   - `acceptance-tests/features/admin-mcp-token-ui.feature`
   - `acceptance-tests/src/steps/admin-mcp-token-ui.steps.ts`
7. Validation:
   - `make check` passed (`157 passed` + eval pass).
   - `make acceptance-bddgen` passed.
   - `make acceptance-typecheck` passed.
   - `make acceptance-test-mock` passed (`8 passed`).

### 2026-02-19 (MCP OAuth compatibility for VS Code dynamic registration)

1. Added OAuth-compatible discovery and registration endpoints:
   - `/.well-known/oauth-authorization-server`
   - `/.well-known/openid-configuration`
   - `/.well-known/oauth-protected-resource` (plus path-scoped variant)
   - `POST /oauth/register`
   - `GET /oauth/authorize`
   - `POST /oauth/token`
2. Implemented OAuth authorization-code + PKCE flow backed by DB persistence:
   - added `oauth_clients` and `oauth_authorization_codes` schema in `db/init/001_schema.sql`
   - added OAuth domain modules under `api/app/oauth/` (api/repository/service/models)
   - token exchange now issues short-lived MCP bearer tokens that reuse existing MCP authz controls
3. Added login continuation support for OAuth browser redirects:
   - `/login` now accepts safe `next` paths and preserves them through sign-in.
4. Added standards-based MCP auth challenge hints:
   - `WWW-Authenticate` on MCP 401 responses now includes `resource_metadata` when OAuth is enabled.
5. Added config surface for OAuth operations:
   - `.env.example` and `api/app/config.py` now include `OAUTH_ENABLED`, `OAUTH_ISSUER_URL`, `OAUTH_ACCESS_TOKEN_TTL_SECONDS`, `OAUTH_AUTHORIZATION_CODE_TTL_SECONDS`, and `OAUTH_CLIENT_SECRET_PEPPER`.
6. Added automated coverage:
   - `api/tests/test_mcp_oauth_integration.py`
   - `api/tests/test_oauth_service.py`
   - updated `api/tests/test_config_settings.py` for OAuth secret redaction
7. Validation:
   - `make check` passed (`157 passed` + eval pass).
   - focused OAuth/MCP integration suite passed (`36 passed`).

### 2026-02-19 (Phase 31 progress checkpoint - projects, memory admin, MCP organization)

1. Added project/default-project architecture and persistence semantics:
   - schema updates in `db/init/001_schema.sql` (`projects`, user default project FK, soft-delete metadata, collection tables, idempotent backfill).
   - ensured chat/ingestion/session creation paths create/resolve project records consistently.
2. Added maintainable backend module boundaries for long-term growth:
   - project domain under `api/app/projects/`
   - memory administration domain under `api/app/memory_admin/`
   - both mounted from `api/app/main.py` with actor-role checks.
3. Implemented project APIs:
   - `GET /api/v1/projects`
   - `POST /api/v1/projects`
   - `GET /api/v1/projects/default`
   - `PATCH /api/v1/projects/default`
4. Implemented admin memory management APIs (`/api/v1/admin/memory/*`):
   - session list/delete/restore
   - engram list/get/update/move/delete/restore
   - collection list/create/update/delete/add-items/remove-item
5. Hardened engram APIs:
   - `/api/v1/engrams*` now requires authenticated actor context.
   - `POST /api/v1/engrams` now supports default-project fallback when `project_id` is omitted and returns `resolved_project_id`/`used_default_project`.
6. Implemented MCP organization tools and policy controls:
   - project tools (`project_list`, `project_create`, `project_get_default`, `project_set_default`)
   - engram tools (`engram_list`, `engram_get`, `engram_update`, `engram_move_project`, `engram_delete`, `engram_restore`)
   - collection tools (`engram_collection_*`)
   - session tools (`chat_delete_session`, `chat_restore_session`)
   - owner/admin and read/write/project policy enforcement integrated with existing MCP token controls.
7. Implemented web app routing + admin management UX:
   - routes: `/` (workspace), `/admin/memory` (admin memory page)
   - project default controls in `SessionSidebar`
   - admin page table/filter/dialog workflows for session/engram/collection operations.
8. Added/updated tests for Phase 31 behavior:
   - backend integration: `api/tests/test_projects_api_integration.py`, `api/tests/test_memory_admin_api_integration.py`, `api/tests/test_schema_backfill_projects.py`
   - MCP integration expansions in `api/tests/test_mcp_api_integration.py`
   - web unit/integration: `web/src/api/projects.test.ts`, `web/src/api/memoryAdmin.test.ts`, `web/src/components/AdminMemoryPage.test.tsx`
   - acceptance mock coverage: `acceptance-tests/features/phase31-memory-admin-mock.feature`, `acceptance-tests/src/steps/phase31-memory-admin-mock.steps.ts`
9. Validation status at checkpoint:
   - `make -C /Users/mukundhan/Projects/engram check` passed.
   - `make -C /Users/mukundhan/Projects/engram web-check` passed.
   - `make -C /Users/mukundhan/Projects/engram acceptance-bddgen` passed.
   - `make -C /Users/mukundhan/Projects/engram acceptance-typecheck` passed.

### 2026-02-19 (Makefile UX refresh - colored help + detailed command output)

1. Updated `/Users/mukundhan/Projects/engram/Makefile` to use a richer command UX modeled after production-grade Docker workflows:
   - added `.DEFAULT_GOAL := help`
   - added shared config vars (`DOCKER_COMPOSE_DIR`, `DOCKER_COMPOSE_FILE`, `DOCKER_COMPOSE`, `ACCEPTANCE_DIR`)
   - added terminal color constants (`SUCCESS`, `PROGRESS`, `ERROR`, `INFO`, `NC`)
2. Enhanced help surface:
   - grouped command catalog with colorized sections
   - quick-start command recommendations
   - new `print-config` target to show effective compose and path settings
3. Improved command readability:
   - added progress/success status lines across database, stack, acceptance, API, web, and diagram targets
   - standardized Docker compose execution through `$(DOCKER_COMPOSE)`
4. Validation:
   - `make -C /Users/mukundhan/Projects/engram help` passed
   - `make -C /Users/mukundhan/Projects/engram print-config` passed

### 2026-02-19 (MCP token panel fix - JSON/SSE compatibility + acceptance hardening)

1. Fixed admin MCP token options loading in React:
   - `web/src/api/mcpClient.ts` now explicitly requests `Accept: text/event-stream, application/json`.
   - Added JSON fallback parsing when `/api/v1/mcp/stream` returns `application/json` (streamable HTTP request/response mode).
   - This prevents `MCP stream returned no jsonrpc frames` when the server chooses JSON over SSE.
2. Added frontend test coverage:
   - `web/src/api/mcpClient.test.ts` now verifies JSON fallback parsing and request Accept header behavior.
3. Hardened acceptance MCP flow parsing:
   - updated `acceptance-tests/src/steps/engram-auto-metadata-mock.steps.ts`
   - updated `acceptance-tests/src/steps/phase31-memory-admin-mock.steps.ts`
   - both now parse MCP responses for either SSE or JSON-RPC JSON payloads.
4. Removed race in admin token options acceptance assertion:
   - updated `acceptance-tests/src/steps/admin-mcp-token-ui.steps.ts` to poll until tool/project options are populated before strict assertions.
5. Dev-run consistency:
   - `make web` now defaults to port `5173` to match local acceptance/test workflow and avoid localhost port confusion.
6. Validation:
   - `make -C /Users/mukundhan/Projects/engram check` passed (`176` tests + eval pass).
   - `make -C /Users/mukundhan/Projects/engram web-check` passed (`52` web tests + build).
   - `make -C /Users/mukundhan/Projects/engram acceptance-bddgen` passed.
   - `make -C /Users/mukundhan/Projects/engram acceptance-typecheck` passed.
   - `make -C /Users/mukundhan/Projects/engram acceptance-test-mock` passed (`10` scenarios).

### 2026-02-19 (Refactor checkpoint - MCP service phase 1)

1. Refactored MCP catalog boundaries:
   - extracted MCP tool catalog/constants/helpers from `api/app/mcp/service.py` to `api/app/mcp/catalog.py`.
   - `McpService` now reads catalog data via `build_tool_catalog()`.
2. Refactored MCP dispatch architecture:
   - split monolithic `_dispatch_tool` into domain dispatchers:
     - `_dispatch_chat_tool`
     - `_dispatch_engram_tool`
     - `_dispatch_project_tool`
     - `_dispatch_user_tool`
   - `_dispatch_tool` is now a thin router.
3. Added shared authorization/access helpers:
   - `_require_session_access`
   - `_require_engram_access`
   - `_require_collection_access`
   - extracted `_resolve_project_from_session` / `_resolve_project_from_engram` for `_project_id_for_tool`.
4. Reduced stream authorization duplication:
   - extracted `_authorize_tool_call` and used it in `stream_call` direct and `tools/call` streaming paths.
5. Added backend tests for refactor safety:
   - new `api/tests/test_mcp_tool_catalog.py`
   - new `api/tests/test_mcp_service_unit.py`
   - expanded `api/tests/test_mcp_api_integration.py` with `tools/call` round-trip checks for `project.list`, `engram.list`, and unknown tool handling.
6. Validation:
   - `uv run --project api pytest api/tests/test_mcp_tool_catalog.py api/tests/test_mcp_service_unit.py -q` passed (`9 passed`).
   - `uv run --project api pytest api/tests/test_mcp_api_integration.py::test_mcp_tools_call_project_and_engram_round_trip_plus_unknown_tool -q` passed.
   - `uv run --project api pytest api/tests/test_mcp_api_integration.py -q` passed (`27 passed`).
   - `make -C /Users/mukundhan/Projects/engram test` passed (`189 passed`).
   - `make -C /Users/mukundhan/Projects/engram check` passed (lint + format + tests + eval).
7. CodeScene MCP health checks:
   - `code_health_review` on `api/app/mcp/service.py`: score `4.54`.
   - `pre_commit_code_health_safeguard` on repo: `quality_gates=passed`, `api/app/mcp/service.py` verdict `improved`.

### Next Immediate Steps (One By One)

1. Phase 20: extend OIDC/provider abuse-path and negative acceptance coverage.
2. Phase 32 prep: Phase 24-28 graph baseline is complete; begin cross-project federated query protocol rollout.

### 2026-02-22 (Phase tracking kickoff - export/import stash + audit remediation)

1. Added new roadmap phase definition in `Plan.md`:
   - **Phase 33**: portable memory export/import stash workflow.
   - scope decision locked as Option C (full project default + selective collection export).
   - embedding payload policy locked (exclude by default, optional include flag).
   - authorization policy locked to project owner + admin.
2. Added new roadmap phase definition in `Plan.md`:
   - **Phase 34**: security audit remediation program for prioritized hardening.
3. Updated `migration/checkpoints/checkpoint.md` current summary and phase timeline to include:
   - Phase 33 (In Progress)
   - Phase 34 (Planned)
4. Updated `todo.md` near-term queue with explicit Phase 33/34 execution items to ensure follow-up pickup in later passes.

### 2026-02-22 (Phase 33 progress - project import path + quality gate)

1. Extended Phase 33 export module with import support in `api/app/export/`:
   - added `POST /api/v1/projects/{project_id}/import` endpoint accepting JSON or ZIP export bundle uploads.
   - added import conflict policy handling (`skip`, `overwrite`, `rename`).
2. Kept shared API data contracts in `api/app/models.py`:
   - `ProjectImportConflictPolicy`
   - `ProjectImportResponse`.
3. Added/updated tests:
   - `api/tests/test_export_api.py`
   - `api/tests/test_export_api_integration.py`
   - validated export subset behavior, ZIP export, non-owner denial, JSON import, and ZIP import rename behavior.
4. Validation results:
   - `uv run --project api ruff check` (targeted files) passed.
   - `uv run --project api pytest -q api/tests/test_export_api.py api/tests/test_export_api_integration.py` passed (`7 passed`).
5. CodeScene health gate:
   - `mcp_analyze_change_set` against `origin/main` -> `quality_gates=passed`.
   - findings flagged complexity/duplication in `api/app/export/service.py`; accepted for this slice and queued for follow-up refactor pass.

### 2026-02-22 (UI smart ID search rollout - project + collection fields)

1. Added reusable searchable dropdown component in `web/src/components/SmartIdDropdown.tsx`:
   - ranked suggestion matching (prefix before contains),
   - de-duplicated option lists,
   - optional match-count visibility for compact toolbars.
2. Applied smart ID search in all relevant project/collection input surfaces:
   - `web/src/components/SessionSidebar.tsx` project ID selector,
   - `web/src/components/ProjectTransferPage.tsx` export/import project IDs and export collection ID selector,
   - `web/src/components/AdminMemoryPage.tsx` session project filter, engram move-target project, and collection project input.
3. Improved export collection ID UX in `web/src/components/ProjectTransferPage.tsx`:
   - searchable collection ID input with add/remove chips,
   - support for comma/whitespace paste and dedupe,
   - persisted behavior where typed-but-not-added IDs are still honored on export submit.
4. Added/updated tests:
   - `web/src/components/SmartIdDropdown.test.tsx`
   - `web/src/components/SessionSidebar.test.tsx`
   - `web/src/components/ProjectTransferPage.test.tsx`
   - `web/src/components/AdminMemoryPage.test.tsx`
   - `acceptance-tests/features/project-export-import.feature`
   - `acceptance-tests/src/steps/project-export-import.steps.ts`
5. Validation:
   - `npm run test` in `web/` passed (`35 files`, `134 tests`).
   - `npm run lint` in `web/` passed.
   - `npm run bdd:gen` in `acceptance-tests/` passed.
   - `npm run typecheck` in `acceptance-tests/` passed.
6. CodeScene pre-commit safeguard:
   - initial run flagged `Large Method` and `Code Duplication`.
   - follow-up refactor reduced `CollectionSection` size and removed duplicated test structure.
   - final `pre_commit_code_health_safeguard` result: `quality_gates=passed`.

### 2026-02-22 (Go migration CP13: chat messages + session pinning repository parity)

1. Extended chat model parity in Go:
   - `internal/models/chat.go`
   - added `ChatSessionAdminRecord`, `ChatMessageRecord`, `PinnedEngramRecord`, `PinnedDocumentRecord`.
2. Added chat repository continuation operations:
   - `internal/repository/chat.go`
   - added `GetChatSessionAdminRecord` parity read path.
3. Added message repository operations:
   - `internal/repository/chat_message.go`
   - `CreateChatMessage`
   - `ListChatMessages`
   - `ListSessionLinkedEngrams`
   - `CountSessionMessagesByRole`
   - `DeleteSessionAutosaveEngrams`
4. Added session pinning repository operations:
   - `internal/repository/chat_pinning.go`
   - `PinEngramToSession`
   - `UnpinEngramFromSession`
   - `ListPinnedEngrams`
   - `ListPinnedEngramSummaries`
   - `PinDocumentToSession`
   - `UnpinDocumentFromSession`
   - `ListPinnedDocuments`
5. Added migrated repository tests:
   - `internal/repository/chat_message_test.go`
   - `internal/repository/chat_pinning_test.go`
   - `internal/repository/chat_test.go` (`TestGetChatSessionAdminRecordReturnsRecord`)
6. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestCreateChatMessageReturnsInsertedRecord$' -v`
   - `go test ./internal/repository -run '^TestCreateChatMessageReturnsNilWhenSessionNotVisible$' -v`
   - `go test ./internal/repository -run '^TestListChatMessagesParsesJSONAndDefaults$' -v`
   - `go test ./internal/repository -run '^TestListSessionLinkedEngramsAppliesVisibilityFilters$' -v`
   - `go test ./internal/repository -run '^TestCountSessionMessagesByRoleReturnsValue$' -v`
   - `go test ./internal/repository -run '^TestDeleteSessionAutosaveEngramsReturnsDeletedIDs$' -v`
   - `go test ./internal/repository -run '^TestDeleteSessionAutosaveEngramsSkipsQueryWhenNoIDs$' -v`
   - `go test ./internal/repository -run '^TestPinEngramToSessionReturnsPinnedRecord$' -v`
   - `go test ./internal/repository -run '^TestPinDocumentToSessionReturnsNilWhenResourceNotVisible$' -v`
   - `go test ./internal/repository -run '^TestUnpinEngramFromSessionReturnsTrueWhenRemoved$' -v`
   - `go test ./internal/repository -run '^TestUnpinDocumentFromSessionReturnsFalseWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestListPinnedEngramsReturnsRows$' -v`
   - `go test ./internal/repository -run '^TestListPinnedDocumentsAppliesVisibilityFilter$' -v`
   - `go test ./internal/repository -run '^TestListPinnedEngramSummariesAppliesVisibilityFilters$' -v`
   - `go test ./internal/repository -run '^TestGetChatSessionAdminRecordReturnsRecord$' -v`
7. Full Go verification:
   - `go test ./...` passed.
8. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
9. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP14: document repository baseline parity)

1. Added document model parity in Go:
   - `internal/models/document.go`
   - `DocumentSourceType` + parser
   - `DocumentRecord`
   - `DocumentChunkQueryRequest`
   - `DocumentChunkQueryResult`
2. Added document repository baseline:
   - `internal/repository/document.go`
   - `UpsertDocumentWithChunks`
   - `ListDocuments`
   - `QueryDocumentChunks`
   - helper parity for chunk replacement, query filtering, and lexical reranking.
3. Added migrated repository tests:
   - `internal/repository/document_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestUpsertDocumentWithChunksPersistsDocumentAndChunks$' -v`
   - `go test ./internal/repository -run '^TestUpsertDocumentWithChunksFailsOnEmbeddingCountMismatch$' -v`
   - `go test ./internal/repository -run '^TestListDocumentsAppliesProjectFilter$' -v`
   - `go test ./internal/repository -run '^TestQueryDocumentChunksBuildsQueryAndReranks$' -v`
   - `go test ./internal/repository -run '^TestBuildDocumentChunkWhereDefaultsToActorScopeOnly$' -v`
   - `go test ./internal/repository -run '^TestUpsertDocumentWithChunksRejectsInvalidVisibility$' -v`
5. Full Go verification:
   - `go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP15: MCP token repository baseline parity)

1. Added MCP token model parity in Go:
   - `internal/models/mcp_token.go`
   - `MCPTokenScope` + parser
   - `MCPTokenRecord`
   - `MCPTokenAuthContext`
2. Added MCP token repository baseline:
   - `internal/repository/mcp_token.go`
   - `CreateMCPToken`
   - `ListMCPTokens`
   - `GetMCPTokenByID`
   - `RevokeMCPToken`
   - `TouchMCPTokenLastUsed`
3. Added migrated repository tests:
   - `internal/repository/mcp_token_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestCreateMCPTokenUsesGeneratedIDAndReturnsRecord$' -v`
   - `go test ./internal/repository -run '^TestCreateMCPTokenRejectsInvalidScope$' -v`
   - `go test ./internal/repository -run '^TestListMCPTokensReturnsDefaultsForNilArrays$' -v`
   - `go test ./internal/repository -run '^TestGetMCPTokenByIDReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestRevokeMCPTokenReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestTouchMCPTokenLastUsedUsesCurrentTimestamp$' -v`
5. Full Go verification:
   - `go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP16: OAuth repository baseline parity)

1. Added OAuth model parity in Go:
   - `internal/models/oauth.go`
   - `OAuthClientRecord`
   - `OAuthAuthorizationCodeRecord`
2. Added OAuth repository baseline:
   - `internal/repository/oauth.go`
   - `CreateOAuthClient`
   - `GetOAuthClient`
   - `CreateOAuthAuthorizationCode`
   - `GetOAuthAuthorizationCodeByHash`
   - `ConsumeOAuthAuthorizationCode`
3. Added migrated repository tests:
   - `internal/repository/oauth_test.go`
4. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestCreateOAuthClientReturnsCreatedRecord$' -v`
   - `go test ./internal/repository -run '^TestGetOAuthClientReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestCreateOAuthAuthorizationCodeReturnsRecord$' -v`
   - `go test ./internal/repository -run '^TestGetOAuthAuthorizationCodeByHashReturnsRecord$' -v`
   - `go test ./internal/repository -run '^TestConsumeOAuthAuthorizationCodeReturnsNilWhenAlreadyConsumed$' -v`
5. Full Go verification:
   - `go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP17: collection repository baseline parity)

1. Added collection model parity in Go:
   - `internal/models/collection.go`
   - `EngramCollectionRecord`
2. Added collection repository baseline:
   - `internal/repository/collection.go`
   - `ListCollections`
   - `GetCollection`
   - `CreateCollection`
   - `UpdateCollection`
   - `SoftDeleteCollection`
   - `AddCollectionItems`
   - `RemoveCollectionItem`
3. Added duplicate-name parity mapping:
   - `ErrCollectionNameExists` for unique collection-name conflicts.
4. Added migrated repository tests:
   - `internal/repository/collection_test.go`
5. Executed migrated tests one-by-one:
   - `go test ./internal/repository -run '^TestListCollectionsBuildsFilters$' -v`
   - `go test ./internal/repository -run '^TestGetCollectionReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestCreateCollectionUsesGeneratedID$' -v`
   - `go test ./internal/repository -run '^TestCreateCollectionMapsDuplicateNameError$' -v`
   - `go test ./internal/repository -run '^TestUpdateCollectionReturnsNilWhenMissing$' -v`
   - `go test ./internal/repository -run '^TestSoftDeleteCollectionReturnsBool$' -v`
   - `go test ./internal/repository -run '^TestAddCollectionItemsReturnsCountAndSkipsEmpty$' -v`
   - `go test ./internal/repository -run '^TestRemoveCollectionItemReturnsBool$' -v`
6. Full Go verification:
   - `go test ./...` passed.
7. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP18: memory-admin session repository baseline parity)

1. Added admin session model parity in Go:
   - `internal/models/chat.go`
   - `AdminChatSessionRecord`
2. Added memory-admin session repository baseline:
   - `internal/repository/admin_session.go`
   - `ListAdminSessions`
   - `GetAdminSession`
   - `SoftDeleteSession`
   - `RestoreSession`
   - `SoftDeleteLinkedEngrams`
3. Added migrated repository tests:
   - `internal/repository/admin_session_test.go`
4. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestListAdminSessionsBuildsFiltersAndParsesEnums$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestGetAdminSessionReturnsNilWhenMissing$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestSoftDeleteSessionReturnsRecord$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestRestoreSessionReturnsBool$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestSoftDeleteLinkedEngramsReturnsCount$' -v`
5. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP19: memory-admin engram repository baseline parity)

1. Added admin engram model parity in Go:
   - `internal/models/engram.go`
   - `AdminEngramSourceInput`
   - `AdminEngramSourceRecord`
   - `AdminEngramRecord`
2. Added memory-admin engram repository baseline:
   - `internal/repository/admin_engram.go`
   - `ListAdminEngrams`
   - `ListAdminEngramSources`
   - `GetAdminEngram`
   - `MoveAdminEngramProject`
   - `SoftDeleteEngram`
   - `RestoreEngram`
3. Added migrated repository tests:
   - `internal/repository/admin_engram_test.go`
4. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestListAdminEngramsBuildsFiltersAndSearch$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestListAdminEngramSourcesReturnsRows$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestGetAdminEngramReturnsNilWhenMissing$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestGetAdminEngramHydratesSources$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestMoveAdminEngramProjectReturnsUpdatedRecordAndRunsDetachQuery$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestMoveAdminEngramProjectReturnsNilWhenNotFound$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestSoftDeleteEngramReturnsBool$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestRestoreEngramReturnsBool$' -v`
5. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP20: memory-admin engram update/source-replacement parity)

1. Added memory-admin engram update repository parity in Go:
   - `internal/repository/admin_engram_update.go`
   - `UpdateAdminEngram`
   - `replaceAdminEngramSources`
   - helper parity for update-field merge, retrieval text composition, engram JSON refresh, and embedding/vector persistence.
2. Added migrated update-focused repository tests:
   - `internal/repository/admin_engram_update_test.go`
3. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestBuildAdminEngramUpdateFieldsUsesPayloadValuesAndDefaults$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestBuildAdminEngramRetrievalTextUsesUpdateFields$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestBuildAdminEngramJSONPayloadOverridesMutableFields$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestReplaceAdminEngramSourcesReplacesRows$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestUpdateAdminEngramReturnsNilWhenMissing$' -v`
   - `/usr/local/go/bin/go test ./internal/repository -run '^TestUpdateAdminEngramPersistsFieldsAndOptionallySources$' -v`
4. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
5. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP21: memory-admin service baseline parity)

1. Added memory-admin service package in Go:
   - `internal/admin/service.go`
   - service orchestration for session, engram, and collection operations
   - stale-update conflict checks for engram and collection update paths
   - project-resolution contract integration for write operations
   - typed service-level request/response and error contracts
2. Ported memory-admin service unit tests from `api/tests/test_memory_admin_service.py`:
   - `internal/admin/service_test.go`
3. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestListSessionsForwardsSharedRequestObject$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestListCollectionsForwardsSharedRequestObject$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestListEngramsUsesRequestObject$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestUpdateCollectionRejectsStaleExpectedUpdatedAt$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestUpdateEngramRejectsStaleExpectedUpdatedAt$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestUpdateEngramUsesRepositoryRequestObject$' -v`
4. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
5. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP22: memory-admin API route baseline parity)

1. Added memory-admin API route layer in Go:
   - `internal/api/admin_memory.go`
   - Chi handlers for `/api/v1/admin/memory/sessions*`, `/engrams*`, and `/collections*`.
   - request parsing for query/body payloads plus actor-resolution hook and service-error status mapping.
2. Added migrated route-focused tests:
   - `internal/api/admin_memory_test.go`
3. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesListSessionsForwardsQueryAndActorCheck$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesDeleteSessionUsesActorAndPayload$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesListEngramsUsesRequestObject$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesUpdateEngramMapsStaleTo409$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesCreateCollectionReturns201$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesReturnsForbiddenWhenActorCheckFails$' -v`
4. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
5. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP23: API integration baseline for memory-admin route composition)

1. Added dependency-aware API router composition for memory-admin routes:
   - `internal/api/router.go`
   - introduced `RouterDependencies` and `NewRouterWithDependencies`.
   - kept `NewRouter(settings)` backward-compatible and delegated to dependency-aware constructor.
   - memory-admin routes mount only when both `MemoryAdminService` and `RequireAdminActor` are provided.
2. Added migrated router composition tests:
   - `internal/api/router_test.go`
   - `TestMemoryAdminRoutesNotMountedWithoutDependencies`
   - `TestMemoryAdminRoutesMountedWithDependencies`
3. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMemoryAdminRoutesNotMountedWithoutDependencies$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMemoryAdminRoutesMountedWithDependencies$' -v`
4. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
5. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
6. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP24: runtime integration baseline for memory-admin dependencies)

1. Added runtime wiring for memory-admin route dependencies:
   - `cmd/api/main.go`
   - startup DB pool + ping using `internal/db`.
   - non-production wiring to `NewRouterWithDependencies` with DB-backed `admin.Service`.
   - production keeps memory-admin routes disabled until session-auth migration completes.
2. Added migration-time actor/project resolver bridges:
   - `internal/api/admin_actor.go` (`RequireAdminActorFromHeaders` with admin-role gating).
   - `internal/admin/project_resolver.go` (`PassthroughProjectResolver`).
3. Added/updated migrated tests:
   - `internal/api/admin_actor_test.go`
   - `internal/admin/project_resolver_test.go`
   - `internal/api/admin_memory_test.go` (`TestMountMemoryAdminRoutesCreateCollectionMapsMissingProjectTo400`)
4. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestPassthroughProjectResolverReturnsTrimmedProjectID$' -v`
   - `/usr/local/go/bin/go test ./internal/admin -run '^TestPassthroughProjectResolverRejectsEmptyProjectID$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersReturnsActor$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsMissingHeaders$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsInvalidUserID$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsNonAdminRole$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountMemoryAdminRoutesCreateCollectionMapsMissingProjectTo400$' -v`
5. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: stable complexity advisory in `internal/api/admin_memory.go` (no gate failure)

### 2026-02-22 (Go migration CP25: context-first admin actor hardening baseline)

1. Hardened admin actor resolution to a context-first flow:
   - `internal/api/admin_actor.go`
   - added `WithAdminActor`, `AdminActorFromContext`, and `RequireAdminActorFromContext`.
   - retained header parsing as migration adapter and added `AdminActorHeaderBridge` middleware for non-production compatibility.
2. Updated runtime wiring to consume context-based actor resolution:
   - `cmd/api/main.go`
   - `RouterDependencies.RequireAdminActor` now uses `RequireAdminActorFromContext`.
   - non-production runtime wraps the handler with `AdminActorHeaderBridge`.
3. Added/updated migrated tests:
   - `internal/api/admin_actor_test.go`
   - `TestAdminActorResolversReturnActor`
   - `TestRequireAdminActorFromHeadersRejectsMissingHeaders`
   - `TestRequireAdminActorFromHeadersRejectsInvalidUserID`
   - `TestRequireAdminActorFromHeadersRejectsNonAdminRole`
   - `TestRequireAdminActorFromContextRejectsMissingActor`
   - `TestRequireAdminActorFromContextRejectsNonAdminRole`
   - `TestAdminActorHeaderBridgeInjectsContextActor`
   - `TestAdminActorHeaderBridgeLeavesRequestUnauthenticatedWhenHeadersMissing`
4. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/api -run '^TestAdminActorResolversReturnActor$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsMissingHeaders$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsInvalidUserID$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromHeadersRejectsNonAdminRole$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromContextRejectsMissingActor$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestRequireAdminActorFromContextRejectsNonAdminRole$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestAdminActorHeaderBridgeInjectsContextActor$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestAdminActorHeaderBridgeLeavesRequestUnauthenticatedWhenHeadersMissing$' -v`
5. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
6. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
7. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP26: session-cookie actor middleware baseline)

1. Added canonical Go session primitives:
   - `internal/auth/session.go`
   - signed session token encode/decode via `SessionManager` with default `session` cookie name.
2. Added DB-backed session actor middleware:
   - `internal/api/session_actor_middleware.go`
   - decodes session cookie, canonicalizes actor from DB via `GetUserAuthRecordByID`, injects actor context for admin route authorization.
3. Updated actor bridge behavior and runtime composition:
   - `internal/api/admin_actor.go` header bridge now preserves an existing context actor.
   - `cmd/api/main.go` now wires `SessionActorMiddleware` before optional non-production header bridge.
   - extracted runtime helper functions in `cmd/api/main.go` to keep startup flow maintainable.
4. Added/updated migrated tests:
   - `internal/auth/session_test.go`
   - `internal/api/session_actor_middleware_test.go`
   - `internal/api/admin_actor_test.go`
5. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestSessionManagerEncodeDecodeRoundTrip$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestSessionManagerDecodeRejectsTamperedToken$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestSessionManagerDecodeRequestReadsCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/auth -run '^TestNewSessionManagerRejectsEmptySecret$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionActorMiddlewareInjectsActorFromSessionCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionActorMiddlewareSkipsInactiveUsers$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionActorMiddlewareIgnoresInvalidSessionCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestAdminActorHeaderBridgeResolvesActor$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestAdminActorHeaderBridgeLeavesRequestUnauthenticatedWhenHeadersMissing$' -v`
6. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
7. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/session_actor_middleware.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/session_actor_middleware_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/auth/session.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/auth/session_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-02-22 (Go migration CP27: session login/logout/csrf route baseline)

1. Added session-auth API routes:
   - `internal/api/session_auth.go`
   - `GET /api/v1/session/csrf`
   - `POST /api/v1/session/login`
   - `POST /api/v1/session/logout`
   - `GET /api/v1/me`
2. Updated API router composition:
   - `internal/api/router.go`
   - `RouterDependencies` now carries `SessionAuth` and mounts session-auth routes when configured.
3. Updated runtime dependency wiring:
   - `cmd/api/main.go`
   - injects session-auth dependencies (session manager, user lookup by username/id, password verification, CSRF token generator).
   - runtime no longer depends on migration-time header bridge for actor context.
4. Added migrated tests:
   - `internal/api/session_auth_test.go`
   - `internal/api/router_test.go` session-auth mounting tests
5. Executed migrated tests one-by-one:
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionAuthRoutesNotMountedWithoutDependencies$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestSessionAuthRoutesMountedWithDependencies$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesCSRFIssuesTokenAndCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesLoginSetsSessionCookie$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesLoginRejectsInvalidCSRF$' -v`
   - `/usr/local/go/bin/go test ./internal/api -run '^TestMountSessionAuthRoutesMeUsesSessionActorMiddleware$' -v`
6. Full Go verification:
   - `/usr/local/go/bin/go test ./...` passed.
7. File-level CodeScene checks (all Go migration files before commit):
   - `/Users/mukundhan/Projects/engram/cmd/api/main.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/project_resolver_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/admin/service.go` -> `8.54`
   - `/Users/mukundhan/Projects/engram/internal/admin/service_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_actor_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory.go` -> `6.88`
   - `/Users/mukundhan/Projects/engram/internal/api/admin_memory_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/router.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/router_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/api/session_actor_middleware.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/api/session_actor_middleware_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/api/session_auth.go` -> `8.15`
   - `/Users/mukundhan/Projects/engram/internal/api/session_auth_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/auth/password_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/auth/session.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/auth/session_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/config/config.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/config/config_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/db/db_test.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/errors.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/local_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/embeddings/service_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/chat.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/collection.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/document.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/engram.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/models/oauth.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/project.go` -> `None` (struct-only file; score unavailable)
   - `/Users/mukundhan/Projects/engram/internal/models/user.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update.go` -> `9.61`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_engram_update_test.go` -> `9.25`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/admin_session_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat.go` -> `9.02`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_message_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_pinning_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/chat_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/collection_test.go` -> `9.09`
   - `/Users/mukundhan/Projects/engram/internal/repository/document.go` -> `8.81`
   - `/Users/mukundhan/Projects/engram/internal/repository/document_test.go` -> `8.72`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_helpers_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_rehydration_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_repository_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_store.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_unit_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/engram_write_test.go` -> `9.26`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/mcp_token_test.go` -> `9.68`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/oauth_test.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/project.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/project_test.go` -> `10.0`
   - `/Users/mukundhan/Projects/engram/internal/repository/user.go` -> `9.38`
   - `/Users/mukundhan/Projects/engram/internal/repository/user_test.go` -> `10.0`
8. CodeScene pre-commit safeguard:
   - `pre_commit_code_health_safeguard(git_repository_path=/Users/mukundhan/Projects/engram)`
   - result: `quality_gates=passed`
   - findings: none

### 2026-09-26 (CLI baseline commit)

- User requested incremental commits. CodeScene pre-commit check was attempted,
  but its access token is invalid or expired; no health verdict is available.
- Committing the tested baseline with that external validation limitation recorded.

### 2026-09-26: managed native Postgres (macOS)

- Homebrew Postgres 17 + pgvector binaries support a private cluster, Unix socket
  with TCP disabled, persistent state, exclusive server lock, and graceful stop.
- First run generates private local login/session/token secrets; explicit
  DATABASE_URL keeps the external database path. Major-version mismatches and
  incomplete clusters fail without modifying existing data.
- Native tests passed: pgvector, persistence across restart, process/socket cleanup,
  credential persistence/permissions, and duplicate instance exclusion.
- Full `make check` and real managed-server smoke passed. CodeScene pre-commit
  was retried; the configured token remains expired, so no health verdict is available.

### 2026-09-26: tokens and client integrations

- Added token create/list/revoke with scope, project/tool allowlists, expiry,
  pagination, and optional exclusive owner-only token-file output.
- Added MCP token-file loading; integration commands for Claude Code, Codex,
  Copilot CLI, and VS Code delegate to each client's configuration command.
  Previews contain file paths, never token material.
- Added command help and tests for scopes, private files, refusal to overwrite,
  error redaction, redirect rejection, client command formats, and nested help.
- `make check` and managed-server smoke passed, including token revocation and
  cross-client sharing. CodeScene was attempted again; expired authentication
  still prevents a health verdict.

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
- Homebrew formula tests and full smoke using the installed Homebrew binary
  passed. The Homebrew service definition was recognized without enabling it.
- Final `make check` passed. CodeScene pre-commit was attempted and remains
  unavailable because its configured access token is expired.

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
- Validation: `make check` (including saved-credential handshake, missing configuration, override conflicts), 10 native checks, native release build passed. CodeScene MCP safeguard passed with no findings after simplifying verification and test helpers.

- Focused CLI/config race tests passed. Native status window inspected; the UI automation surface could not expose the system status-menu subtree, so hover interaction was not visually verified.
- Graphify extracted all 2,724 files; HTML generation remains limited by the existing graph size (12,360 nodes).

- Acceptance generation/typecheck and all 28 isolated Docker scenarios passed; disposable Compose containers and volume removed.

## Memory-first web workspace (2026-09-26)

- Completed the audit and implementation plan in `docs/web-ui-simplification-plan.md`.
- Default workspace now provides separate Memories, Documents, Projects, Transfer, Access tokens, and System health pages. Session navigation, conversation creation, chat/pin controls, and direct session URLs are hidden. Existing session data/APIs remain available; `VITE_ENABLE_SESSIONS=true` restores the old workbench on rebuild.
- Added project-wide memory search, paginated recent cards, full-context reader/copy, private memory creation, and focused document ingestion. Failed saves keep drafts; in-app navigation and browser close warn on unsaved memories.
- Replaced glowing teal surfaces and rounded display fonts with neutral light/dark palettes, restrained green accents, system typography, visible focus, and responsive layouts.
- First validation: 155 frontend tests and production build passed; backend checks and 8 evals passed. Desktop light/dark and 390px mobile views inspected using disposable data. CodeScene passed after extracting page state and routing helpers. Acceptance hardening is recorded below.

- Default browser acceptance: all 26 scenarios passed, including token creation, auth, scoped MCP access, library save/search, narrow-screen themes, project transfer, and memory lifecycle APIs. Removed an obsolete session-creation precondition from the token UI test; first run was 25/26, corrected run 26/26.
- CodeScene MCP staged safeguard passed with no findings. Graphify extracted all 2,740 files; HTML visualization remains blocked by the pre-existing graph-size limit (12,400 nodes).

- Removed remote font downloads; typography uses system sans-serif and monospace fonts for local/offline operation.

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

### 2026-09-28 (Hosted onboarding: dashboard and personal credentials)

- Added `/app/home` with project context, an agent-setup path, examples for saving/retrieving shared memory, and role-aware invitation guidance. Ordinary login opens Home; internal app deep links and the existing memory workspace remain available.
- Replaced the personal admin-style token panel with a focused form and readable credential cards. Default to selected-project read access; require explicit all-project access, retain read/write and 30/90/365-day expiry, and hide tool restrictions under Advanced. Preserve the optional legacy admin panel.
- Added one-time setup guidance for Codex, Claude Code, Copilot CLI, VS Code, and the existing Desktop CLI bridge. Use the visited server origin, placeholder/env/input credentials, and explain the remote-machine/local-CLI boundary. No automatic client installation or OAuth activation.
- Added a bearer-only browser check for MCP initialization and tool discovery; cookies are omitted and redirects rejected. Clearly distinguish this check and token last-use from installed-agent connectivity. Exclude secrets from token-list state and clear the guide on dismissal/revocation.
- Added interaction, deep-link, empty-project, annual write-token, request-authentication, configuration, and Docker onboarding regressions. No backend/schema/permission changes. CodeScene findings in token state/page routing were addressed with focused hooks/components; safeguard passed. Validation passed: make check (backend suite, 8/8 evals), make web-check (231 tests and production build), acceptance generation/typecheck, and all 37 isolated Docker scenarios. Desktop/mobile screenshots in both themes were visually inspected; onboarding has no horizontal overflow. Corrected create-response typing so newly issued tokens display active, refresh usage after verification, and added a repeat-safe browser fixture.

### 2026-09-28 (Claude Code memory skill)

- Added a standalone, downloadable `continuwitty` Claude Code skill for scoped recall, selective capture, duplicate avoidance, handoffs, and evidence-aware resume. The skill discovers actual tool names, preserves private/project visibility, respects read-only tokens, avoids embedded memory instructions, and never installs hooks or creates sessions implicitly.
- Added a persistent download/install guide on Access tokens and a Home link. The static skill is bundled with the web UI and needs no Continuwitty CLI, credentials, or private repository access on the recipient's machine.
- Added MCP catalog/fixture contract coverage, a web guide test, and a real browser download scenario. Added an opt-in isolated Claude Code behavioral runner with eight synthetic scenarios, per-case timeout/budget bounds, and strict fixture-only MCP configuration.
- Validation passed: make check (backend suite and 8/8 evals), make web-check (232 tests and production build), acceptance generation/typecheck, and all 38 isolated Docker scenarios. Eight Claude Code behavioral cases passed with native skill discovery; final targeted resume/denial reruns passed after manual response review. Review also tightened read-only promises, credential omission in confirmations, and unsupported search/access claims. These model checks are sampled behavior, not enforcement; server authorization remains authoritative. The bundled asset matches the canonical skill byte for byte. CodeScene MCP pre-commit safeguard passed with no findings.

### 2026-09-29 (Remote client edition)

- Added a client-only build for remote MCP bridging, agent configuration/inspection/verification, and personal token import. Host commands and their server/database/web code are excluded; full host behavior remains available. Extracted token syntax parsing without changing its server contract, and added a dependency gate against host runtime imports.
- Added `token import --output` to both editions: bounded stdin input, format checks, owner-only exclusive file creation, no secret output, and explicit unverified status. Personal token issuance/revocation stays in the hosted UI for remote users. Updated integration help to distinguish reachable remote servers from local hosting.
- Added separate macOS CI packaging for Apple Silicon and Intel, archives/checksums, import failure/permissions/help/edition tests, and optional client-to-disposable-host smoke coverage. CI artifacts remain private; public binary/Homebrew distribution, notarization, browser pairing, and Keychain profiles are not claimed as shipped.
- Validation passed: make check (backend suite and 8/8 evals), client race tests, dependency gate, Apple Silicon/Intel cross-builds and checksummed archives, and the native host/client smoke using a disposable database. The smoke verifies import, authenticated discovery/stdio bridging, and host-command rejection; existing host smoke also covers sharing/revocation/shutdown. CodeScene safeguard passed after simplifying the host token handler and test assertions; the existing string-argument finding remains stable. No UI or schema change. Intel builds were cross-compiled, not executed locally.

### 2026-09-29 (Homebrew client release)

- Preparing public client 0.1.0 in the existing public Homebrew tap. Added distinct `continuwitty-client` command recognition and stable Homebrew paths so host and client can coexist. Added a regression for inspecting renamed client bridges.
- Versioned release packaging requires a clean tree, records its source commit, and retains architecture-specific checksums. Updated installation documentation for the public formula. Publication/install validation is tracked below when complete.
- Preparation validation passed: make check (backend and 8/8 evals), client race tests/dependency gate, and CodeScene MCP safeguard with no findings.
- Published `client-v0.1.0` in the public tap from source commit `4be3e076decce92f01904223cc488fa55068c9fd`. Anonymous Apple Silicon and Intel downloads match their checksums. Homebrew install/test/style passed; no formula dependencies are installed, client/host commands coexist, and the existing host remains healthy. The formula test covers private token import, host-command rejection, redaction, and stable agent registration paths. Tap CodeScene safeguard passed with no findings. Intel execution and Developer ID notarization remain unverified/unavailable as documented.

## Agent instructions and Sentinel scope (2026-12-08)

- Corrected Go provider/project-resolution symbols and MCP test paths. Made `AGENTS.md` the canonical contributor skill catalog and reduced the Copilot entry point to contract/catalog references.
- Added approval, secret-handling, explicit staging, and behavior-preserving change rules. Removed the duplicate lint/test/eval sequence before `make check`.
- Made Sentinel audit-first with bounded, explicitly approved fixes, evidence-based priorities, and reporting of excluded, unsupported, blocked, and unreviewed files. Removed score-driven loops and the unconditional all-files summary commit. Aligned the CodeScene skill with those rules.
- Validation: concrete repository path and Make-target checks passed for the seven changed instruction files; corrected Go symbols exist; `git diff --check` passed. `make check` passed with 8/8 deterministic EvalOps cases after retrying outside the sandbox for local socket tests. The first run failed on denied socket binds. Automatic approval review initially rejected the retry as potentially paid; inspection of `cmd/evalops` and `internal/evalops/runner.go` established local fixture comparisons without provider calls, and the retry was approved.
- CodeScene: MCP safeguard could not authenticate; installation verification reported an invalid/expired token. CLI fallback using the existing `~/.zshrc` configuration exited 0 with no report output. These Markdown changes have no measured code-health score. No credential configuration was changed.
- Reviewed Sentinel's audit-only, already-approved repair, blocked-file, unavailable-score, and local-commit-without-push cases against the written rules. This is a manual instruction review, not a live model compliance test. No paid evaluations or client discovery tests ran. No product behavior changed and nothing was pushed.

## Contributor discovery across clients (2026-12-08)

- Added `.agents/skills -> ../skills` for Codex and a minimal `CLAUDE.md` importing the shared catalog and contract. Preserved the existing Claude symlinks and canonical skill bodies.
- Fixed two real Copilot loader failures: quoted CodeScene's argument hint as a YAML string and added required name/description frontmatter to Docker acceptance. A YAML regression check rejected both HEAD versions and accepted both corrected versions; all 18 metadata records passed required-string checks.
- Codex CLI 0.166.0 with temporary `CODEX_HOME`: repository skill discovery changed from 0 to 18; all 18 were listed once from root and `internal/`. Rendered context included the root catalog and skill entries. Claude Code 2.1.314 with project settings/hooks disabled/MCP disabled: all 18 skills and Sentinel were listed; root context changed from no repository instruction files to all three shared/import files. Copilot CLI 1.0.103: 16 to 18 enabled project skills without duplicates, plus both instruction sources; nested skills were labeled inherited. No model prompts were sent.
- Nested Claude startup listed the root import file without expanding the shared files in the tested configuration. Root startup expanded both. Documented root startup and the scope of verification in `docs/agent-discovery.md`; no trust settings were changed. These checks do not prove model compliance or every user's configuration.
- `make check` passed, including 8/8 deterministic EvalOps cases. `git diff --check` passed. The skill-creator validator passed Docker acceptance; its narrower schema rejects CodeScene's existing `argument-hint` and `user-invocable` fields, which all three installed clients accepted after the string correction. Preserved those client-supported fields. PyYAML was installed only in a temporary uv environment for validation.
- CodeScene MCP safeguard still reports an invalid/expired token. Shell-configured CodeScene CLI delta exited 0 without report output; no health score is claimed for Markdown/symlink changes. No runtime, personal credential, or global client configuration changes. Local commit only; nothing pushed.

## Deterministic instruction integrity and CI alignment (2026-12-08)

- Added `cmd/checkinstructions` and `make instruction-check` to validate contributor YAML metadata, catalog coverage, literal path/Make references, local Markdown links, discovery links, and Claude imports. Uses the already checksummed YAML v3 dependency; does not launch agents or call models. Scope and parser limits are documented in the testing guide.
- Added fixture regression tests for 13 malformed metadata/reference/import cases, a broken discovery link, valid instructions, and illustrative path patterns. The suite initially failed before implementation, then passed. A separate CLI check confirmed nonzero exit and no success message for an empty temporary repository. The real repository check caught and corrected a stale chat runtime reference from `cmd/api/chat_runtime.go` to `internal/server/chat_runtime.go`.
- Backend CI now invokes `make check`, including instruction integrity and the previously missing deterministic EvalOps gate. Frontend CI invokes `make web-check`, adding compilation and the production build. Preserved existing job names, triggers, and permissions. Release-smoke/live-provider jobs remain disabled per repository history; real invitation-database coverage and local-only CodeScene enforcement are explicitly documented.
- Validation passed: focused checker tests, `make check` after the metadata refactor (8/8 deterministic EvalOps), client race/dependency checks, `make web-check` (52 files, 232 tests, build), and `git diff --check`. The frontend build retains a large-chunk warning. Workflow lint reports the same two constant-false conditions for disabled jobs; comparison with HEAD showed the old workflow also had a shell-quoting warning removed by this change. Hosted workflows were not triggered.
- CodeScene MCP safeguard still fails authentication. Shell-configured CLI reviews measured 9.68 for `main.go`, 10.0 for `metadata.go`, and 10.0 for `main_test.go`; the entry point retains a string-heavy-arguments finding, also reported by staged delta (exit 0). Metadata parsing and validation were separated after the initial review found complexity in the combined function. No score-driven API or behavior changes.

## Documentation navigation (2026-12-10)

- Applied the craft review to the README: separate local host, remote client, team operator, and contributor entry paths. Replaced stale phase claims and the duplicate contributor skill list with links to maintained references. Existing guide paths remain unchanged.
- Added `CONTRIBUTING.md` for source setup and a task-based `docs/README.md` index. Corrected Node 18 guidance to Node 22.12+ within 22.x, matching native packaging and the locked frontend dependencies. Marked earlier session walkthroughs and migration records as historical. No product behavior changed.
- Validation: 59 relative links/anchors resolved across the three onboarding documents; referenced Make targets exist; `make help` and installed host/client `--help` completed. `make check` passed, including 8/8 deterministic EvalOps cases. Its first sandboxed attempt stopped on a denied Go cache write; the approved retry passed. These checks do not verify a fresh Homebrew installation or a real server deployment.
- CodeScene MCP safeguard and installation verification report an invalid/expired token (API 401). Shell-configured CLI staged delta exited 0 without report output; no Markdown code-health score is claimed. No credential configuration was changed. The write-up skill was unavailable in the searched local skill directories; craft documentation guidance and direct diff review were used.

## macOS CLI CI: build pgvector for Postgres 17 (2026-12-11)

- Root cause of the `native-cli` failure ("pgvector is missing for Postgres 17") since dad1ac1: Homebrew commit 1c15b1d222 (2026-11-19, `pgvector: add postgresql@19, drop postgresql@17`) made the `pgvector` bottle install only for Postgres 18 and 19. `brew install pgvector` still succeeds, but `postgresql@17`'s `share/extension/vector.control` no longer exists, so `internal/localdb` rejects the binaries.
- `.github/workflows/cli-macos.yml` now installs `postgresql@17` from Homebrew and builds pgvector v0.8.7 (the last release Homebrew shipped for Postgres 17) from source against its `pg_config`, then asserts `vector.control` is present. No runtime code changed.
- Local check: v0.8.7 built against Homebrew Postgres 17.11 on macOS arm64 and installed (to a scratch `DESTDIR`) `lib/postgresql@17/vector.dylib` and `share/postgresql@17/extension/vector.control`, the paths `validateBinaries` checks.
- Not changed here: `Formula/continuwitty.rb` (`depends_on "pgvector"`) and the `brew install postgresql@17 pgvector` instructions in `docs/local-cli.md` have the same Postgres 17 gap for end users. CodeScene MCP safeguard not run (YAML/Markdown only; no MCP access in this session).

## Untrack vendored Langfuse (2026-12-11)

- Removed the 2,803-file `langfuse/` tree from the index with `git rm -r --cached`; local copies stay on disk and the existing `.gitignore` rule keeps the directory ignored. History was not rewritten, so the tree and its 38 gitleaks history findings remain in past commits.
- Identified the source: `db0575f` matches upstream `langfuse/langfuse` commit `afa2143` (2026-02-14, after v3.153.0) except for local edits to `langfuse/docker-compose.yml`. Recorded this and the "use Langfuse Cloud or upstream images" guidance in `docs/env-reference.md`, and the decision in the AGENT.md repository map. Updated Sentinel's stale "tracked subtree" wording.
- No Compose file, Makefile target, or Go package referenced the tree; Go only reads `LANGFUSE_*` settings. No runtime change.
- `make check` passed, including 8/8 deterministic EvalOps cases. The CodeScene MCP safeguard was not available in this session; the change is index removal plus Markdown, so no code-health score is claimed.

## Root documentation archive (2026-12-11)

- Moved pre-Go root documents with `git mv`: `refactor.md`, `organize.md`, `deep-research-report.md`, and `audits/` now live in `docs/archive/`, each Markdown file opening with a one-line historical notice. Moved `use-case.md` to `docs/use-cases.md` and the tracked brand drafts from `designs/` to `docs/design/`. No content beyond the notices changed; no product behavior changed.
- Linked use cases, design drafts, and the archive from `docs/README.md`. Repointed the refactoring link in `migration/checkpoints/checkpoint.md` to `docs/archive/refactor.md`; no other active document linked the moved paths. The dated `docs/audits/2026-09-26-code-health.csv` snapshot and the archived files keep their original path mentions as historical records.
- `Plan.md`, `todo.md`, and `migration/` are handled by separate record-keeping work and were not edited here.

## Single backlog and frozen roadmap (2026-12-11)

- Reduced the required status records from four to two. `AGENT.md` now names `todo.md` as the single current backlog and `docs/implementation-log.md` as the history; contributors no longer update `Plan.md` or `migration/checkpoints/checkpoint.md`. Updated the domain module layout skill, the docs index, the memory improvements status note, and the log/backlog headers to match.
- Moved `Plan.md` to `docs/archive/Plan.md` and `migration/` to `docs/archive/migration/` with `git mv`, added a frozen-record header to the roadmap and the checkpoint summary, and fixed relative links in the moved files. Numbered checkpoint files are unchanged.
- Of the five open roadmap checkboxes, one (agent status dashboard) was already in `todo.md`. Browser CLI login/profiles and native OAuth review, both named as next steps in existing backlog notes and the remote onboarding plan, moved to a new `todo.md` section. Client-only macOS distribution (client 0.1.0 and Homebrew formula already published) and reuse of skill workflows for other agent formats (no other live reference) stay only in the archive, where each open checkbox is annotated with its disposition.
- No product behavior changed. Earlier log entries are kept as written and still name the old paths.

## macOS CLI CI: pin pgvector source to a commit (2026-12-11)

- Addresses the Sourcery finding on #15: `.github/workflows/cli-macos.yml` cloned pgvector by the mutable tag `v0.8.7`, so a retagged upstream could run unreviewed build code on the runner.
- The step now fetches commit `f37c13f68b57d2c3472b2214fbcff699d6d34876` by SHA (`PGVECTOR_SHA`), checks it out detached, and fails if `HEAD` differs from the pinned SHA. The SHA is what `refs/tags/v0.8.7` points to in pgvector/pgvector (a lightweight tag: `git ls-remote` shows no peeled `^{}` entry, and the GitHub refs API reports object type `commit`).
- No runtime code changed. CodeScene MCP safeguard not run (YAML/Markdown only; no MCP access in this session).

## CI exercises the shipped server image (2026-12-11)

- Dev Compose `api` now builds `deploy/team/Dockerfile` (`continuwitty serve` with the embedded web UI, uid 10001) with the team deployment's read-only root filesystem, `no-new-privileges`, and dropped capabilities. Runtime files moved from the `./data` bind mount to the `appdata` named volume so the non-root user can write them on Linux hosts.
- The `acceptance` and `release-smoke` profiles no longer start the Vite `web` container: acceptance tests drive the UI embedded in the `api` image (`WEB_BASE_URL=http://api:8000`), and release smoke checks that `/` returns the embedded UI. The Vite container remains in the `dev` profile for `make stack-up`.
- `make api` (and therefore `make dev`) runs `go run ./cmd/continuwitty serve --data-dir data --web-dir web/dist` against the Compose database, building `web/dist` when missing. Removed the legacy `cmd/api` entrypoint and the root amd64-only, root-user `Dockerfile`.
- Re-enabled the `release-smoke` CI job. History shows no technical reason for disabling it: 3be1945 removed it during a CI trim while backend checks were failing and 0808f91 restored it as disabled; it never ran to completion in CI. The secret-dependent live-provider job stays disabled.
- Validation: `make check` passed (8/8 EvalOps); `make acceptance-test-mock-docker` passed 32/32 against the team image; `make release-smoke-docker` passed; `make api` served `/healthz`, `/api/v1/version`, and the UI against the Compose database; `docker compose config` valid. Local runs used a separate Compose project and non-default host ports.
- CodeScene CLI staged delta: no issues found (the only Go change is deleting `cmd/api/main.go`).
- Review follow-up: `deploy/team/Dockerfile` accepts optional `VITE_*` build args (unset by default, so the shipped bundle is unchanged) and Compose forwards them, so `make acceptance-test-sessions-docker` and live-provider runs can build the session/model variant they need. Reset targets also remove `data/checkpoints.sqlite`, the name `continuwitty serve` uses; `.env.example` points `ACCEPTANCE_WEB_BASE_URL` at the embedded UI. `make acceptance-bddgen`, `make acceptance-typecheck`, and `make acceptance-test-docker` (38/38) passed. `make acceptance-test-sessions-docker`: 27 passed, 1 failed (`Admin creates an MCP token with project and tool restrictions`, waiting for "Connect an agent"); the same scenario fails identically on main with the Vite container, so it is pre-existing.

## Postgres integration test gate (2026-12-11)

- Postgres-backed repository tests now carry the `integration` build tag: `invitation_integration_test.go` and the two DB tests split out of `user_management_test.go` into `user_management_integration_test.go` (the pure policy test stays untagged). A missing `CONTINUWITTY_INVITATION_TEST_DATABASE_URL` now fails these tests instead of skipping.
- `make test-unit`, `make test`, and `make check` stay DB-free. `make lint` vets with `-tags integration` so tagged files still compile-check. `make test-integration` runs `scripts/test-integration.sh`: it uses the URL when set, otherwise starts a disposable `pgvector/pgvector:pg16` container on a random loopback port and removes it on exit, runs only the tagged tests verbosely, and fails on any skip or if nothing ran. CI adds a Go Integration Tests job with a pgvector service container.
- Validation: local `make test-integration` with Docker ran and passed 5 tests (5 subtests); the container was removed. Missing URL and unreachable URL both fail. `make check` passed (8/8 EvalOps, ~11.5 s). actionlint reports only the two pre-existing constant-false conditions.
- CodeScene: CLI staged delta reported no issues; the three touched test files score 10.0. MCP safeguard was not available in this session.
- Review follow-up: `docs/testing-guide.md`, `docs/team-access.md`, and the `make test` help text now describe the tagged split, the disposable-database requirement, and CI provisioning; direct `go test` examples include `-tags integration`.

## Dependency and secret scanning in CI (2026-12-12)

- New `.github/workflows/security.yml` (separate from `ci.yml`) with three jobs: Go Vulnerability Report (`govulncheck ./...`, pinned v1.7.0, the newest release that builds with the `go 1.25.0` toolchain), Web Dependency Audit (`npm audit --omit=dev` in `web/`), and Secret Scan (gitleaks 8.30.1, checksum-verified, over the pull request's `base..head` commits or the pushed range on `main`, not full history).
- JS dependencies use `npm audit` rather than Dependabot: it runs on each pull request from the lockfile without repository settings, and `--omit=dev` limits it to packages shipped in the embedded UI. `acceptance-tests/` is test tooling and is not audited.
- govulncheck is report-only (warning plus job summary) and npm audit blocks only on critical advisories, because main currently has findings: govulncheck with Go 1.25.0 reports 61 reachable vulnerabilities (stdlib, go-chi/chi, go-jose, pgx, x/text); npm audit reports 5 high and 1 moderate in `web/`. Follow-ups are in `todo.md`.
- Bumped indirect `github.com/go-jose/go-jose/v4` from v4.1.3 to v4.1.6 (patch release; clears the 4 reachable go-jose findings, leaving 57). The other module fixes are minor-version upgrades and are left to follow-up.
- `.gitleaksignore` holds two commit-bound fingerprints (commit `9233c552`, `internal/api/session_users_test.go` lines 182 and 319, rule `generic-api-key`). Both values were checked without printing them: the same 13-character test password in admin create-user request bodies sent to stubbed httptest handlers, found elsewhere only in `web/src/components/LoginView.test.tsx`. Any new occurrence in another commit is still reported.
- Review follow-up: govulncheck is installed and run as a binary, because `go run` turns its exit status 3 into 1. The secret scan reads `.gitleaks.toml` and `.gitleaksignore` from the target branch (PR base, or the previous `main` tip), ignores `gitleaks:allow` comments, and scans the whole pushed history when a push creates the branch. npm audit runs once and gates on that run's status. The workflow file itself still comes from the pull request (inherent to `pull_request`; `pull_request_target` would run untrusted code with write access), so workflow changes need human review.
- No SECURITY.md: no reporting route exists yet.
- Validation: `make check` passed (8/8 EvalOps); `go build ./...` and `go mod verify` with Go 1.25.0; actionlint clean on `security.yml`; local gitleaks finds nothing in this change, and with `.gitleaksignore` it no longer reports the fixture commit (it reports 2 without it). CodeScene MCP safeguard not available in this session; the only Go-side change is a `go.mod` patch bump, so no code-health score is claimed.

## Pin Node 22 across tooling (2026-12-12)

- Added a root `.nvmrc` (`22`) and an `engines.node` range of `>=22.12 <23` in `web/package.json` (mirrored in the lockfile root entry), matching the Node prerequisite in `CONTRIBUTING.md`, which now names both pins.
- Both `actions/setup-node` steps now use `node-version-file: .nvmrc`: the `Web Unit Tests` job in `ci.yml` moves from Node 20 to Node 22, and the `native-cli` job in `cli-macos.yml` keeps Node 22 but reads it from the file.
- Dockerfiles checked for consistency: `web/Dockerfile` and the `deploy/team/Dockerfile` web stage already use `node:22-alpine` and are unchanged. `acceptance-tests/Dockerfile` uses the Playwright image, whose bundled Node is pinned by the Playwright release rather than this file, and is left as is. No dependencies changed.
- Validation: `make check` passed (8/8 EvalOps); `make web-check` passed under local Node 22.20.0 after `npm ci`. CodeScene MCP safeguard not run (YAML/JSON/Markdown only; no MCP access in this session).
- Review follow-up: `docs/local-cli.md` no longer lists Node 20.19+ for source builds; it now requires Node 22.12+ within the 22.x line, matching `engines`. `.nvmrc` stays at `22` rather than `22.12`, because nvm and `actions/setup-node` read `22.12` as the 22.12.x patch line and would hold CI on an old patch. `CONTRIBUTING.md` instead tells contributors whose newest installed Node 22 is older than 22.12 to run `nvm install`. Docs only; `make check` re-run.
- After merging main: the `npm-audit` (Web Dependency Audit) setup-node step in the new `security.yml` also moved from `node-version: "20"` to `node-version-file: .nvmrc`, so every workflow reads the same pin.
