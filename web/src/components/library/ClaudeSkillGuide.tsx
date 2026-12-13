import { Message, Panel, Stack } from './styles'

export function ClaudeSkillGuide() {
  return <Panel id="claude-skill"><details><summary>Claude Code skill — remember and resume useful context</summary><Stack>
    <p>Teach Claude when to recall decisions, save useful knowledge, and prepare a handoff. Connect the MCP server first; this skill uses that connection and contains no credentials.</p>
    <a href="/skills/continuwitty/SKILL.md" download="SKILL.md">Download Claude Code skill</a>
    <Message>Review the downloaded file, then place it at <code>~/.claude/skills/continuwitty/SKILL.md</code> on the computer running Claude Code. Create the folders if needed. Keep a copy of an existing skill before replacing it.</Message>
    <Message>For one repository, use <code>.claude/skills/continuwitty/SKILL.md</code> instead. The Continuwitty CLI is not required to install the skill.</Message>
    <p>Start a new Claude Code session and try:</p>
    <ul><li><code>/continuwitty recall authentication decisions</code></li><li><code>/continuwitty save</code></li><li><code>/continuwitty handoff</code></li><li><code>/continuwitty resume deployment</code></li></ul>
    <Message>Claude can also choose the skill for relevant requests. Installing it does not enable background saving or grant additional access. Read-only tokens support recall and handoff drafts.</Message>
  </Stack></details></Panel>
}
