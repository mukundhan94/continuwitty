# Invite teammates

Sign in as an administrator and open **Invitations**. Choose a new username, a
project and viewer/editor access. Links last 1–7 days and work once. Copy the link
when it appears and send it privately; the server stores only its hash and cannot
show it again. Anyone holding it can create the named account. No email is sent
and the app does not verify the recipient's identity.

The recipient must be able to reach this server. A localhost link works only on
the same machine; team deployment needs a reachable HTTPS hostname. The recipient
sets a password, then signs in explicitly. **Access tokens** lets them create
personal credentials for their agents. See [deployment](team-deployment.md) for
remote CLI setup.

Viewer project access can read shared context. Editor access can also add context.
Private resources remain private under the existing access policy. Invited accounts
cannot create projects or administer the server. Administrators can grant other
project memberships later through **Projects → Manage access**.

Use a new username. Invitations cannot change the password or permissions of an
existing account. To add an existing teammate, manage their project membership.
Pending links can be revoked from Invitations; accepted links cannot be used again.
Revoking a link does not revoke an accepted account's access. Account deactivation is available in **Users**.

Links become unavailable when expired, revoked, consumed, or while the inviting
administrator is inactive/demoted or the project is archived. Issue a replacement
if a link is lost. Multiple invitations for the same new username may exist; only
the first successful account creation can succeed, and other links cannot modify
that account. Revoke superseded links to keep the list clear.

## Validation

`make check`, `make web-check`, and `make acceptance-test-docker` cover the normal
workflow. Repository tests additionally exercise real Postgres expiry, concurrency,
rollback, and idempotent schema initialization. Point the explicit test variable at
a disposable pgvector database (never an existing user's database). `make
test-integration` starts one in Docker; to use your own:

```sh
CONTINUWITTY_INVITATION_TEST_DATABASE_URL='postgres://USER:PASSWORD@localhost:PORT/TEST_DB?sslmode=disable' \
  make test-integration
```

## Manage accounts

Administrators can open **Users** to search all usernames, filter active/inactive
accounts, and browse 50 accounts per page. Role changes and deactivation require
confirmation. The current account cannot change its own role/status from this UI;
another administrator can do so. The server rejects removing its last active
administrator with HTTP 409, including concurrent changes.

**Member** (`viewer`) uses existing projects; **Creator** (`analyst`) can also
create projects; **Administrator** (`admin`) has full server access. Project
viewer/editor membership separately controls reading or contributing shared context.
Use **Manage project access** to open Projects and edit those memberships.

Deactivation blocks sign-in, session requests, and subsequent MCP requests.
Memberships and credentials are retained. Reactivation restores access through
existing unexpired, unrevoked credentials; revoke tokens separately if they must
never work again. Role changes affect subsequent MCP authorization as well.

The same disposable database test setup above runs administrator concurrency and
search/pagination coverage with `go test ./internal/repository -run TestUserDatabase -count=1 -v`.

## Share invitations with another machine

In **Invitations → Server address**, enter the reachable origin of this same
Continuwitty server, for example `https://context.example.com` or
`http://your-mac.local:8000`. The generated link uses that address even when you
administer the app through localhost. The browser remembers the address for later
invitations; it never saves the invitation secret with that preference.

For a trusted LAN, stop the existing local server and restart with:

```sh
continuwitty serve --host 0.0.0.0 --port 8000
```

Set Server address to your Mac's reachable hostname or LAN IP and port. Both
machines must have a network route to each other, and the Mac's firewall must
permit the server connection. `0.0.0.0` is a listening address, not a destination;
`localhost` and `127.0.0.1` on the recipient's machine point to that recipient.
Before sharing, open the chosen address on the teammate's machine to check access.

For access beyond a trusted LAN, use the HTTPS [team deployment](team-deployment.md)
or a VPN/reverse proxy configured for this same server. Editing the field does not
configure DNS, TLS, a tunnel, port forwarding, or firewall rules. The default CLI
listener remains loopback-only. Links do not transfer accounts to another server.
After acceptance, sign in and create a personal MCP token at the same address; use
that address as the remote CLI integration's `--url`.
