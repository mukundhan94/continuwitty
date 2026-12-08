# Verify contributor instruction and skill discovery

Launch coding clients from the repository root. Contributor workflows live in
`skills/`; the downloadable product skill is a separate file under
`web/public/skills/continuwitty/`.

## Shared files

| File | Purpose |
| --- | --- |
| `AGENTS.md` | Repository entry point and canonical skill catalog. It directs agents to read `AGENT.md`; that sentence is not an automatic import in Codex or Copilot. |
| `AGENT.md` | Operational contract. |
| `CLAUDE.md` | Imports both shared instruction files for Claude, including workspaces with an ancestor `CLAUDE.md`. |
| `.github/copilot-instructions.md` | Copilot entry point referencing the shared contract and catalog. |
| `.agents/skills` | Relative symlink to `../skills` for Codex discovery. |
| `.claude/skills` | Existing relative symlink to `../skills` for Claude and Copilot discovery. |
| `.claude/agents` | Existing relative symlink to `../agents`; Claude discovers Sentinel here. |

Do not duplicate skill bodies in client-specific directories. Keep YAML metadata
typed correctly: `argument-hint: "[file-or-action]"` is a string; the same value
without quotes is a YAML sequence.

## Deterministic repository gate

Run `make instruction-check` to catch metadata, catalog, reference, import, and
discovery-link drift without installed clients. The same check runs through
`make check` in CI. It does not replace the client checks below. See
[testing guide](testing-guide.md) for scope and failure cases.

## Checks from the repository root

These inspect discovery without requesting model output:

```sh
codex --version
codex debug prompt-input
copilot --version
copilot instruction list --json
copilot skill list --json
claude --version
```

`codex debug prompt-input` prints assembled context locally. Inspect it privately;
it may include personal instructions. Confirm the repository catalog and all
contributor skills appear. Codex may render skill locations using root aliases.
Do not publish the raw context dump.

In an interactive Claude session, use `/context all` to inspect memory files and
`/agents` to inspect agent definitions. Confirm `CLAUDE.md`, `AGENTS.md`, and
`AGENT.md` are present. The SDK's initialize response lists skill commands and
agents; its context-usage response lists memory files. Neither listing proves
that a model follows an instruction.

For Copilot, confirm the instruction list includes `AGENTS.md` and
`.github/copilot-instructions.md`. Compare the skill names to `skills/*/SKILL.md`,
check enabled state, and inspect loader warnings as well as the exit code.
A listed instruction that says to read another file does not prove that second
file has already been loaded.

## Verified on macOS, 2026-12-08

| Client | Before changes | After changes |
| --- | --- | --- |
| Codex CLI 0.166.0 | Repository `AGENTS.md` appeared in rendered context; no repository skills were listed. | App-server `skills/list` discovered all 18 skills once from root and `internal/`. Rendered context included the catalog and 18 skill entries. |
| Claude Code 2.1.314 | Initialize metadata listed 18 skills and Sentinel; context metadata listed user/workspace instructions but no repository instructions. | From root, context metadata included `CLAUDE.md`, `AGENTS.md`, and `AGENT.md`. All 18 skills and Sentinel remained discoverable. |
| Copilot CLI 1.0.103 | Both instruction entry points were listed; only 16 skills loaded. CodeScene had a non-string argument hint and Docker acceptance lacked frontmatter. | All 18 skills loaded once and enabled from root. From `internal/`, the same 18 appeared with source `inherited`. Both instruction entry points remained listed. |

Codex probes used a temporary `CODEX_HOME`, leaving personal configuration untouched.
Claude probes used project settings, disabled hooks, no MCP servers, no saved
session, and only initialize/context-usage control requests. No user prompt or
model turn was sent. Copilot probes used its read-only list commands with existing
configuration. These results cover those configurations, not every personal policy,
IDE extension, desktop integration, or model's compliance.

### Claude subdirectory limitation

Starting the same Claude metadata probe in `internal/` listed the ancestor root
`CLAUDE.md` but did not expand its two imports. Starting at the repository root
expanded both. Use the root as the launch directory; do not assume nested startup
has loaded the full contract. External-import approval is a possible explanation,
consistent with Claude's documented import restrictions, but was not tested by
changing trust settings. Do not weaken trust settings as a discovery workaround.

Sentinel was discovered as a Claude agent, not a `/sentinel` skill command. Its
presence was not established as a native Codex or Copilot custom agent. Those
clients can read `agents/sentinel.md` when explicitly requested.

## Sources and interpretation

- [Codex skill discovery](https://learn.chatgpt.com/docs/build-skills): repository `.agents/skills` locations and symlink support.
- [Codex app-server](https://learn.chatgpt.com/docs/app-server): `skills/list` and cache refresh.
- [Claude project instructions](https://code.claude.com/docs/en/memory): conditional `AGENTS.md` loading, imports, and ancestor instruction files.
- [Copilot CLI skills](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills): supported project skill directories and required metadata.

Use observed client results when documentation and behavior differ. Repeat the
checks after client upgrades. Keep discovery validation separate from behavioral
evaluations, which may require paid model calls and explicit approval.
