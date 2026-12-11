# Engram Architecture Playbook

This guide explains why Engram matters, how the system works end-to-end, and how to run multi-model memory continuity workflows across OpenAI, Anthropic, and Bedrock.

## Why This Matters

### Layer A: Newcomer Narrative

Most AI chats end with valuable context trapped in one session. Engram solves that by turning useful outcomes into durable memory units (engrams) that can be reused across sessions and even across providers.

If one model gives you a strong draft, another can critique it, and a third can produce a final synthesis without losing context. That is the core advantage: continuity with provenance.

### Layer B: Technical Deep Dive

What this means for you.

Engram persists chat outcomes as structured records with metadata (`project_id`, tags, keywords), access controls (`visibility_scope`, `owner_user_id`), and retrieval context. Runtime response metadata (`used_engram_ids`, `used_document_chunk_ids`, source references) lets you audit what prior memory influenced a response.

## The Core Idea in 90 Seconds

### Layer A: Newcomer Narrative

1. Start a chat session with any provider/model.
2. Ask questions and capture useful outcomes.
3. Save that outcome as an engram.
4. In a new session (same or different provider), pin/query that engram.
5. Continue analysis with historical context carried forward.

### Layer B: Technical Deep Dive

What this means for you.

Continuity is composed from:

- persisted chat transcript (`chat_messages`)
- explicit pinning (`session_pinned_engrams`)
- retrieval for supporting context
- context assembly in chat service
- provider-agnostic generation via adapter registry

## System Architecture (Visual)

### Layer A: Newcomer Narrative

At a high level, UI/API/MCP call into one continuity pipeline that stores memory in Postgres + pgvector and serves context back to any model.

### Layer B: Technical Deep Dive

What this means for you.

The same domain services back both REST and MCP transport surfaces, so behavior and authorization remain consistent regardless of client path.

```mermaid
graph LR
    U["User"] --> UI["Web UI"]
    A["Agent Client"] --> MCP["MCP SSE Endpoint\nPOST /api/v1/mcp/stream"]

    UI -->|"REST"| API["Go API Routes"]
    API --> CHAT["Chat Service"]
    MCP --> CHAT

    CHAT --> PR["Provider Registry"]
    PR --> OP["OpenAI Adapter"]
    PR --> AN["Anthropic Adapter"]
    PR --> BR["Bedrock Adapter"]

    CHAT --> REPO["Repository Layer"]
    REPO --> DB["Postgres + pgvector"]

    DB --> E["engrams"]
    DB --> CS["chat_sessions"]
    DB --> CM["chat_messages"]
    DB --> SP["session_pinned_engrams"]
    DB --> SRC["sources"]
```

## How Calls Are Made

### Layer A: Newcomer Narrative

You can drive Engram through:

1. REST API (direct backend calls)
2. MCP JSON-RPC over SSE (agent/tool calls)
3. UI actions (buttons mapped to backend routes)

### Layer B: Technical Deep Dive

What this means for you.

The three call surfaces are behavior-aligned. You can pick the client path that fits your workflow without changing continuity semantics.

### 1) REST Call Surface

**Key route examples**

- `POST /api/v1/chat/sessions`
- `POST /api/v1/chat/sessions/{session_id}/messages`
- `POST /api/v1/chat/sessions/{session_id}/messages/stream`
- `POST /api/v1/chat/sessions/{session_id}/save-engram`
- `POST /api/v1/chat/sessions/{session_id}/continue`
- `POST /api/v1/ingestion/text`
- `POST /api/v1/ingestion/file`
- `POST /api/v1/ingestion/query/blended`

**Input fields (typical)**

- session create: `project_id`, `title`, `provider`, `model`, `visibility_scope`
- send message: `content_text`
- save engram: `title`, `abstract`, `tags`, `keywords`, `visibility_scope`
- continue: `title`, optional overrides
- ingest text: `project_id`, `title`, `text`, `visibility_scope`
- ingest file: `project_id`, `file`, optional `title`, `visibility_scope`
- blended query: `query`, `project_id`, `top_k_engrams`, `top_k_document_chunks`

**Output highlights**

- session endpoints return `session_id`, provider/model metadata
- message endpoints return assistant response text and metadata
- save endpoint returns `engram_id`
- continue endpoint returns new `session_id` with carried context links
- ingestion endpoints return `document_id`, `chunk_count`, and document metadata

