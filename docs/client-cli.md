# Remote macOS client

The client edition connects agents on your Mac to an existing Continuwitty server.
It includes the stdio MCP bridge, agent configuration/inspection/verification,
and import of an existing personal token. It cannot start a server, read the
host's administrator credentials, run the menu bar app, or manage a database.
Direct HTTP-capable agents can also connect without this CLI.

## Install with Homebrew

```sh
brew install mukundhan94/continuwitty/continuwitty-client
continuwitty-client --help
```

The public tap downloads checksum-pinned Apple Silicon or Intel binaries. No
private-source access, Go, Node, or Postgres is required. The command is named
`continuwitty-client`, so it can coexist with the full `continuwitty` host.
Upgrade with `brew upgrade continuwitty-client`.

Public releases are hosted in
[mukundhan94/homebrew-continuwitty](https://github.com/mukundhan94/homebrew-continuwitty/releases).
They include archives, SHA256 checksums, and source commit metadata. Builds are
not Developer ID signed or notarized. macOS 13 or newer is required.

For maintainers, `make client-package` creates development archives;
`python3 scripts/package-client.py --version MAJOR.MINOR.PATCH` requires a clean
committed checkout for a public release. Publish its files to the public tap,
then pin the two checksums in the public tap’s `Formula/continuwitty-client.rb`. Test installation,
MCP registration paths, and coexistence with the host before announcing a release.
The archive's executable is named `continuwitty`; the formula installs it as
`continuwitty-client`. CI artifacts in the private source repository are separate
from public releases.

## Connect with an existing token

1. Sign in to the hosted app and open **Access tokens**. Create a personal token
   for the intended project with read or read/write access, up to one year.
2. Copy the token and import it without placing the secret in a command argument:

   ```sh
   pbpaste | continuwitty-client token import --output "$HOME/.config/continuwitty/team.token"
   ```

   Clear the clipboard afterwards. The output file is created with owner-only
   permissions and is never overwritten. Import checks syntax only; it does not
   prove the token is active or belongs to a particular server.
3. Verify access using the actual server URL:

   ```sh
   continuwitty-client integrate verify --url https://memory.example.com \
     --token-file "$HOME/.config/continuwitty/team.token"
   ```

4. Preview and then apply the client configuration:

   ```sh
   continuwitty-client integrate claude --url https://memory.example.com \
     --token-file "$HOME/.config/continuwitty/team.token" --dry-run
   continuwitty-client integrate claude --url https://memory.example.com \
     --token-file "$HOME/.config/continuwitty/team.token"
   ```

   Targets: `claude` (Claude Code), `claude-desktop`, `codex`, `copilot`, `vscode`.
   Only the file path is stored in agent configuration. Keep that file private and
   the binary at the same path. Native client version compatibility is a separate
   check; a generated configuration alone does not prove an agent connected.
5. Restart the agent or reload MCP connections. `integrate status` inspects saved
   configuration; `integrate verify --agent claude` checks its endpoint and token.
   Neither command proves the agent currently has a live connection.

Remote endpoints require HTTPS. HTTP is accepted only for loopback addresses;
an HTTP LAN/Tailscale address supported by the web UI is not accepted by this CLI.
The same restriction applies to the full host's MCP bridge.

Every supported command has `--help`; try `continuwitty-client help token import`.
Token import also works in the full host edition. Browser pairing, Keychain
storage, and named profiles are planned; there is no `login` command yet. Revoke
personal tokens on the server's Access tokens page when no longer needed.
