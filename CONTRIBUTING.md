# Contributing to Continuwitty

Use this guide to prepare a source checkout and validate a change. Read
[AGENT.md](AGENT.md) for the engineering contract and change-specific gates.
Coding agents should also read [AGENTS.md](AGENTS.md) and
[the discovery guide](docs/agent-discovery.md).

## Prepare a development checkout

You need access to this private repository, Go 1.25 or newer, Node.js 22.12 or
newer within the 22.x release line, npm, and Docker with Compose. Node 22 matches
the native packaging workflow and satisfies the locked frontend dependencies.
Node 18 is insufficient for the current frontend toolchain.
The repository root `.nvmrc` pins the Node 22 line for nvm and CI, and
`web/package.json` declares the `>=22.12 <23` range in `engines`. `nvm use`
picks the newest Node 22 you have installed, so run `nvm install` if that is
older than 22.12.

From the repository root:

```sh
cp .env.example .env
make sync
make web-sync
make dev
```

Copy the environment example only for a new checkout; preserve an existing
`.env`. Review [configuration](docs/env-reference.md) before starting.
`make dev` starts the Docker database and local API/web processes. Open
<http://localhost:5173>. Keep development defaults on a trusted local machine;
use [the deployment guide](docs/team-deployment.md) for a shared server.

## Validate a change

```sh
make help
make check
```

`make check` runs instruction integrity, Go vet, formatting checks, backend
tests, and deterministic EvalOps. Run `make web-check` when changing `web/`.
The [testing guide](docs/testing-guide.md) lists additional acceptance, client,
macOS, and deployment checks, including coverage limits and paid-test rules.

Keep changes scoped, add regression coverage for behavior fixes, and update the
relevant guide in the same change. Follow the progress-record and CodeScene
requirements in [AGENT.md](AGENT.md). Never commit credentials or generated
local state.

## Find the right location

| Area | Location |
|---|---|
| Executable entry points | `cmd/` |
| Go domain logic, transports, and persistence | `internal/` |
| React UI and UI tests | `web/` |
| Database schema | `db/` |
| Team deployment tooling | `deploy/team/` |
| Native menu bar companion | `macos/` |
| Contributor workflows | `skills/` |
| Guides and reference | [docs/](docs/README.md) |

Use [the architecture playbook](docs/architecture-playbook.md) for boundaries
and call flows. Keep existing paths and public contracts stable unless the
change explicitly requires a migration. Browse [the backlog](todo.md) before
starting follow-up work.