**Where `used_engram_ids` appears**

- assistant message response metadata (`POST /messages` and stream completion payload)

**Where `used_document_chunk_ids` appears**

- assistant message response metadata (`POST /messages` and stream completion payload)

**Where source references appear**

- assistant message metadata as citation/source reference payloads

```bash
curl -X POST http://localhost:8000/api/v1/chat/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "engram-vault",
    "title": "Incident Triage Session A",
    "provider": "openai",
    "model_id": "gpt-4o-mini",
    "visibility_scope": "project"
  }'
```

```bash
curl -X POST http://localhost:8000/api/v1/chat/sessions/<session_id>/messages \
  -H "Content-Type: application/json" \
  -d '{"content_text": "Summarize current incident signals and likely impact."}'
```

```bash
curl -X POST http://localhost:8000/api/v1/chat/sessions/<session_id>/save-engram \
  -H "Content-Type: application/json" \
  -d '{
    "title": "P1 Payments Triage Snapshot",
    "abstract": "Early triage state and evidence.",
    "tags": ["incident", "payments"],
    "keywords": ["latency", "rollback"],
    "visibility_scope": "project"
  }'
```

```bash
curl -X POST http://localhost:8000/api/v1/ingestion/text \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "engram-vault",
    "title": "Payments Runbook Notes",
    "text": "If queue depth exceeds 10k for 20m, escalate and apply shed policy.",
    "visibility_scope": "project"
  }'
```

How to verify it worked.

- Confirm each call returns the expected IDs (`session_id`, `engram_id`) and response metadata payloads.
- Re-query the saved engram and verify it can be pinned/reused in a new session.

### 2) MCP JSON-RPC over SSE Surface

**Tool examples**

- `chat.create_session`
- `chat.send_message`
- `chat.save_as_engram`
- `engram.query`

**Input fields (typical)**

- JSON-RPC envelope: `jsonrpc`, `id`, `method`, `params`
- params mirror domain inputs (`session_id`, `content_text`, `project_id`, etc.)

**Output highlights**

- `result` frame on success
- `error` frame on failure
- `mcp.event` progress frames for streamed operations

**Where `used_engram_ids` appears**

- in tool `result` metadata for response-bearing tools (for example `chat.send_message`)

**Where source references appear**

- in tool `result` metadata and/or `mcp.event` completion frame data

```json
{
  "jsonrpc": "2.0",
  "id": "mcp-1",
  "method": "chat.create_session",
  "params": {
    "project_id": "engram-vault",
    "title": "Cross-model review",
    "provider": "anthropic",
    "model_id": "claude-3-5-haiku-20241022",
    "visibility_scope": "project"
  }
}
```

```json
{
  "jsonrpc": "2.0",
  "id": "mcp-2",
  "method": "chat.send_message",
  "params": {
    "session_id": "<session_id>",
    "content_text": "Challenge the assumptions from pinned incident memory.",
    "stream": true
  }
}
```

How to verify it worked.

- Confirm SSE returns JSON-RPC `result` frames for successful calls.
- For streamed calls, verify `mcp.event` frames culminate in a completion event with response metadata.

### 3) UI Workflow Mapping

**Button-to-call mapping**

- `Create Session` -> `POST /api/v1/chat/sessions`
- `Send` -> `POST /api/v1/chat/sessions/{session_id}/messages/stream` (or non-stream fallback)
- `Save as Engram` -> `POST /api/v1/chat/sessions/{session_id}/save-engram`
- `Continue in New Chat` -> `POST /api/v1/chat/sessions/{session_id}/continue`
- `Pin` (in pinned panel) -> `POST /api/v1/chat/sessions/{session_id}/engrams/pin`
- `Upload and Chunk` -> `POST /api/v1/ingestion/file`
- `Ingest Text` -> `POST /api/v1/ingestion/text`
- `Document Refresh` -> `GET /api/v1/ingestion/documents`

**Input fields from UI controls**

- provider/model selectors
- title/system prompt/autosave options
- engram metadata in save modal

**Output highlights in UI**

- live assistant stream in transcript
- engram IDs in pinned panel
- ingested document cards with chunk counts in document panel
- continuity behavior in new session after continue

**Where `used_engram_ids` appears**

- returned by backend in response metadata; can be inspected via API responses and continuity-aware logs

**Where `used_document_chunk_ids` appears**

