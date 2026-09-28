# Hosted team deployment

This package runs one team instance on a Docker host: Caddy provides HTTPS, the
bundled Continuwitty application serves UI/API/MCP, and pgvector Postgres stores
shared data. Only ports 80 and 443 are published. The database and app have no
host ports. This is a single-host deployment, not a high-availability service.

## Prepare and start

Use a Linux server with Docker Engine, Docker Compose v2, Python 3, persistent
storage, and a DNS hostname pointing to it. Allow inbound TCP 80/443 (UDP 443 is
optional HTTP/3). Obtain this private repository through your normal authenticated
Git access. Build on the server or distribute a private container image; never
publish the private source or deployment secrets in the public Homebrew tap.

From the repository root:

```sh
python3 deploy/team/manage.py init --domain context.example.com --admin owner
python3 deploy/team/manage.py validate
python3 deploy/team/manage.py up
python3 deploy/team/manage.py status
```

`init` creates `deploy/team/.env` with permissions 0600 and independent random
secrets. It refuses to overwrite existing configuration. Read `TEAM_ADMIN_PASSWORD`
from that file privately for the initial sign-in. The backend retains its existing
`UI_DEMO_*` environment names for this bootstrap account; the generated password is
not the development default. Do not rotate those settings casually: retain session
and token peppers with backups. Environment values are visible to Docker host
administrators, so restrict host access. Do not paste `docker compose config`
output into tickets; `manage.py validate` checks silently.

Open `https://context.example.com/app/workspace`. Caddy obtains and renews a public
certificate when DNS and network prerequisites are met. Certificate state persists
in its own volume. Production mode enables Secure cookies and rejects weak secrets.
The app runs as a non-root user, with a read-only root filesystem and a writable
application-data volume. Sessions remain hidden in the default UI.

The API initializes its schema on startup. Provider keys are not included in this
baseline; memory/document storage and MCP do not require chat-provider credentials.
Configure any provider separately before enabling provider-dependent features.

## Connect agents

The remote MCP endpoint is:

```text
https://context.example.com/api/v1/mcp/stream
```

Create a token on this server. A token from a separate local database is not
recognized by a new deployment. On a user's Mac, store their token in an owner-only
file and configure an existing supported local bridge:

```sh
continuwitty integrate claude-desktop --url https://context.example.com --token-file /absolute/path/team.token
continuwitty integrate verify --url https://context.example.com --token-file /absolute/path/team.token
```

Tokens can also be created with `continuwitty token create --url https://context.example.com
--username YOUR_USERNAME --password-env CONTINUWITTY_PASSWORD --name "My agent"
--scope write --expires-in 365 --output /absolute/path/team.token` (one command).
Set the password environment variable privately; do not include it in shell history.
Use `token list` and `token revoke --id TOKEN_ID` with the same account flags.

Other integration targets: `claude`, `codex`, `copilot`, and `vscode`. The CLI only
bridges to the hosted server; users need not start a local server or Postgres.
Use a separate scoped credential per connection. Avoid distributing a global
administrator credential to a team.

Each user signs into `/app/tokens` to create and revoke their own credentials.
Personal tokens can last up to 365 days. Read/write scope and optional project/tool
allowlists narrow the owner's permissions; a token cannot grant project membership
or administrator access. Leaving projects unrestricted also covers future projects
the owner can access. Removing membership blocks access to other members' shared
resources; existing owner access to their own resources follows the normal resource
policy. Revocation or account deactivation blocks subsequent MCP requests. Already
running requests and copies previously retrieved by an agent cannot be recalled.

Administrators can invite new teammates from **Invitations** in the web sidebar.
Choose a new username, one project and viewer/editor access, then privately send the
single-use link. See [team access](team-access.md) for acceptance and revocation.
Existing accounts can be added through Projects → Manage access.
**Current boundary:** the Users screen, service accounts, and the remote profile
picker are subsequent phases. OAuth is deliberately disabled in
this deployment until client registration, audience binding, renewal, and client
compatibility have been reviewed. Clients requiring OAuth cannot yet use this
package directly; supported local bridges use bearer tokens.

