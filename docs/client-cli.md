# Remote macOS client

The client edition connects agents on your Mac to an existing Continuwitty server.
It includes the stdio MCP bridge, agent configuration/inspection/verification,
and import of an existing personal token. It cannot start a server, read the
host's administrator credentials, run the menu bar app, or manage a database.
Direct HTTP-capable agents can also connect without this CLI.

## Distribution status

`make client-package` produces Apple Silicon (`arm64`) and Intel (`amd64`)
archives under `bin/client-release`, with a `SHA256SUMS` file. The macOS CLI
workflow uploads them as a private-repository CI artifact. Building uses Go only;
running the binaries requires neither Go, Node, nor Postgres. These are currently
test artifacts, not notarized public releases. A public binary release and a
separate checksum-pinned Homebrew formula remain pending. The existing
`brew install mukundhan94/continuwitty/continuwitty` still installs the full host.

Each archive contains a binary named `continuwitty`. Keep a test client in a
separate directory rather than replacing an existing host installation. Use its
absolute path until public installation is available. The examples below assume
that the client binary has been placed on PATH.

## Connect with an existing token

1. Sign in to the hosted app and open **Access tokens**. Create a personal token
   for the intended project with read or read/write access, up to one year.
2. Copy the token and import it without placing the secret in a command argument:

   ```sh
   pbpaste | continuwitty token import --output "$HOME/.config/continuwitty/team.token"
   ```

   Clear the clipboard afterwards. The output file is created with owner-only
   permissions and is never overwritten. Import checks syntax only; it does not
   prove the token is active or belongs to a particular server.
3. Verify access using the actual server URL:

   ```sh
   continuwitty integrate verify --url https://memory.example.com \
     --token-file "$HOME/.config/continuwitty/team.token"
   ```

4. Preview and then apply the client configuration:

   ```sh
   continuwitty integrate claude --url https://memory.example.com \
     --token-file "$HOME/.config/continuwitty/team.token" --dry-run
   continuwitty integrate claude --url https://memory.example.com \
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

Every supported command has `--help`; try `continuwitty help token import`.
Token import also works in the full host edition. Browser pairing, Keychain
storage, and named profiles are planned; there is no `login` command yet. Revoke
personal tokens on the server's Access tokens page when no longer needed.