- returned by backend in response metadata when document chunk retrieval contributes context

**Where source references appear**

- response metadata payloads attached to assistant replies

How to verify it worked.

- Create a session, send a prompt, save as engram, continue into a new session, then ask a follow-up that depends on prior memory.
- Confirm the new response structurally references prior memory via metadata and continuity behavior.

## End-to-End Sequences

### Layer A: Newcomer Narrative

These sequences show exactly how continuity is built and reused.

### Layer B: Technical Deep Dive

What this means for you.

Each sequence corresponds to a concrete system invariant: stream integrity, durable snapshot persistence, and context carry-forward with provenance.

### Chat Streaming Sequence

```mermaid
sequenceDiagram
    participant User as "User"
    participant UI as "Web UI"
    participant API as "POST /messages/stream"
    participant CHAT as "Chat Service"
    participant ADP as "Provider Adapter"

    User->>UI: "Send prompt"
    UI->>API: "session_id + content_text"
    API->>CHAT: "validated message request"
    CHAT->>ADP: "stream_generate(messages, context)"
    ADP-->>CHAT: "token chunks"
    CHAT-->>API: "chunk events + completion metadata"
    API-->>UI: "SSE frames"
    UI-->>User: "incremental assistant text"
```

How to verify it worked.

- Observe token-by-token updates in transcript.
- Confirm final completion contains response metadata.

### Save-As-Engram Sequence

```mermaid
sequenceDiagram
    participant UI as "Web UI"
    participant API as "POST /save-engram"
    participant CHAT as "Chat Service"
    participant REPO as "Repository"
    participant DB as "Postgres"

    UI->>API: "title, abstract, tags, keywords"
    API->>CHAT: "save request"
    CHAT->>CHAT: "derive abstract fallback from latest transcript when abstract is generic"
    CHAT->>REPO: "persist engram + provenance links"
    REPO->>DB: "insert engrams"
    REPO->>DB: "insert sources/artifacts metadata"
    DB-->>REPO: "engram_id"
    REPO-->>CHAT: "saved record"
    CHAT-->>API: "save response"
    API-->>UI: "engram_id returned"
```

How to verify it worked.

- Save from UI modal and confirm returned `engram_id` appears in pinned/searchable context.
- Rehydrate via API and check transcript-derived summary quality.

### Continue-In-New-Chat with Pinned Engrams

```mermaid
sequenceDiagram
    participant A as "Session A"
    participant API as "Chat API"
    participant B as "Session B"
    participant CTX as "Context Assembler"
    participant P as "Provider"

    A->>API: "save-engram"
    API-->>A: "engram_id"
    A->>API: "continue"
    API-->>B: "new session_id + carried pin links"
    B->>API: "send follow-up prompt"
    API->>CTX: "merge pinned engrams + retrieval context"
    CTX-->>API: "context pack"
    API->>P: "generate with continuity context"
    P-->>API: "assistant response"
    API-->>B: "response + used_engram_ids"
```

How to verify it worked.

- Continue from Session A into Session B, ask a follow-up requiring prior context, and inspect `used_engram_ids` in response metadata.

### Cross-Model Analysis Loop

```mermaid
graph TD
    S1["Session A\nOpenAI gpt-4o-mini\nDraft triage hypotheses"] --> E1["Save Engram E1"]
    E1 --> S2["Session B\nBedrock eu.anthropic.claude-haiku-4-5-20251001-v1:0\nStress-test assumptions"]
    S2 --> E2["Save Engram E2"]
    E1 --> S3["Session C\nAnthropic claude-3-5-haiku-20241022\nSynthesize final plan"]
    E2 --> S3
    S3 --> E3["Save Engram E3\nFinal synthesis"]
```

How to verify it worked.

- Ensure each next session can consume prior engram IDs and produce a higher-quality synthesis than single-session prompts.

### Data Relationships (ER-Style)

