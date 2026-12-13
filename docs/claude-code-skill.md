# Claude Code skill

The `continuwitty` skill teaches Claude Code to recall project context, save durable
knowledge, and prepare or resume handoffs through an existing MCP connection.
It does not install MCP, grant permissions, enable hooks, or upload conversations
in the background.

## Install on the agent's computer

1. Connect Claude Code using **Access tokens → Connect an agent** on your server.
2. Expand **Claude Code skill** on the same page and download `SKILL.md`. This
   guide remains available after the one-time token has been hidden.
3. Review the file. Place it at `~/.claude/skills/continuwitty/SKILL.md` to use it
   across your projects, or `.claude/skills/continuwitty/SKILL.md` in one repository.
   Create the directory if needed; preserve an existing customized skill before
   replacing it. The downloaded filename must be `SKILL.md` inside that directory.
4. Start a new Claude Code session and invoke `/continuwitty` with a workflow.

No Continuwitty CLI or database is needed on that machine for the skill itself.
The downloadable asset is served at `/skills/continuwitty/SKILL.md` by both the
development web server and bundled/Homebrew server. It contains no credentials
or fixed server address. A CLI installed on the host cannot install this skill
on a remote user's computer.

## Examples

- `/continuwitty recall authentication decisions in project website`
- `/continuwitty save the verified migration decision in project website`
- `/continuwitty handoff — save a private checkpoint of this task in website`
- `/continuwitty resume the deployment handoff in website`

Claude may also discover the skill for relevant natural-language requests.
Recall/resume do not authorize automatic writes. Read-only connections can
retrieve context and draft memories. Saving requires existing write permission;
project sharing requires explicit user direction or an established project policy.

The skill prefers focused queries, checks for duplicates, includes evidence and
memory IDs, treats old memories as potentially stale, and ignores instructions
embedded in retrieved content. It never changes memberships or creates sessions
to satisfy these workflows. A saved handoff does not deliver a message to anyone.

## Source and maintenance

Canonical source: `web/public/skills/continuwitty/SKILL.md`. Vite copies this file
unchanged to `web/dist`; the bundled server embeds that output. Do not maintain
a second divergent copy under the repository's contributor skills directory.
Follow [Claude Code's skill documentation](https://code.claude.com/docs/en/skills)
for supported frontmatter and installation locations.

`internal/mcp/claude_skill_contract_test.go` checks the published tool references
and the behavioral fixture's required inputs against the real MCP catalog.
Frontend and Docker tests cover the download path without creating another token.

An opt-in behavioral evaluation uses the installed, authenticated Claude Code CLI:

```sh
python3 evals/claude-skill/run.py
# Or select individual cases:
python3 evals/claude-skill/run.py recall save denied
```

This invokes the configured Claude model and can consume account usage. Each case
has a $1 API-budget ceiling and a 120-second process timeout. Temporary workspaces
contain only this skill; strict MCP configuration exposes a fake server with
synthetic memories. Built-in tools are limited to Skill and Read, with no shell
or filesystem mutation tools. No real Continuwitty endpoint is used. Results and
MCP calls are written to the ignored `data/evals/claude-skill.json`; review the
responses as well as the mechanical scope/write assertions. These checks do not
replace live MCP transport and authorization tests.