## Back up

```sh
python3 deploy/team/manage.py backup --output /secure/backups/continuwitty
```

This briefly stops the app to quiesce writes, creates a custom-format Postgres dump,
archives the application volume, copies the configuration, and restarts the app if
it was running. The `COMPLETE` marker is written only after successful backup.
An incomplete directory must not be treated as a valid backup. The original data is
not deleted. Keep the backup root private and copy successful backups to encrypted
off-host storage with an explicit retention policy. Schedule this command using the
host's scheduler; this package does not install a schedule automatically.

Backups include secrets and private content. The database is authoritative for
accounts, projects, tokens, memories and documents. App data includes audit files
and checkpoints. Caddy certificates are renewable; its volumes are not in this
backup. Record the Git commit/image used for each backup alongside your operational
records.

## Restore to a fresh, isolated instance

Use a backup with `COMPLETE`, and the same application revision initially. Keep the
source deployment stopped or otherwise isolated while testing a recovery; do not
point a public DNS name at an unverified recovery. Use a new Compose project name
and empty volumes. These commands assume a fresh target, not a live database:

```sh
cp /secure/backup/team.env deploy/team/.env
chmod 600 deploy/team/.env
# Define this helper in the current shell; do not change project name later.
team_compose() { docker compose --project-name continuwitty-recovery --env-file deploy/team/.env -f deploy/team/compose.yml "$@"; }
team_compose up -d --wait db
team_compose exec -T db pg_restore -U continuwitty -d continuwitty --exit-on-error --single-transaction < /secure/backup/database.dump
team_compose build app
team_compose run --rm --no-deps -T --entrypoint tar app -C /srv/data -xf - < /secure/backup/app-data.tar
team_compose up -d --wait
```

Use a separate host or unpublished test gateway to avoid conflicting with the live
80/443 listeners. Verify login, projects, a memory/document read, MCP access and
revocation before switching traffic. Do not regenerate the restored peppers:
existing tokens depend on them. Data migration from a macOS native installation is
a separate operation; this package never uploads local user data automatically.

## Upgrade and stop

Back up first, fetch the chosen private repository revision, then run `manage.py up`.
For repeatable releases, deploy a recorded Git revision and retain that image. Test
restoration before relying on image rollback: future schema changes may require a
database restore too. Base images currently use version tags rather than immutable
digests; pin tested digests in your release pipeline when distributing images.

`manage.py stop` keeps all data. Do not run Compose `down --volumes` against a live
instance. Keep the Compose project name stable: changing it creates different
volumes and can make an installation appear empty.

## Validation

`python3 -m unittest discover -s deploy/team -p 'test_*.py'` checks secret creation,
configuration permissions, and backup failure recovery. `smoke.py --help` describes
an HTTPS smoke test for **disposable deployments only**. It creates test records,
checks Secure cookies and bundled assets, and verifies MCP token revocation. Test
CAs can be supplied explicitly without disabling certificate verification.

For reproducible local HTTPS testing, use the supplied test override (Compose
2.24.4+). Pick a free `TEAM_TEST_PORT` and use a separate environment file/project:

```sh
python3 deploy/team/manage.py --env /tmp/team-test.env init --domain test.example.com
export TEAM_TEST_PORT=59443
team_test() { docker compose --project-name continuwitty-team-test --env-file /tmp/team-test.env -f deploy/team/compose.yml -f deploy/team/test-compose.yml "$@"; }
team_test up -d --build --wait
team_test cp gateway:/data/caddy/pki/authorities/local/root.crt /tmp/team-test-ca.crt
python3 deploy/team/smoke.py --disposable --env /tmp/team-test.env --url "https://localhost:$TEAM_TEST_PORT" --ca /tmp/team-test-ca.crt
# Only for this disposable test project:
team_test down --volumes
```

The local test certificate is trusted only by the smoke-test process through its
explicit CA file. It is not installed in the host trust store. The test override
binds only to loopback and does not request a public certificate.