```mermaid
erDiagram
    chat_sessions ||--o{ chat_messages : "contains"
    chat_sessions ||--o{ session_pinned_engrams : "pins"
    engrams ||--o{ session_pinned_engrams : "is_pinned_in"
    engrams ||--o{ sources : "supported_by"
    chat_sessions ||--o{ engrams : "source_session_id"
    documents ||--o{ document_chunks : "contains"

    chat_sessions {
        uuid session_id PK
        string project_id
        string title
        string provider
        string model
        string visibility_scope
        string owner_user_id
    }

    chat_messages {
        uuid message_id PK
        uuid session_id FK
        string role
        text content_text
        json metadata
        timestamp created_at
    }

    session_pinned_engrams {
        uuid pin_id PK
        uuid session_id FK
        uuid engram_id FK
        timestamp created_at
    }

    engrams {
        uuid engram_id PK
        string project_id
        string title
        string visibility_scope
        string owner_user_id
        uuid source_session_id
        json engram_json
        text engram_markdown
    }

    sources {
        uuid source_id PK
        uuid engram_id FK
        string url
        string title
        text snippet
        timestamp captured_at
    }

    documents {
        uuid document_id PK
        string project_id
        string title
        string source_type
        string visibility_scope
        string owner_user_id
        string content_hash
        int chunk_count
    }

    document_chunks {
        uuid chunk_id PK
        uuid document_id FK
        int chunk_index
        text snippet
        string embedding_model
    }
```

How to verify it worked.

- Create a session, write messages, save as engram, pin it in another session, and confirm linked records exist via API list/query/rehydrate flows.

## Multi-Model Session Playbooks

### Layer A: Newcomer Narrative

Use these runbooks to turn isolated chats into durable multi-model analysis.

### Layer B: Technical Deep Dive

What this means for you.

Each playbook is designed to exercise session persistence, engram lifecycle, provider interoperability, and continuity metadata under realistic workflows.

### Playbook 1: Incident Triage Continuity

#### Preconditions

- API and web are running.
- Authenticated user with access to `engram-vault` project.
- Provider credentials configured for at least OpenAI, Anthropic, Bedrock.

#### UI Steps

1. Create Session A with provider `openai` and model `gpt-4o-mini`.
2. Ask for an incident timeline and likely blast radius.
3. Click `Save as Engram` and title it `P1 Payments Triage Snapshot`.
4. Create/continue Session B with provider `bedrock` and model `eu.anthropic.claude-haiku-4-5-20251001-v1:0`.
5. Pin Session A engram in Session B.
6. Ask Bedrock to challenge assumptions and enumerate unknowns.
7. Continue into Session C with provider `anthropic` model `claude-3-5-haiku-20241022`.
8. Ask for customer update + 24h remediation + 7d prevention plan.
9. Save final synthesis as engram.

How to verify it worked.

- Session B and C outputs should reflect prior context.
- Response metadata should show reused memory identifiers (`used_engram_ids`) in continuity-aware responses.
- Final engram should be queryable and rehydratable.

#### Equivalent API Snippets

```bash
# Session A
curl -X POST http://localhost:8000/api/v1/chat/sessions \
  -H "Content-Type: application/json" \
  -d '{"project_id":"engram-vault","title":"P1 Triage A","provider":"openai","model":"gpt-4o-mini","visibility_scope":"project"}'

# Save Session A as Engram
curl -X POST http://localhost:8000/api/v1/chat/sessions/<session_a_id>/save-engram \
  -H "Content-Type: application/json" \
  -d '{"title":"P1 Payments Triage Snapshot","abstract":"Incident triage memory.","tags":["incident","payments"],"keywords":["p1","latency"],"visibility_scope":"project"}'

# Continue to Session B
curl -X POST http://localhost:8000/api/v1/chat/sessions/<session_a_id>/continue \
  -H "Content-Type: application/json" \
  -d '{"title":"P1 Triage B - Stress Test","provider":"bedrock","model":"eu.anthropic.claude-haiku-4-5-20251001-v1:0"}'
```

#### Expected Artifacts

- Engram IDs for Session A snapshot and Session C synthesis.
- Pinned engram links in Session B/C.
- Continuity evidence in response metadata.

### Playbook 2: Product Strategy Research

#### Preconditions

- Same as Playbook 1.

#### UI Steps

1. Session A (`openai` / `gpt-4o-mini`): generate market hypotheses and constraints.
2. Save as engram `Q2 Strategy Hypotheses`.
3. Session B (`bedrock` / `eu.anthropic.claude-haiku-4-5-20251001-v1:0`): pin the engram and request risk critique.
4. Save critique as engram `Q2 Strategy Risks`.
5. Session C (`anthropic` / `claude-3-5-haiku-20241022`): pin both engrams and request decision memo with citations.
6. Save final memo engram.

How to verify it worked.

