# Engram Vault - Todo Tracker

> The single current backlog. Completed work is recorded in [docs/implementation-log.md](docs/implementation-log.md).
> The former roadmap and milestone checkpoints are frozen in [docs/archive/Plan.md](docs/archive/Plan.md) and [docs/archive/migration/](docs/archive/migration/checkpoints/checkpoint.md).

---

## Agent workflow maintenance

- [x] Correct stale contract/test references and duplicate backend check instructions.
- [x] Make Sentinel audit-first with explicit repair approval and evidence-scoped reporting.
- [x] Verify installed Codex, Claude Code, and Copilot CLI discovery; document tested scope and root-startup requirement in `docs/agent-discovery.md`.
- [x] Add deterministic instruction integrity checks and align backend/frontend CI gates; document disabled and optional coverage.

## Repository organization follow-up

- [x] Simplify README onboarding, add contributor setup and a task-based docs index, and correct Node prerequisites.
- [x] Consolidate duplicated progress records after updating the contributor contract: `todo.md` is the backlog, `docs/implementation-log.md` is history, and `Plan.md`/`migration/` are frozen in `docs/archive/`.
- [ ] Add deployment configuration checks to CI and validate backup/restore on an isolated server.

## Security scanning follow-up

- [ ] Move the Go toolchain off Go 1.25 (`go.mod`, `deploy/team/Dockerfile`): govulncheck reports reachable standard-library vulnerabilities whose fixes exist only in Go 1.26 patch releases.
- [ ] Upgrade `github.com/go-chi/chi/v5` (v5.3.0), `github.com/jackc/pgx/v5` (v5.9.2), and `golang.org/x/text` (v0.41.0) for reachable govulncheck findings, then make the Go Vulnerability Report job blocking.
- [ ] Clear `npm audit --omit=dev` findings in `web/` (high: react-router/react-router-dom, nanoid, postcss, source-map-js; moderate: styled-components), then raise the audit level from critical to high.
- [ ] Add SECURITY.md once a real vulnerability reporting route exists.

## Local CLI follow-up

- [x] One binary starts the API and serves the embedded web UI.
- [x] Stdio MCP bridge shares backend memory across client processes.
- [x] Native macOS Postgres lifecycle through Homebrew dependencies.
- [x] Published Homebrew tap and verified source installation.
- [ ] Versioned binary releases and prebuilt bottles.
- [x] Client configuration commands with secret-file references and previews.
- [ ] Agent task claims, leases, and handoffs.

## Remote client follow-up

Carried over from the archived roadmap; details in the [remote onboarding plan](docs/remote-onboarding-plan.md).

- [ ] Browser CLI login: single-use pairing, Keychain-backed device credentials, named server profiles, and native-client compatibility validation.
- [ ] Native OAuth connector compatibility/security review and tests before enabling.

## Immediate (Current Sprint)

- [x] Phase 31 closeout: update `AGENT.md` + skills with final project-default/soft-delete/collection invariants and MCP organization contracts
- [x] Phase 31 closeout: run/record full acceptance mock execution (`make acceptance-test-mock`) with new admin-memory scenarios
- [x] Phase 18 follow-up: add explicit consolidation merge/grouping event semantics in timeline rendering
- [x] Phase 16 deferred: CLI smoke utility (`engram-cli mcp-call`)

## Near-Term (Next Phases)

- [x] Phase 33: portable export/import stash workflow (project + collections + engrams) with owner/admin authorization and round-trip tests
- [x] Phase 34: security audit remediation program (critical defaults, auth/session hardening, MCP/OAuth protections)
- [x] Phase 19: implement project membership and scoped sharing/revocation flows with audit trails
- [x] Phase 20: production security closeout (OIDC rollout hardening + centralized audit sink + auth abuse-path tests)
- [x] Phase 21: observability and reliability (request telemetry/metrics, stream/provider health categories, lifecycle tracing hooks, provider fallback/circuit strategy)
- [x] Phase 22: release automation and deployment profiles (CI staged gates + compose profiles + versioned release checklist/runbook)
- [x] Phase 23: EvalOps and prompt/policy governance

## Future (Post Phase 23)

- [x] Phase 24: engram graph foundations (link schema + repository)
- [x] Phase 25: link APIs, MCP tools, and suggestion pipeline
- [x] Phase 26: graph-aware context assembly (configurable recall depth)
- [x] Phase 27: traceability UX and link management UI
- [x] Phase 28: temporal dynamics, graph quality, and analytics
- [x] Phase 32: ContinuWitty query prefix (`cw>`) + federated linked engram recall

## Documentation Debt

- [x] Keep `migration/checkpoints/checkpoint.md` updated after each phase completion (superseded 2026-12-11: checkpoints are frozen in `docs/archive/migration/`)
- [x] Keep `AGENT.md` aligned with architecture changes
- [x] Update skills docs when domain behavior changes
- [x] Keep `docs/api-reference.md` current when API surface changes
- [x] Keep `docs/mcp-guide.md` current when MCP tools change

