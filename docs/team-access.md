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
Revoking a link does not revoke an accepted account's access. Account deactivation
currently uses `PATCH /api/v1/users/{user_id}`; a Users screen is the next phase.

Links become unavailable when expired, revoked, consumed, or while the inviting
administrator is inactive/demoted or the project is archived. Issue a replacement
if a link is lost. Multiple invitations for the same new username may exist; only
the first successful account creation can succeed, and other links cannot modify
that account. Revoke superseded links to keep the list clear.

## Validation

`make check`, `make web-check`, and `make acceptance-test-docker` cover the normal
workflow. Repository tests additionally exercise real Postgres expiry, concurrency,
rollback, and idempotent schema initialization. Point the explicit test variable at
a disposable pgvector database (never an existing user's database):

```sh
CONTINUWITTY_INVITATION_TEST_DATABASE_URL='postgres://USER:PASSWORD@localhost:PORT/TEST_DB?sslmode=disable' \
  go test ./internal/repository -run TestInvitationDatabase -count=1 -v
```