- Session C memo should reconcile hypotheses and risks from both prior engrams.
- Query results should return all three strategy engrams with consistent metadata.

#### Equivalent API Snippets

```bash
# Query strategy memories
curl -X POST http://localhost:8000/api/v1/engrams/query \
  -H "Content-Type: application/json" \
  -d '{"query":"Q2 strategy risks and final recommendation","project_id":"engram-vault","top_k":5}'

# Rehydrate final strategy memo
curl http://localhost:8000/api/v1/engrams/<final_strategy_engram_id>/rehydrate
```

#### Expected Artifacts

- Three linked strategy engrams (hypothesis, critique, synthesis).
- Rehydration bundle containing a compact context pack with citations.

### Playbook 3: Support Escalation Handoff

#### Preconditions

- Same as Playbook 1.

#### UI Steps

1. Session A (`openai`): summarize customer symptom timeline and diagnostics performed.
2. Save as engram `Support Escalation Seed`.
3. Session B (`anthropic`): pin seed engram and request remediation options with tradeoffs.
4. Save as engram `Support Remediation Options`.
5. Session C (`bedrock`): pin both engrams and generate customer-safe response + internal engineering follow-up checklist.
6. Save final handoff engram.

How to verify it worked.

- Final response should include both customer-facing and internal action tracks.
- Continuity should preserve details from diagnostics and remediation tradeoffs.

#### Equivalent API Snippets

```bash
# Send continuity-dependent message in Session C
curl -X POST http://localhost:8000/api/v1/chat/sessions/<session_c_id>/messages \
  -H "Content-Type: application/json" \
  -d '{"content_text":"Draft customer update and internal engineering action checklist using pinned escalation context."}'
```

#### Expected Artifacts

- Escalation seed engram, remediation engram, final handoff engram.
- Reusable handoff memory for future similar escalations.

## Example LLM Outputs (Illustrative)

These are **example outputs**. Real responses vary by provider/model, prompt framing, and context state.

### Incident Triage Continuity

- Session A (OpenAI) example assistant output:

> "Likely incident start is 09:42 UTC with elevated payment API latency. Initial blast radius appears concentrated in checkout retries and delayed captures."

- Session B (Bedrock) example assistant output:

> "Key assumption to challenge: database saturation is root cause. Missing evidence includes cache hit-rate deltas and write amplification after rollback."

- Session C (Anthropic) example assistant output:

> "Customer update: We identified elevated payment latency and are actively mitigating. 24h plan: stabilize writes and validate replay safety. 7d plan: add saturation alerts, rollback drills, and dependency isolation tests."

- Final synthesized example:

> "Using prior triage and stress-test memories, the top risk is repeated saturation during peak retries; recommended mitigation pairs short-term throttling with long-term queue partitioning."

### Product Strategy Research

- Session A (OpenAI) example assistant output:

> "Opportunity hypothesis: accelerate onboarding with guided templates to reduce week-1 drop-off."

- Session B (Bedrock) example assistant output:

> "Risk critique: template-driven onboarding may overfit novice use cases and reduce enterprise flexibility."

- Session C (Anthropic) example assistant output:

> "Decision memo: launch guided templates for SMB segment with feature flags; defer enterprise default until customization controls are validated."

- Final synthesized example:

> "Prior engrams show a viable SMB growth path with manageable risk if rollout remains segmented and measured."

### Support Escalation Handoff

- Session A (OpenAI) example assistant output:

> "Customer reports intermittent checkout failures after midnight deploy; diagnostics show 502 spikes and elevated retry volume."

- Session B (Anthropic) example assistant output:

> "Remediation options: temporary retry backoff, targeted cache warm-up, and canary rollback for affected shard set."

- Session C (Bedrock) example assistant output:

> "Customer response draft: We have stabilized checkout reliability and are monitoring transaction completion. Internal follow-up: shard health audit, retry policy tuning, and postmortem by EOD."

- Final synthesized example:

> "Escalation memory enables consistent customer messaging while preserving internal technical detail for engineering follow-through."

### Nondeterminism Note

Validate structure, not exact wording:

- response addresses requested task
- continuity-dependent prompts reflect pinned/previous engram context
- metadata includes continuity/citation indicators where available

## API and MCP Quick Reference

### Layer A: Newcomer Narrative

Use this section as a fast checklist while running sessions.

### Layer B: Technical Deep Dive

