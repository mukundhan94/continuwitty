# Agent status and MCP diagnostics — implementation plan

Status: increment 1 and read-only user-level inventory implemented, 2026-09-26. Persistent registry, drift/import, and presence remain planned.

## Product outcome

From the menu bar, answer: Is the server reachable? Which agents are configured?
Which bridges are currently reachable? Which agents actually used MCP? What failed,
and what can I do next? Keep Open Web UI prominent and put detailed activity in a
separate Agents & status window.

## Current evidence and limitations

- MenuDelegate polls localhost /healthz every ten seconds and shows only server status.
- integrate list detects installations, not registered MCP configuration or activity.
- integrate verify exercises initialization and tools/list. It returns tool_count,
  protocol_verified, client_observed=false, and a generic message. AgentsWindow
  decodes only message; the UI discards the count and offers no step breakdown.
- Token summaries expose last_used_at, expiry, scope, and project/tool restrictions.
  Last-used includes diagnostic requests; it is not evidence of a live agent.
- The stdio bridge forwards individual HTTP requests; there is no existing durable
  session/presence registry. An installed/running client process alone proves nothing
  about its MCP connection. Client-reported names are labels, not authentication.

## Proposed menu and window

Illustrative display only; counts and timing below are not current observations:

    Continuwitty · Server ready
    Agents · 2 bridges live · 1 needs attention
      Codex           Live · last tool call 12s ago
      Claude Desktop  Configured · not yet observed
      Copilot CLI     Token expired
    Agents & status…
    Connect an agent…
    Open Web UI
    Search memories… / Recent memories… / Pinned context…
    Start / Stop / Restart server

Use symbols plus text, never color alone. Show stale data and last refresh time;
server offline must not leave a cached green live badge. A busy agent is not an error.
Do not restart a foreground server as though Homebrew owns it; show service ownership.

Agents & status has one row per configured integration, expandable into multiple
bridge instances. This supports two Codex sessions, different projects/tokens, and
remote endpoints. Columns: agent, setup state, connection evidence, last activity,
access (global/project and read/write), token expiry, endpoint. Never show secrets.
Unknown/unattributed activity gets its own row rather than an invented agent name.

The current “Codex · Detected” label is the central UX issue: it answers whether
software exists, not whether MCP works. Keep installation discovery as secondary
setup information. The primary row should say, for example, “Codex · Configured ·
Not yet observed”, or “Codex · Live bridge · Last successful tool call 12s ago”.
Do not simply rename Detected to Connected without collecting connection evidence.

Selecting a row shows evidence timestamps and these actions:
- Test connection, show safe diagnostics, and copy a redacted diagnostic report.
- Open setup instructions for that client and reveal its configuration location.
- Preview repair, disconnect registration, or rotate/revoke token as distinct actions.
  Disconnecting one registration must not silently revoke a shared token.
- Open Web UI for detailed memories, permissions, and token management.

## Truthful state model

Keep separate axes rather than one overloaded connected flag:

| Axis | States | Evidence |
| --- | --- | --- |
| Installation | detected / not found / unknown | executable or app discovery |
| Registration | configured / missing / drifted / unreadable / uninspected | current client config, compared with intended registration |
| Protocol test | passed / failed / never tested / stale | timestamped explicit test for this endpoint and token |
| Presence | live bridge / no live bridge / unknown | authenticated, unexpired bridge lease |
| Activity | in flight / recently used / idle / never observed | real MCP requests and their completion |
| Credential | active / expiring / expired / revoked / unknown | authorized token metadata, not a guessed auth error |

“Live bridge” means a verified initialized bridge with a recent lease renewal. It
does not claim the model is generating or the client UI has approved every tool.
“Recently used” records an actual tool call; “idle” is normal. An external HTTP
client without a lease has “last observed” timestamps, never inferred live status.

Proposed defaults: heartbeat every 15 seconds while the bridge is initialized,
lease expires after 45 seconds. A successfully sent shutdown/EOF ends the lease;
crash, sleep, network loss, or failed shutdown ages it out. Server restart changes
a boot identifier and invalidates old leases. Show unknown/stale when status cannot
be fetched. Use a clock abstraction in tests; thresholds are product defaults,
not guarantees that a process died at an exact instant.

## More useful connection test

Replace the generic sentence with a step-by-step result panel, for example:

    Server reachable                 Passed · 24 ms
    Token file readable/private       Passed
    Token accepted                    Passed
    MCP initialized                   Passed · protocol version
    Tools discovered                  Passed · N advertised tools
    Client configuration              Matches / drifted / not inspected
    Observed agent activity           Last tool call … / not yet observed

Record overall duration, checked time, safe endpoint, application version, and the
first failed step. Mark subsequent steps skipped instead of suggesting they passed.
Show scope/projects/expiry only when authoritative metadata is available through
an owner-authenticated channel; otherwise say unknown. Advertised tools are not
proof that every tool is permitted by token scope or project policy.

Use structured error codes and safe guidance: server unavailable → start/check URL;
missing token file → choose a file; insecure mode → show required file permissions;
authentication rejected → inspect expiry/revocation, do not invent a precise reason;
HTTP 429 → retry after delay; timeout → retry/check endpoint; protocol mismatch →
update compatible components; config drift → preview repair. Never echo backend
bodies, tokens, authorization headers, prompts, tool arguments, or memory content.

Tests must remain read-only by default. Optional end-to-end proof: “Watch for agent
activity” displays a client prompt to invoke a harmless read tool, waits for a real
observed request, and reports its timestamp. It never sends messages to an agent
automatically, and it must not silently create/delete test memories. Per-tool access
checks, if later added, must use central authorization policy without executing writes.

