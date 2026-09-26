# Local CLI and shared agent context

## Build and run

The CLI starts the existing Go API and serves the production React UI from the
same executable and origin. The database schema is embedded too. This version
still requires Postgres with pgvector; it does not start or install the database.

From the checkout, with Go 1.25+ and Node 20.19+:

```sh
make cli-install
# Ensure $(go env GOPATH)/bin is on PATH (or use your configured GOBIN).
make db-up
continuwitty serve
```

Alternatively, `make cli-build` writes `bin/continuwitty` without installing it.
Open http://127.0.0.1:8000/app/workspace and sign in using your configured account
(the existing development defaults are admin / admin123).

```sh
DATABASE_URL=postgresql://user:password@localhost:5432/mydb continuwitty serve --port 8000
```

`serve` runs in the foreground; Ctrl-C or SIGTERM drains HTTP requests and closes
the database pool. It binds to 127.0.0.1 by default. `--host` and `--port` override
the listen address; these CLI defaults take precedence over API_HOST/API_PORT.
Existing API/provider/auth environment settings still apply. The CLI does not
load a checkout's `.env` file automatically; export needed variables first.

`--data-dir` selects the checkpoint/audit directory. The default is
`os.UserConfigDir()/continuwitty` (on macOS, `~/Library/Application Support/continuwitty`).
Explicit AUDIT_LOG_PATH and LANGGRAPH_CHECKPOINT_PATH settings take precedence.
Engrams and projects remain in Postgres. `--web-dir /absolute/path/to/web/dist`
can override embedded assets during development.

Building without `-tags embedweb` leaves assets out; `serve` then requires
`--web-dir`. A bundled build runs outside the source checkout with no Node runtime.

## Connect agents

Keep one `continuwitty serve` running. Create an MCP write token in the web UI at
`/app/admin/tokens`. Configure each MCP-capable client to launch the installed
binary with the `mcp` argument. Use an absolute binary path when the client does
not inherit your shell PATH.

Generic stdio configuration (the enclosing configuration format depends on the client):

```json
{
  "mcpServers": {
    "continuwitty": {
      "command": "/absolute/path/to/continuwitty",
      "args": ["mcp"],
      "env": {
        "ENGRAM_MCP_TOKEN": "<your MCP token>",
        "CONTINUWITTY_URL": "http://127.0.0.1:8000"
      }
    }
  }
}
```

The `mcp` command forwards newline-delimited JSON-RPC to the existing authenticated
API. It requests JSON final responses, preserves request IDs and tool results,
and emits diagnostics only to stderr. Requests are processed sequentially per
client, with a two-minute timeout and an 8 MiB message bound. It does not relay
intermediate SSE progress or implement a general-purpose remote MCP proxy.
HTTP redirects are rejected. Non-loopback servers require HTTPS.
`--url` and `--timeout` override the corresponding defaults. No extra service is
started by `mcp`; each client bridge connects to the shared `serve` process.

An example instruction to give each participating agent:

> At the start of work, query Continuwitty for relevant context in the selected
> project. After a useful milestone, save decisions, findings, unresolved
> questions, provenance, and the next action as an engram. Before continuing
> another agent's work, retrieve its handoff and check whether it is still current.

Use the same project and account, or project-visible records and active project
membership for separate accounts. Token project restrictions still apply.
Memory tools include `engram_create`, `engram_query`, `engram_get`, and
`engram_rehydrate`. The CLI preserves the existing contracts and aliases.

MCP access does not automatically capture transcripts, cause agents to call tools,
or wake idle agents. Shared context is implemented; task claiming, leases,
heartbeats, and automatic orchestration are future work.

## Validation

`make check`, `make web-check`, and the focused CLI/server tests cover the runtime.
After building the bundled CLI, run the following only against a disposable database:

```sh
DATABASE_URL=postgresql://engram:engram@127.0.0.1:55439/engram_vault python3 scripts/cli-smoke.py
```

The smoke script starts the binary from a temporary working directory, checks UI
assets and login, creates a token/project/memory, retrieves that memory from a
second CLI process, and verifies graceful termination. It creates test records;
use a fresh database and the default development account.

## Next milestones

1. Choose embedded storage versus CLI-managed Postgres for zero-setup installation.
   The existing repositories are Postgres-specific, so embedded storage requires
   a deliberate adapter and migration path rather than replacing a connection URL.
2. Publish versioned macOS/Linux binaries and checksums, then a Homebrew tap.
   Homebrew installation is not published by this change.
3. Add client-specific configuration installers that merge existing settings.
4. Add task ownership, expiring claims, handoffs, and event polling for active
   collaboration. MCP clients still determine when agents run.

References: [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports),
[Homebrew taps](https://docs.brew.sh/How-to-Create-and-Maintain-a-Tap).