What this means for you.

These are existing interfaces. This playbook does not introduce new runtime contracts.

### REST Endpoints (existing)

- `/api/v1/chat/sessions*`
- `/api/v1/engrams*`
- `/api/v1/ingestion*`
- `/api/v1/mcp/stream`

### MCP Methods (existing)

- `chat.create_session`
- `chat.send_message`
- `chat.save_as_engram`
- `engram.query`

### Runtime Metadata Semantics (existing)

- `used_engram_ids`: identifies engrams reused during response generation.
- `used_document_chunk_ids`: identifies retrieved document chunks reused during response generation.
- source references: identifies citation/source context merged into response generation.

### API/Schema/Type Impact

- Runtime APIs include ingestion routes (`/api/v1/ingestion/text`, `/api/v1/ingestion/file`, `/api/v1/ingestion/query`, `/api/v1/ingestion/query/blended`).
- Schema includes `documents` and `document_chunks` for RAG-ready persistence.
- Chat response metadata includes `used_document_chunk_ids` when chunk retrieval is used.

## Failure Modes and Debug Guide

### Layer A: Newcomer Narrative

If continuity seems wrong, check session selection, pin state, and provider configuration first.

### Layer B: Technical Deep Dive

What this means for you.

Most issues are traceable to one of four layers: auth/session context, provider call path, memory selection, or stream transport.

Common checks:

1. Auth/session
- Verify you are logged in and operating in the intended project.

2. Provider
- Confirm provider credentials and model names in `.env`.
- Default model names used in this project:
  - `gpt-4o-mini`
  - `claude-3-5-haiku-20241022`
  - `eu.anthropic.claude-haiku-4-5-20251001-v1:0`

3. Continuity
- Verify target engrams are pinned to the active session.
- Query and rehydrate engrams directly to inspect stored context quality.

4. Streaming
- Verify SSE endpoint path and event framing (`/messages/stream` and `/api/v1/mcp/stream`).

How to verify it worked.

- Run one continuity prompt after pinning and confirm response reflects prior context and expected metadata behavior.

## Best Practices for Durable Engrams

### Layer A: Newcomer Narrative

Good engrams are specific, portable, and evidence-backed.

### Layer B: Technical Deep Dive

What this means for you.

Use these patterns for high reuse value:

- Use concrete titles (`P1 Payments Triage Snapshot`, not `Notes`).
- Capture strong abstracts (or let transcript-derived fallback enrich generic snapshots).
- Keep tags/keywords task-centric (`incident`, `rollback`, `latency`).
- Save intermediate critique engrams before final synthesis.
- Use project visibility intentionally.
- Rehydrate periodically to inspect context quality and citation signal.

## Glossary

- **Engram**: durable memory record representing useful outcomes from a run/session.
- **Continuity**: reuse of prior memory in new sessions.
- **Pinned Engram**: engram explicitly attached to a chat session for prioritized context reuse.
- **Rehydration Bundle**: compact context package for quickly restoring prior memory to a model.
- **Provider Adapter**: normalized integration layer for OpenAI/Anthropic/Bedrock.
- **MCP SSE**: JSON-RPC over Server-Sent Events transport surface for tool-driven clients.

## Bundled local CLI (2026-09-26)

`cmd/continuwitty` delegates to `internal/cli`; `serve` uses `internal/server`
(the shared server runtime, also used by the team image and dev Compose) and serves embedded React assets alongside API/auth
routes. React deep links receive index.html, missing assets return 404, and API
errors are not replaced by HTML. The schema is embedded from `db/init`.
Each agent launches its own stdio bridge, which forwards requests to the shared
HTTP MCP endpoint. All bridges see the same Postgres records subject to existing
actor, project, and token permissions. See [local CLI](local-cli.md).

### Native macOS database management

Without DATABASE_URL, the CLI locks its local state directory and starts Postgres
17 through `internal/localdb`, using Homebrew binaries and pgvector. Private Unix
sockets replace a TCP database listener. `internal/localstate` persists generated
credentials and client token files with owner-only access. The managed bootstrap
explicitly replaces the schema's development admin password; external database
startup preserves existing credential behavior. HTTP token management reuses the
API's session authentication and token authorization. Client setup delegates to
installed client CLIs; it does not rewrite their full configuration files.

### Local MCP verification

