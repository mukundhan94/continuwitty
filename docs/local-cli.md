# macOS CLI, Homebrew, and agent setup

## Install with Homebrew

The tap is public, but the application source repository is private. Installing or
upgrading this source-built formula requires a GitHub account with access to
`mukundhan94/continuwitty` and working HTTPS Git authentication. A public tap alone
does not make the application publicly installable. Authenticate Git with your
approved credential helper (for example, `gh auth login` followed by
`gh auth setup-git`) and check access with:

```sh
git ls-remote https://github.com/mukundhan94/continuwitty.git HEAD
```

Do not place access tokens in the formula or repository URL. Then install:

```sh
brew tap mukundhan94/continuwitty
brew install --HEAD mukundhan94/continuwitty/continuwitty
continuwitty serve
```

This initial formula builds from main (`--HEAD`); a stable versioned formula and
prebuilt bottles are not published yet. It installs native Postgres 17 and pgvector
as dependencies and embeds the production web UI and schema into the CLI.
Docker is not needed. Go and Node are build dependencies only.

Open http://127.0.0.1:8000/app/workspace. In another terminal, get the generated login:

```sh
continuwitty credentials
```

For background startup at login, use Homebrew's per-user service instead of a
foreground process:

```sh
brew services start mukundhan94/continuwitty/continuwitty
brew services stop mukundhan94/continuwitty/continuwitty
```

Do not run `brew services start postgresql@17` for this application. Continuwitty
owns a separate private cluster and starts/stops its Postgres process itself.

## How local storage works

`serve` creates state under `~/Library/Application Support/continuwitty` by default:

- `postgres/`: persistent database cluster.
- `credentials.json`: generated web login and internal secrets, mode 0600.
- `postgres.log`: database diagnostics.
- Checkpoint/audit files and a server ownership lock.

The database accepts connections through a private temporary Unix socket; TCP is
disabled. The HTTP application binds to 127.0.0.1:8000. Ctrl-C/SIGTERM drains API
requests and stops Postgres. Stop/restart and uninstall preserve the database.
A second process cannot own the same state directory. A different Postgres major
version or incomplete cluster fails with an error, without deleting data.

The local OS account is the trust boundary. A hard-killed CLI can leave Postgres
running; inspect `postgres.log` and use the matching Postgres 17 `pg_ctl` to stop
that specific cluster before retrying. Do not delete postmaster.pid to bypass it.
Major-version upgrades require an explicit backup/migration, not a new binary
pointed at the old cluster. Back up the cluster with Postgres tools or export
projects through the existing UI before an upgrade.

```sh
continuwitty serve --port 8001 --data-dir /absolute/private/directory
continuwitty credentials --data-dir /absolute/private/directory
```

`--postgres-bin` overrides binary discovery. Homebrew builds embed the dependency's
stable opt path; source builds also search Apple Silicon and Intel Homebrew paths.
Managed local mode always uses its generated admin credentials. Existing
APP_SESSION_SECRET/MCP_TOKEN_PEPPER/OAUTH_CLIENT_SECRET_PEPPER overrides must remain
stable across restarts; changing the token pepper invalidates existing tokens.

## Existing Postgres

```sh
DATABASE_URL=postgresql://user:password@localhost:5432/mydb continuwitty serve
```

An explicit DATABASE_URL disables database process management and generated local
credential application. Existing auth settings apply. The CLI does not load `.env`
automatically. `--host`/`--port` take precedence over API_HOST/API_PORT.
AUDIT_LOG_PATH and LANGGRAPH_CHECKPOINT_PATH override the local state paths.

## Tokens and agent configuration

Keep `serve` running. Create a token, storing its secret in a new private file:

```sh
continuwitty token create --name local-agents --scope write \
  --output "$HOME/.config/continuwitty/agents.token"
```

The default scope is read. `--scope write` allows memory writes as well as reads.
Use repeated `--project ID` and `--tool NAME` to restrict a token, and
`--expires-in 30` for expiry in days. Without `--output`, create prints JSON
containing the token once. With `--output`, stdout contains metadata and the file
path, never the token. Files are mode 0600 and existing files are never overwritten.
The server continues to store only token hashes; the client secret file must be
kept private. Use separate tokens per client when independent revocation matters.

```sh
continuwitty token list
continuwitty token list --limit 50 --offset 50
continuwitty token revoke --id TOKEN_UUID
```

For external servers, supply `--username` and a password environment variable
(default CONTINUWITTY_PASSWORD, configurable with `--password-env`). Managed local
credentials are never sent to non-loopback servers. Non-loopback API URLs require
HTTPS; redirects are rejected. `--url` selects the server, and `--data-dir` selects
managed credentials when using a custom local directory.