## Data and architecture

1. Local integration registry stores a random integration ID, client label, endpoint,
   token ID/path, intended config fingerprint, and registration time in owner-only
   local state. Read adapters inspect actual config and retain other settings. No
   secrets or whole client config snapshots in status output. Missing/broken adapters
   report uninspected rather than configured. Existing manual setups are importable
   after inspection; read-only discovery never rewrites them.
2. Bridge startup carries integration ID and a new random instance ID. The server
   associates these with the authenticated owner/token and its own accepted session
   record. An integration ID or initialize clientInfo never grants permissions.
   Shared credentials give ambiguous attribution: label that fact and recommend
   separate tokens, without silently rotating existing tokens.
3. Add bounded presence state for active instances and coalesced durable activity
   summaries through a focused Go service/repository. Record authenticated MCP
   method/tool name, timestamps, outcome category, and latency, without payloads.
   Label diagnostic sessions separately. Verification, heartbeat, and UI polling
   must not advance last-agent-activity timestamps or inflate live-agent counts.
4. Heartbeats require normal token validity and ownership checks. Keep their cadence,
   rate limits, and write frequency separate from tool execution. Never weaken scope
   policy or public probe behavior to provide status. Revocation invalidates presence.
5. Expose status through an authenticated owner-scoped API and `integrate status
   [--json]`; other users cannot enumerate tokens/integrations. Native UI uses the
   CLI/API boundary, with bounded asynchronous polling, no direct database reads.
   Local managed credentials remain the admin channel; remote status requires
   separately authorized credentials. Do not grant a global token merely to view status.
6. Proposed retention: active leases in bounded memory, last-seen summaries for seven
   days with a configurable cap; no unbounded event stream. Document reset behavior.
   Schema changes are additive and idempotent. Status ingestion failure must not
   block otherwise authorized MCP tools; expose monitoring degradation separately.

## Ordered implementation and acceptance gates

### 1. Rich diagnostics (first increment)
- [x] Structured per-step results, durations, safe errors, skipped steps, and --help.
- [x] Native result panel, tool count, checked time, retry, copy safe report.
- [x] Preserve existing JSON success fields; define explicit --json failure output.
- [x] Tests for offline, invalid/missing token, timeout, auth failure, malformed
      protocol, zero tools, redaction, and no tool writes. Verify native layout.

### 2. Integration inventory
- [x] Read-only user-level adapters, registration labels, status CLI, native status window.
- [x] Isolated actual Codex/Claude Code/Copilot writer-to-reader checks; JSON/Desktop fixtures.
- [ ] Persistent baseline and multi-instance inventory; current view has one row per supported client.
- [ ] Private registry, read adapters, drift detection, legacy/manual import preview.
- [ ] Status CLI and per-agent native rows; support duplicate instances/registrations.
- [ ] Tests with isolated client homes; verify real CLI formats before implementing
      each adapter. Never modify the user's live client configs during tests.

### 3. Authenticated presence and activity
- [ ] Bridge lifecycle, leases, server boot identity, owner-scoped status endpoint.
- [ ] Separate diagnostic traffic from actual requests and aggregate tool outcomes.
- [ ] Tests for crash/EOF, timeout, sleep/resume, restart, expired/revoked token,
      concurrent instances, shared-token ambiguity, cross-user isolation, bounded
      storage, rate limits, and monitoring outage without tool failure.

### 4. Menu bar dashboard
- [ ] Summary counts, per-agent rows, detail window, refresh time, offline/stale states.
- [ ] Show action-required errors without notifying on ordinary idle transitions.
- [ ] Test keyboard/VoiceOver, narrow window, long labels, high agent counts,
      asynchronous refresh ordering, server switching, and low background CPU.

### 5. Repair and operational polish
- [ ] Preview repair/disconnect with config backups and preservation tests.
- [ ] Optional expiring-token notifications (7 days/1 day), deduplicated; user controlled.
- [ ] Watch-for-activity flow and safe diagnostic export, tested with real clients.
- [ ] Homebrew installed-build validation and update/restart guidance.

Each increment updates the implementation log/checkpoint and gets its own commit.
Run make check; native tests/build for native changes; auth/MCP acceptance suite for
presence/token changes; web-check if web surfaces change; CodeScene before commits.

## Later ideas, deliberately outside the first increment

- Per-agent recent read/write counts and latency, with no stored conversation content.
- Agent handoff receipts: context saved, context retrieved, acknowledged by another agent.
- Project-filtered activity and token renewal from a selected row.
- Exportable troubleshooting bundle with explicit preview and secret redaction.
- CLI/server/menu version mismatch detection after brew upgrade.
- Optional quiet notifications for repeated failures or expiry, never every request.

Open design choices can be settled during each increment: exact presence refresh
cadence, activity retention settings, and which adapters can reliably inspect configs.
The first deliverable is useful diagnostics; it must not claim live presence until
the authenticated observation work exists.

### Direct agent verification from the menu bar

Hover **Connect agents**, then an agent, to see installation, user-level configuration, and the latest session-local MCP test result with its time. Choose **Verify MCP connection…** to open the detailed report immediately. Missing or unsupported registration produces a configuration failure with guidance. **Set up agents…** remains available in the parent menu. Inventory refreshes asynchronously when the menu opens; a failed refresh marks displayed information as potentially outdated.

`continuwitty integrate verify --agent codex --json` reads the saved user-level registration and tests its endpoint/token through this CLI's bridge. Supports the same five clients as `integrate status`. Cannot combine `--agent` with `--url` or `--token-file`. No configured command is executed and no settings are changed. A passing diagnostic is not proof of an active agent session; live presence remains pending.