`integrate verify` reuses the CLI stdio bridge for sequential initialization and
tool discovery under a total timeout. It returns protocol status independently
of client registration/observation and calls no memory tools. The native setup
window consumes its JSON result. Tokens remain in private files; backend error
bodies are not included in diagnostics.

### User-level agent setup inventory

`integrate status` joins installation discovery with read-only configuration
adapters in `internal/agentconfig`. CLI inspection validates only supported stdio
entry structure, executable presence, endpoint syntax, and private token-file
syntax; it never starts configured commands. Native setup/status windows consume
structured summaries without raw settings or secrets. Workspace/profile overrides,
persistent intent/drift tracking, and authenticated presence are separate follow-ups.

### Direct agent verification from the menu bar

Hover **Connect agents**, then an agent, to see installation, user-level configuration, and the latest session-local MCP test result with its time. Choose **Verify MCP connection…** to open the detailed report immediately. Missing or unsupported registration produces a configuration failure with guidance. **Set up agents…** remains available in the parent menu. Inventory refreshes asynchronously when the menu opens; a failed refresh marks displayed information as potentially outdated.

`continuwitty integrate verify --agent codex --json` reads the saved user-level registration and tests its endpoint/token through this CLI's bridge. Supports the same five clients as `integrate status`. Cannot combine `--agent` with `--url` or `--token-file`. No configured command is executed and no settings are changed. A passing diagnostic is not proof of an active agent session; live presence remains pending.

### Default memory library

`App` selects `LibraryApp` unless the build-time sessions flag is true. The default branch never mounts the legacy workbench hooks. `LibraryApp` handles authentication and project loading; `LibraryPage` selects one task-specific page. Memory list/query/create/rehydration calls live in `api/memories.ts` and preserve server-side visibility enforcement. Admin pages are guarded independently. Old session routes redirect to the library without fetching chats. The previous workbench remains available behind the flag for future use.

### Library memory maintenance

The default library gates Edit/Archive/Archived memories by the authenticated admin role and uses the existing `/api/v1/admin/memory/engrams` routes, which independently enforce admin authorization. The edit form first loads a full record with `include_deleted=false`, then PATCHes content plus `expected_updated_at`. The repository validates the requested version and compares the snapshot timestamp in the SQL UPDATE. A changed or concurrently archived row returns the existing stale conflict; the form retains its draft. Archive uses soft deletion; restore clears deletion metadata through the existing service. The archive walks project-scoped admin pages with `include_deleted=true`, displaying only deleted rows and providing further pagination when active rows fill a page. Canonical `/api/v1/projects` records now populate token project options, including empty projects.

### Library project sharing and membership

The default memory reader uses the rehydration response's project and owner IDs to display access and gate share/unshare controls. It invokes existing `/api/v1/engrams/{id}/share` and `/unshare` routes, then reloads both the reader and library; the project service remains the authoritative permission and audit boundary. The project access panel uses existing membership APIs only for owner/admin actors, protects the canonical owner, and supports viewer/editor membership. Administrators load account suggestions through the already admin-restricted `/api/v1/users`; other project owners use account IDs. Member pages are refreshed after mutations because insert/removal can change page offsets. No schema, role, public access, or MCP contract changes.

### Document library reader

The library browses `GET /api/v1/ingestion/documents` in pages of 48, searches ranked passages with `POST /api/v1/ingestion/query`, and opens full source text through `GET /api/v1/ingestion/documents/{document_id}`. The read route authenticates and validates the UUID, the ingestion service maps an absent result to 404, and repository SQL applies owner/admin/project visibility in the same query that selects stored content. Membership predicates explicitly use `d.project_id` to correlate the project_members subquery with its outer document. Metadata and text are read in one query. React renders text literally and copies the complete stored content. Existing ingestion clients keep their default 200-item list page unless they request another limit/offset.

### Browser handoff composition

Library Transfer delegates selected-context composition to `HandoffPage`/`useHandoff`. Source pickers use existing actor-scoped memory/document list and search APIs. `web/src/api/handoffs.ts` re-reads every selected item through memory rehydration or document detail and checks that its current project still matches the selected project. Preparation is all-or-nothing in the UI; existing backend APIs remain the authorization boundary. `handoffText.ts` creates a literal, fenced Markdown snapshot; copy and download use the exact reviewed string after acknowledgement. State is tab-local and the keyed project boundary discards it on an approved project switch. Existing JSON/ZIP project import/export contracts are unchanged.

