# Engram Vault - User Workflows

> Step-by-step workflows for local development, testing, and administration.
> See [UI User Flow](user-flow-engram-workflow.md) for visual screenshot walkthrough.
> See [Testing Guide](testing-guide.md) for test commands. See [Environment Variables](env-reference.md) for configuration.

---

## Dockerized Stack (API + Web + DB)

Use this when you want one-command local infrastructure with no host-level Go/Node toolchains.

1. Copy env:
```bash
cp .env.example .env
```

2. Start stack:
```bash
make stack-up
docker compose ps
```

3. Open:
- [http://localhost:8000/healthz](http://localhost:8000/healthz)
- [http://localhost:8000](http://localhost:8000) (embedded React UI served by `continuwitty serve`, as shipped)
- [http://localhost:5173](http://localhost:5173) (Vite dev server for the same UI, proxied to the API)

4. Stop stack:
```bash
make stack-down
```

Fresh clean reset commands (drops DB volume and local runtime files):
```bash
make db-reset
make stack-reset
```

### Compose Profiles

The compose file now exposes explicit profiles:

- `dev`: local runtime stack (`db`, `api`, `web`)
- `acceptance`: acceptance runner (`acceptance-tests`) against `db` + `api`; the UI under test is the one embedded in the `api` image
- `release-smoke`: release smoke probe (`release-smoke`) against `db` + `api`

The `api` service builds `deploy/team/Dockerfile`, the same image teams deploy, and runs as a non-root user with a read-only root filesystem; runtime files live in the `appdata` volume (not `./data`, which a non-root container cannot write on Linux hosts; `make stack-reset` clears it). Unset `VITE_*` variables give the `api` image the same UI defaults as the shipped image; set them (for example `VITE_ENABLE_SESSIONS=true` for `make acceptance-test-sessions-docker`) to build a variant.

Profile smoke commands:

```bash
make acceptance-test-mock-docker
make release-smoke-docker
```

---

## Local Validation Sequence

Use this exact flow to validate current local behavior end-to-end.

1. Start infra:
```bash
make db-up
docker compose ps
```

2. Sync environment (`make api` builds `web/dist` when it is missing, which needs the web dependencies):
```bash
make sync
make web-sync
```

3. Run static quality checks:
```bash
make lint
make format-check
```

4. Run automated tests:
```bash
make test
make eval
```

5. Manual API smoke test:
```bash
make api
```
Open `http://localhost:8000/login`, sign in (local credentials or OIDC when enabled), then use `/ui` to run create/list/query/rehydrate from the dashboard.
For admin role validation, open `http://localhost:8000/ui/admin` and verify user list visibility.
For observability baseline checks, open `http://localhost:8000/api/v1/metrics` after a few API requests and chat sends/streams, then verify:
- request counters increment (`totals`, `by_route`),
- provider failure categories appear when upstream failures are simulated (`provider_failures`),
- stream outcomes/chunk counts update after streaming responses (`stream_health`),
- lifecycle stage counters advance for send/stream paths (`lifecycle_traces`).

Then test durable agent runs:

```bash
curl -X POST http://localhost:8000/api/v1/agent-runs \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "engram-vault",
    "thread_id": "thread-manual-001",
    "objective": "Validate checkpoint + resume flow",
    "notes": ["Initial run note"],
    "auto_persist_engram": true
  }'
```

```bash
curl -X POST http://localhost:8000/api/v1/agent-runs/thread-manual-001/resume \
  -H "Content-Type: application/json" \
  -d '{
    "notes": ["Resumed run note"],
    "auto_persist_engram": false
  }'
```

```bash
curl http://localhost:8000/api/v1/agent-runs/thread-manual-001
```

Then test periodic snapshots:

```bash
curl -X POST http://localhost:8000/api/v1/agent-runs \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "engram-vault",
    "thread_id": "thread-snapshot-001",
    "objective": "Validate periodic snapshot behavior",
    "notes": ["note-1", "note-2", "note-3"],
    "snapshot_enabled": true,
    "snapshot_every_n_notes": 2,
    "auto_persist_engram": false
  }'
```

6. Container smoke test:
```bash
make stack-smoke
```

7. Inspect recent audit events:
```bash
tail -n 10 data/audit_events.jsonl
```

---

## Admin Console Test Runbook (Multi-Document Pin + MCP)

Use this sequence to validate the latest multi-document continuity path end-to-end with admin credentials.

1. Sign in as admin:
   - Open [http://localhost:5173](http://localhost:5173)
   - Login with `admin` / `admin123`

2. Optional admin-role sanity check:
   - Open [http://localhost:8000/ui/admin](http://localhost:8000/ui/admin)
   - Verify user list renders

3. Create a session:
   - Set `Project ID` to `engram-vault` (or your test project)
   - Click `Create Session`

4. Ingest two documents:
   - In `Document Ingestion` → `Show Upload Form`, ingest two text/file docs
   - Verify both appear in `Recent Documents`

5. Pin both docs:
   - Click `Pin to Chat` on both documents
   - Verify both cards show pinned state

6. Send a prompt:
   - Ask for a summary that should use both docs
   - Verify `Source references used` includes document entries

7. Continue chat:
   - Click `Continue in New Chat`
   - Verify pinned docs are still present in the continued session

8. MCP parity check:
   - Use `tools/list` and confirm document-pin tools are exposed
   - Call `chat.list_pinned_documents` and verify both document IDs are returned
