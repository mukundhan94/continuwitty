# macOS menu bar implementation plan

Implement in dependency order. Check off work only after its tests pass; keep
partial milestones explicit. CLI, native app, and web UI use one API/database.

## 1. Native companion and quick access
- [x] Native accessory app, status menu, open web workspace, and quit without stopping server.
- [x] Existing Homebrew service start/stop/restart; no second database owner.
- [x] Explicit clipboard capture, editable title/body, project selection, private-by-default save.
- [x] Search and recent engrams with preview/copy.
- [x] Launch-at-login option and actionable offline/error states implemented.
- [ ] Manually verify login registration on a signed/distributed app.
- [x] Source app bundle build, CLI launcher, Homebrew packaging, help, and macOS CI.
- [x] Go API-boundary tests, native model/process checks, native build, real DB smoke.
- [x] Native UI inspection: setup, token defaults, memory tabs, and unsaved-draft protection.
- [ ] Full VoiceOver, small-screen, and signed login-item validation.
- [x] Global search/capture shortcuts with conflict reporting and disable toggle.
- [x] Local pinned references with fresh API retrieval, unpin, and unavailable states.
- [ ] Manually verify global shortcut delivery in another foreground app.

## 2. Connect agents
- [x] Detect Codex, Claude Code, Claude Desktop, Copilot CLI, and VS Code.
- [x] Menu bar client selector, token-file chooser, setup preview, and apply action.
- [x] Create individual project-scoped, expiring tokens from the native setup window.
- [ ] Bulk connection with per-client plans, outcomes, and rollback.
- [ ] Preview, preserve existing settings, repair, disconnect, and rollback.
- [x] Claude Desktop config adapter with conflict checks, private backup, and atomic write.
- [ ] Optional MCPB distribution.
- [ ] Distinguish configured, protocol verified, and observed-in-client status.
- [ ] Integration fixture tests, token rollback tests, and isolated real-client verification.

## 3. Portable handoffs
- [ ] Handoff templates: objective, decisions, sources, open questions, next action.
- [ ] Select memories/collections, preview exact exported contents.
- [ ] Private draft with intended recipient and optional reminder; saving never sends.
- [ ] Versioned portable bundle, export via macOS share sheet, import preview/conflict handling.
- [ ] Explain snapshot copies cannot be revoked; omit credentials and private unrelated data.
- [ ] Round-trip, malformed bundle, permissions, and UI tests.

## 4. Shared team workspaces
- [ ] Explicit remote workspace connection; retain local private memories.
- [ ] Individual identities, invitations, recipient/group permissions, and revocation.
- [ ] Share selected context, inbox, acknowledgements, and audit trail.
- [ ] Sync revisions, offline queues, deduplication, and conflict review.
- [ ] Multi-user authorization and multi-instance end-to-end tests.

## 5. Coordination and richer capture
- [ ] Agent task claims/leases and explicit handoff queues.
- [ ] Provenance/activity and stale/conflicting memory review.
- [ ] Browser/share extension capture, optional OCR and voice capture.
- [ ] Onboarding packs and reusable project context collections.
- [ ] Signed/notarized release artifacts and versioned Homebrew cask.

## Constraints

Use the existing Go service for domain operations; no direct database access from
Swift. GUI operations run asynchronously. Keep secrets out of arguments/logs and
scope each client independently. Client trust prompts remain under client control.
Localhost links are never represented as cross-machine sharing. The menu bar is
for short workflows; detailed editing/admin stays in the web workspace.

Signing/notarization needs an Apple Developer signing identity and release
credentials; source-built local bundles can be tested before those are available.

UX findings and follow-up priorities: [2026-09-26 audit](ux-audit-2026-09-26.md).

## Agent status and diagnostics refinement

See [the detailed status plan](agent-status-menubar-plan.md). Implement rich test
results, integration inventory, authenticated presence/activity, then the menu bar
dashboard and repair actions in that order. These are planned, not yet complete.

### Direct agent verification from the menu bar

Hover **Connect agents**, then an agent, to see installation, user-level configuration, and the latest session-local MCP test result with its time. Choose **Verify MCP connection…** to open the detailed report immediately. Missing or unsupported registration produces a configuration failure with guidance. **Set up agents…** remains available in the parent menu. Inventory refreshes asynchronously when the menu opens; a failed refresh marks displayed information as potentially outdated.

`continuwitty integrate verify --agent codex --json` reads the saved user-level registration and tests its endpoint/token through this CLI's bridge. Supports the same five clients as `integrate status`. Cannot combine `--agent` with `--url` or `--token-file`. No configured command is executed and no settings are changed. A passing diagnostic is not proof of an active agent session; live presence remains pending.