### Document-scoped chunk identity

`Service.buildChunksForDocument` computes the existing owner/project/title/content-based document ID, then passes it into `ChunkDocumentText`. Chunk IDs include that document ID plus the content hash, chunk index, and character offsets. Identical source text in separate documents therefore gets independent globally unique chunk keys; repeated ingestion of the same document and chunk settings remains deterministic. No DDL or bulk backfill is needed: existing rows continue to read normally, and their chunk IDs transition only on re-ingestion. Historical copied chunk IDs can become stale after that replacement; document IDs remain stable.

### Hosted team packaging

`deploy/team/compose.yml` is independent of the development stack. Caddy terminates TLS and streams requests to the bundled non-root `continuwitty serve` image; Postgres and the app are reachable only inside the Compose network. The app uses production cookie/secret validation and an external Postgres volume. `manage.py` generates host-local configuration and quiesces the app during Postgres/app-volume backups. See `docs/team-deployment.md` for recovery, token ownership boundaries and the intentionally disabled OAuth flow. This package introduces no schema/authentication contract changes.


### Personal MCP credentials (2026-09-28)

Session authentication supplies the token owner for create/list/revoke. Any active
account may use this lifecycle; callers cannot select another owner. Existing
repository owner predicates and hashed-secret storage are retained. Non-admin
issuance is limited to 365 days; the admin API retains its compatible 3650-day limit.
The UI uses a personal `/app/tokens` route and a 365-day maximum.

Bearer resolution reloads both token and user for every request. MCP dispatch
intersects token scope/allowlists with the owner's current domain permissions.
Membership removal removes shared-resource access, while ordinary owner rights
remain governed by the resource service. No schema migration is required. Users,
invitation acceptance, and service-account administration remain separate phases.


### Atomic invitations (2026-09-28)

`internal/invitations` validates new-account invitations and generates 256-bit
random secrets. `internal/repository/invitation*.go` stores SHA-256 hashes and owns
transactions; `internal/api/invitations.go` handles session-admin authorization and
public secret-based acceptance. No email delivery or external identity verification
is implied: possession of the privately shared link authorizes the account setup.

Acceptance locks the invitation row, locks and rechecks the inviter and project,
creates a viewer account, grants viewer/editor membership, sets its default project,
and writes project audit events before commit. A second concurrent acceptance or
revocation cannot also consume the link. Final consumption rechecks wall-clock
expiry; all writes roll back on conflict or failure. Inviter demotion/deactivation
and project archival make links unavailable while those conditions hold. Existing
accounts are never modified by acceptance.

The additive, indexed `invitations` table uses idempotent DDL. Public UI secrets
travel in URL fragments (removed from the current address on load) and JSON bodies,
not server request paths. Creation returns the secret once; list responses contain
only metadata. Acceptance leaves login explicit and does not switch browser sessions.


### Account directory and administrator preservation (2026-09-28)

The admin Users page calls the existing user API with server-side username/status
filters and stable pagination. `internal/repository/user_management.go` owns search
SQL and protected account mutations. An additive `users_created_id_idx` supports
ordered directory traversal; literal substring search is not an indexed text search.

Role/status updates acquire a transaction-scoped advisory lock before reading the
current account and checking for another active admin. Under the default READ
COMMITTED isolation, the check sees prior serialized commits. The transaction
updates the account and commits atomically; a last-admin conflict maps to HTTP 409.
All runtime API mutations use this protected repository path. UI self-mutation
controls are disabled, while API self-updates remain supported subject to the guard.
Existing request-time account lookup applies role and active-status changes to
subsequent sessions and MCP requests. Reactivation does not revoke credentials.

### Browser onboarding and credential checks

`LibraryApp` resolves ordinary login to `/app/home` while preserving internal
app deep links. `HomePage` uses the existing authorized project list. Personal
credential state is isolated in `usePersonalTokens`; the form and credential
list do not reuse the administrator panel. Issued secrets are excluded from
list state and held only for the temporary `AgentSetup` guide.

`verifyMcpToken` calls the same-origin JSON MCP transport with an explicit bearer
header, no session cookies, no redirects, and a bounded timeout. No server
proxy, alternate token endpoint, schema, or authorization changes are involved.
Client setup generators contain placeholders only. Browser verification and
last token use must never be labeled as a live installed-agent connection.