Connect installed agents using their own configuration commands:

```sh
continuwitty integrate claude --token-file "$HOME/.config/continuwitty/agents.token"
continuwitty integrate codex --token-file "$HOME/.config/continuwitty/agents.token"
continuwitty integrate copilot --token-file "$HOME/.config/continuwitty/agents.token"
continuwitty integrate vscode --token-file "$HOME/.config/continuwitty/agents.token"
```

`claude` means Claude Code; `copilot` means Copilot CLI; `vscode` covers VS Code
Copilot. The respective `claude`, `codex`, `copilot`, or `code` command must be on
PATH. Configuration is user-scoped and uses the name `continuwitty`; existing
same-name behavior follows that client's add command. Unrelated settings are
managed/preserved by the client itself. Claude Desktop is also supported with the dedicated `claude-desktop` target. `--dry-run` prints the planned invocation without executing it.

Client configurations contain the absolute CLI path and token-file path, not the
secret. Homebrew's stable bin path is preferred so upgrades do not break clients.
`--binary` overrides it. Reconnect/restart agents after setup. If a client sandbox
blocks access to the private token file or localhost, grant those specific accesses
using the client's controls. Configuration registration does not bypass client
trust prompts or automatically authorize tool calls.

## MCP and context sharing

`continuwitty mcp --token-file /absolute/path/to/token` serves stdio and forwards to
the shared API. ENGRAM_MCP_TOKEN remains supported; an explicit token file wins.
`--url` or CONTINUWITTY_URL selects the API; `--timeout` defaults to two minutes.
Messages are bounded to 8 MiB and processed sequentially per client. The bridge
returns JSON final responses; intermediate SSE progress is not relayed. Logs go
to stderr. The bridge does not start a second server/database.

Give each agent this workflow: retrieve relevant project context before working,
then save useful decisions, findings, provenance, open questions, and next steps.
Use the same project/account, or project-visible records and active membership for
separate users. Existing token scope/project restrictions remain enforced.
MCP does not automatically capture transcripts, wake idle agents, or coordinate
file edits. Task claiming, leases, and automatic orchestration remain future work.

## Help and development

```sh
continuwitty --help
continuwitty serve --help
continuwitty token create --help
continuwitty integrate codex --help
continuwitty help token revoke
```

For source builds: Go 1.25+, Node 22.12+ within the 22.x line (see `.nvmrc`), and
`brew install postgresql@17 pgvector`, then `make cli-build` or `make cli-install`.
Building without `-tags embedweb` requires `serve --web-dir /path/to/web/dist`.

Validation: `make check`, `make web-check`, Docker acceptance for external-server
compatibility, and native database/CLI tests. To include actual native DB tests:

```sh
CONTINUWITTY_TEST_POSTGRES_BIN="$(brew --prefix postgresql@17)/bin" \
  go test -race ./internal/localdb ./internal/localstate ./internal/cli
python3 scripts/cli-smoke.py
```

The smoke script uses a temporary managed cluster and removes it after shutdown.
If DATABASE_URL is set, it writes test records to that external database, so use
only a disposable database. CONTINUWITTY_SMOKE_BINARY can select an installed binary.