## Technical Debt

- [x] Production security hardening follow-up (OIDC provider rollout validation + centralized audit sink integration)
- [x] Expand auth abuse-path tests (OIDC callback replay after pending-state consumption)
- [x] Swap local deterministic embeddings for a real embedding model (OpenAI provider path with optional local fallback)
- [x] Cross-provider engram reuse validation (same stored engram with different LLM providers)
- [x] Remove unused Go code and gate `unused` + `staticcheck` via golangci-lint in `make lint` and CI.
- [ ] Triage the existing errcheck (58) and gosec (94) findings listed by `make lint-report`, then make those linters blocking.

## macOS menu bar and collaboration

Execution checklist: [macOS menu bar plan](docs/macos-menubar-plan.md).

- [ ] 1. Native companion: capture/search/service controls, shortcuts, and pinned context implemented; native UI inspection passed; full accessibility/hotkey/login validation remains.
- [ ] 2. Agent discovery, preview/apply setup, and Claude Desktop configuration implemented; scoped token creation UI implemented; MCP protocol verification implemented; bulk setup, repair/remove, and observing client connections remain.
- [ ] 3. Portable handoffs, private drafts, and import/export.
- [ ] 4. Shared team workspaces, invitations, inbox, and permissions.
- [ ] 5. Coordination, richer capture, and signed releases.

- [x] UX audit: installation, sign-in, first-run guidance, native search/capture, and scoped token setup.
- [ ] Follow through on [prioritized UX improvements](docs/ux-audit-2026-09-26.md#follow-up-order).

- [x] Read-only MCP verification from CLI and native agent setup; document private-source Homebrew access.

- [x] Native scoped and global read/write token creation with expiry choices up to 365 days.

- [ ] Agent status dashboard: follow [ordered diagnostics/presence plan](docs/agent-status-menubar-plan.md), starting with detailed MCP test results.

- [x] Agent status increment 1: detailed MCP test reports and native retry/copy window. Inventory and live presence remain next.

- [x] Read-only user-level agent setup inventory and menu status window. Persistent drift baseline, repair, and live presence remain planned.

## Agent hover menu (2026-09-26)

- Implemented Connect agents → agent → setup, installation, latest MCP test, and live-activity status.
- Verify MCP connection opens diagnostics directly using the saved agent endpoint/token; no setup window or token picker.
- Added `integrate verify --agent CLIENT`; supported registrations are read without executing configured commands. Explicit URL/token overrides are rejected.
- Configured and test-passed states remain distinct from live agent activity (not yet observed).
- Validation: `make check` (including saved-credential handshake, missing configuration, override conflicts), 10 native checks, native release build passed. CodeScene MCP safeguard passed with no findings.

## Memory-first web workspace (2026-09-26)

- Completed the audit and implementation plan in `docs/web-ui-simplification-plan.md`.
- Default workspace now provides separate Memories, Documents, Projects, Transfer, Access tokens, and System health pages. Session navigation, conversation creation, chat/pin controls, and direct session URLs are hidden. Existing session data/APIs remain available; `VITE_ENABLE_SESSIONS=true` restores the old workbench on rebuild.
- Added project-wide memory search, paginated recent cards, full-context reader/copy, private memory creation, and focused document ingestion. Failed saves keep drafts; in-app navigation and browser close warn on unsaved memories.
- Replaced glowing teal surfaces and rounded display fonts with neutral light/dark palettes, restrained green accents, system typography, visible focus, and responsive layouts.
- First validation: 155 frontend tests and production build passed; backend checks and 8 evals passed. Desktop light/dark and 390px mobile views inspected using disposable data. CodeScene passed after extracting page state and routing helpers. Acceptance hardening is recorded below.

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

## Hosted onboarding (2026-09-28)

- Implemented Home dashboard, focused personal token creation/list/revocation, remote-agent setup guide, and bearer-only browser credential verification.
- Validation passed: backend and 8/8 evals, 231 frontend tests/build, acceptance generation/typecheck, 37 Docker scenarios, desktop/mobile theme review, and CodeScene safeguard.
- Remaining: client-only macOS distribution, browser CLI login/profiles, native-client compatibility matrix, and native OAuth compatibility.
- Specification and phase checklist: docs/remote-onboarding-plan.md.

## Claude Code skill

- Completed the standalone skill and browser download path; backend/evals, 232 frontend tests, 38 Docker scenarios, eight Claude behavioral cases with targeted refinements, and CodeScene passed.
- Keep automatic hooks/background capture out of v1. Installer/profile/OAuth roadmap remains separate.

## Remote client edition (2026-09-29)

- Completed client build and existing-token import; backend/evals, client race/dependency checks, native smoke, cross-builds, and CodeScene passed.
- Public client/Homebrew distribution completed; next: browser login and named profiles.

## Public Homebrew client

- Client 0.1.0 published and Homebrew install/test passed alongside the healthy host. Resume browser login/profiles next.
