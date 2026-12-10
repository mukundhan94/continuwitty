# Continuwitty

Continuwitty stores reusable context as **engrams** so agents can retrieve and
build on work saved by other agents. Use the web app to organize that memory,
control project access, and create tokens. Agents connect through the Model
Context Protocol (MCP).

Run a local macOS host or connect your agents to a shared server. Choose the
setup that matches your role:

| I want to… | Start here |
|---|---|
| Run the app on my Mac | [Local host setup](docs/local-cli.md) |
| Connect my agents to an existing server | [Remote client setup](docs/client-cli.md) |
| Host the app for a team | [Server deployment](docs/team-deployment.md) |
| Develop a feature or fix a bug | [Contributing](CONTRIBUTING.md) |

## Run locally on macOS

The host formula builds from this **private source repository**. Your GitHub
account must have access and working HTTPS Git authentication; see the
[installation prerequisites](docs/local-cli.md#install-with-homebrew).

```sh
brew tap mukundhan94/continuwitty
brew install --HEAD mukundhan94/continuwitty/continuwitty
continuwitty serve
```

This starts the API, MCP endpoint, web UI, and a private native Postgres cluster.
Open <http://127.0.0.1:8000/app/workspace>. In another terminal, run
`continuwitty credentials` to view your generated login.

The host includes the macOS menu bar companion and agent setup commands. See
[the CLI guide](docs/local-cli.md) for background services, shutdown, backups,
and connection checks. The host currently uses `--HEAD`; versioned host binaries
and Homebrew bottles are not published.

## Connect to a shared server

Remote users do not need the host or a local database. Install the public client:

```sh
brew install mukundhan94/continuwitty/continuwitty-client
continuwitty-client --help
```

Sign in to your team's web app, create a personal access token, then follow
[the client guide](docs/client-cli.md#connect-with-an-existing-token) to import
it and configure your agent. Remote connections require HTTPS. The macOS 13+
client binaries support Apple Silicon and Intel; they are not Developer ID
signed or notarized.

For direct MCP connections and client-specific setup, see
[agent integrations](docs/mcp-client-integrations.md). The
[Claude Code product skill](docs/claude-code-skill.md) teaches agents how to use
Continuwitty memory.

## Host for a team

The [team deployment guide](docs/team-deployment.md) covers a single Linux host
with Docker Compose, HTTPS, persistent Postgres storage, and backup/restore
procedures. Start there before inviting users. Follow
[team access](docs/team-access.md) for invitations and permissions.

## Develop and explore

[Contributing](CONTRIBUTING.md) covers source setup and checks.
[AGENTS.md](AGENTS.md) is the contributor skill catalog;
[agent discovery](docs/agent-discovery.md) records how Codex, Claude Code, and
Copilot load it. Contributor skills are separate from the product skill above.

Browse the [documentation index](docs/README.md) for architecture, API/MCP
reference, operations, and historical records. See [the backlog](todo.md) for
planned work. For a reproducible problem, include the command, version, and
redacted error when reporting it to the repository maintainer through
[GitHub issues](https://github.com/mukundhan94/continuwitty/issues).