Sources: [Codex MCP](https://developers.openai.com/codex/mcp),
[Claude Code MCP](https://code.claude.com/docs/en/mcp),
[Copilot CLI MCP](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers),
[Homebrew pgvector](https://formulae.brew.sh/formula/pgvector).

## Native macOS menu bar companion (initial milestone)

Requires macOS 13 or newer. Upgrade the Homebrew formula, then run:

```sh
continuwitty menubar
```

The companion provides server status, Homebrew start/stop/restart, opening the web
workspace, explicit clipboard capture, private engram creation with a project
selector, semantic search, recent memories, and copying previews. Quit closes the
companion only. Capture remembers your project selection; content is only read
from the clipboard when you choose Save clipboard. Existing open capture windows
are preserved rather than replacing an unfinished draft.

This first version targets the default managed local server at `127.0.0.1:8000`.
Start it with the menu's Start server action after installing the public Homebrew
tap/formula, or run `continuwitty serve` in Terminal. A foreground server remains
owned by its terminal; Homebrew service controls do not stop that process.
Create/select a project in the web workspace if you have no default project.
Search and recent results show up to 20 memories; search previews can be abstracts.
The full workspace remains available for detailed editing and administration.

The launch-at-login toggle uses macOS Service Management. macOS may require
approval in Login Items. The source-built bundle is ad-hoc signed; production
Developer ID signing/notarization and stable cask distribution remain planned.
Login registration and native visual layout still require manual verification.

Developer commands (Apple Command Line Tools with Swift 5.9+):

```sh
make cli-build menubar-test menubar-build
bin/continuwitty menubar
```

`menubar-test` runs a native regression executable without requiring the full
Xcode XCTest framework. Tests cover capture payloads, response decoding, binary
location, service arguments, and concurrent process pipe handling. Go tests and
the real native database smoke verify the authenticated capture/search boundary.

The menu uses these JSON CLI commands (managed local credentials only):

```sh
continuwitty memory projects
printf '%s' '{"title":"Decision","body":"Use native Postgres","project_id":"payments"}' | continuwitty memory create
printf '%s' '{"query":"Postgres","project_id":"payments"}' | continuwitty memory search
printf '%s' '{}' | continuwitty memory recent
continuwitty memory --help
```

Both bodies and search text travel through stdin, not process arguments. Captures
are always private; team sharing and portable handoffs are separate future
milestones in [the implementation checklist](macos-menubar-plan.md).

### Shortcuts and pinned context

Use Control–Option–Command–K to search and Control–Option–Command–N for a new
capture. The menu has a shortcut toggle; if another app owns either shortcut,
registration is rolled back and the menu offers a retry. No clipboard/screen
monitoring or Accessibility permission is needed for these registered hotkeys.
Physical key delivery remains a manual macOS verification item.

Pin/unpin a search or recent result, then choose Pinned context from the menu.
Favorites store only IDs in this Mac's preferences (up to 100). Opening pinned
context rechecks API access and fetches current content. Deleted/inaccessible
references appear unavailable and can still be unpinned. These are personal
menu bar favorites, separate from session pins and project sharing.

Retrieve a full memory via the same authenticated rehydration API:

```sh
printf '%s' '{"engram_id":"YOUR_UUID"}' | continuwitty memory get
```

### Agent discovery and Claude Desktop

Choose **Connect agents…** from the menu. Detected clients can be configured by
choosing their private token file, reviewing Preview setup, then applying the
configuration. Create a separate scoped token for each client with the existing
`token create --project ... --scope read|write --output ...` command. Automatic
per-client token creation and bulk setup remain the next milestone.

```sh
continuwitty integrate list
continuwitty integrate claude-desktop --token-file /absolute/path/claude.token --dry-run
continuwitty integrate claude-desktop --token-file /absolute/path/claude.token
```

Discovery checks PATH, standard Homebrew directories, `~/.local/bin`, and macOS
Applications folders; it does not scan transcripts, tokens, or client history.
Codex/Claude Code/Copilot CLI require their CLI; VS Code can use its app-bundled
`code` launcher. Detected means available for configuration, not connected.

Claude Desktop setup merges only `mcpServers.continuwitty` into its user config,
preserves other settings, writes atomically, and creates a private backup when
modifying an existing file. Invalid JSON and symlink files are rejected. An
identical entry is a no-op. Conflicting entries require explicit `--replace`;
preview that replacement with `--replace --dry-run` first. Preview does not create
files or backups and reports `would_change` separately from `changed`.

Other clients still use their own configuration commands and same-name behavior.
Desktop backups can be restored manually after inspecting any subsequent edits;
automatic repair, rollback, and disconnect are still planned. Restart/reconnect
the client after configuration and approve its tools there. The menu explicitly
reports **configured**, not protocol verified or observed in the client.

Claude Desktop configuration format follows the official
[MCP local server guide](https://modelcontextprotocol.io/docs/develop/connect-local-servers).

## Migrating from the temporary test tap

If Homebrew reports that Continuwitty came from `continuwitty/local-test`:

```sh
brew uninstall continuwitty/local-test/continuwitty
brew untap continuwitty/local-test
brew install --HEAD mukundhan94/continuwitty/continuwitty
```

Uninstalling the formula retains your database and settings in Application Support.
The public tap is `mukundhan94/homebrew-continuwitty`; it has a normal origin remote.
Upgrade with `brew upgrade --fetch-HEAD continuwitty`.

## Guided menu bar setup

Open **Connect agents…**, choose an installed client, then **Create access token…**.
Select its project, read or read/write access, and an expiry (7, 30, 90, 180, or 365 days).
The default is read-only access for 30 days. A new private token file is saved under
`~/Library/Application Support/continuwitty/tokens/`; its secret is never displayed
or copied into client settings. Named project IDs are supported.

Preview and apply registration separately. If registration fails, the token remains
available for retry. Revoke unused tokens in the web token manager or with
`continuwitty token revoke --id TOKEN_ID`. Bulk setup and automatic rollback are
not yet implemented. “Configured” still requires restart/trust approval in the client;
it does not claim a verified MCP connection.

The memory browser has Search, Recent, and Pinned tabs. Select a row to retrieve
its full context with current permissions; **Copy context** becomes available only
after retrieval succeeds. Closing an unsaved capture asks whether to keep editing.

The web sign-in has no prefilled password. Use `continuwitty credentials` to obtain
your managed login. The empty workspace explains how to begin; advanced memory
recall controls are under **Memory recall settings** once a session is selected.

## Verify MCP access

```sh
continuwitty integrate verify --token-file /absolute/path/to/agent.token
continuwitty integrate verify --help
```

Or choose **Verify MCP connection** in the menu bar’s Connect agents window.
Verification uses the same stdio bridge to initialize MCP and discover tools, with
a ten-second total timeout (`--timeout` can override it). It calls no tools and
writes no memories. Failures return a nonzero exit status without echoing backend
error contents. Success returns JSON with `protocol_verified`, `tool_count`, and
`client_observed: false`. Tool discovery does not prove that every tool can be
executed under the token’s scope/project restrictions. This check does not inspect
client configuration or establish that an agent has connected; restart/reconnect
the agent and approve tools in that client separately.

## One-year and global tokens

In **Connect agents → Create access token**, choose **Selected project** for a
project-restricted token, or **Global read and write** for all current and future
projects accessible to your account. Global mode removes the token’s project
allowlist; it does not bypass account permissions. Both modes offer **1 year
(365 days)**. The default remains selected-project, read-only, 30 days.

Equivalent CLI commands (use a new output file each time):

```sh
continuwitty token create --name annual-project --scope write --project PROJECT_ID --expires-in 365 --output /absolute/path/project.token
continuwitty token create --name annual-global --scope write --expires-in 365 --output /absolute/path/global.token
```

Omitting `--project` creates a global token. The existing CLI/API expiry range is
unchanged for compatibility; the native picker offers up to one year.

## Detailed connection diagnostics

`continuwitty integrate verify --token-file PATH --json` emits a structured report
on success and failure. Failed tests still exit nonzero; without `--json`, failures
retain stderr-only behavior. Existing success fields remain available.

Reports include checked time, total/step durations, endpoint origin (private paths
redacted), protocol version, advertised tool count, safe error codes, and separate
passed/failed/skipped steps. The native **Verify MCP connection** action opens a
scrollable report with retry and copy actions. Changing the selected agent/token
closes the old report. “Installed” in the picker means software discovery only.

Server reachability and token acceptance are evidence from the initialization
request, not independent health or permission probes. Client configuration remains
uninspected and client activity unobserved. No tools are executed by this test.

## Agent setup inventory

Open **Agent setup status…** from the menu bar, or run:

```sh
continuwitty integrate status
continuwitty integrate status --json
continuwitty integrate status --help
```

This reads the user-level `continuwitty` entry for Codex, Claude Code, Claude
Desktop, Copilot CLI, and the default VS Code profile. It never launches the
configured command, writes client settings, or includes config arguments/secrets
in its output. Configured means a recognized stdio entry, executable, and private
syntactically valid token file exist. It does not verify token expiry/revocation,
client trust, workspace overrides, or a live connection. Use the explicit MCP
test separately. The setup picker shows registration and installation separately;
**Refresh agent status** rereads settings after changes.

Codex respects `CODEX_HOME`; Claude Code respects `CLAUDE_CONFIG_DIR`. Copilot,
Claude Desktop and VS Code use their standard macOS user locations. Named profiles,
workspace/plugin settings, JSONC, environment overrides, wrapper commands and custom
server names are not resolved in this increment. Unsupported configurations report
Not inspected; unreadable/oversized/symlink files report Config unreadable. Disabled
entries and missing executables/token files have distinct states. No persistent
registry, drift baseline, repair, or live presence tracking is introduced yet.

### Direct agent verification from the menu bar

Hover **Connect agents**, then an agent, to see installation, user-level configuration, and the latest session-local MCP test result with its time. Choose **Verify MCP connection…** to open the detailed report immediately. Missing or unsupported registration produces a configuration failure with guidance. **Set up agents…** remains available in the parent menu. Inventory refreshes asynchronously when the menu opens; a failed refresh marks displayed information as potentially outdated.

`continuwitty integrate verify --agent codex --json` reads the saved user-level registration and tests its endpoint/token through this CLI's bridge. Supports the same five clients as `integrate status`. Cannot combine `--agent` with `--url` or `--token-file`. No configured command is executed and no settings are changed. A passing diagnostic is not proof of an active agent session; live presence remains pending.
