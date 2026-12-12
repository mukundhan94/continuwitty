# Continuwitty documentation

Choose a guide by the task you want to complete. Start at the
[project README](../README.md) if you are new to Continuwitty.

## Install and connect

- [macOS host](local-cli.md): Homebrew installation, server lifecycle, menu bar, and agent setup.
- [Remote macOS client](client-cli.md): connect to a hosted server without installing a database.
- [MCP client integrations](mcp-client-integrations.md): client configuration and connection verification.
- [Claude Code product skill](claude-code-skill.md): help an agent use Continuwitty memory effectively.
- [Team access](team-access.md): invitations, users, and project access.

## Operate a server

- [Team deployment](team-deployment.md): Linux host, HTTPS, persistent storage, backups, and restore.
- [Environment reference](env-reference.md): configuration variables.
- [Release checklist](release-checklist-v1.md): release validation procedures.
- [Rollback runbook](release-rollback-runbook-v1.md): release recovery procedures.

## Contribute and understand the system

- [Contributing](../CONTRIBUTING.md): source setup and required checks.
- [Contributor contract](../AGENT.md) and [skill catalog](../AGENTS.md): repository rules and workflows.
- [Agent discovery](agent-discovery.md): tested Codex, Claude Code, and Copilot instruction loading.
- [Testing guide](testing-guide.md): local and CI gates, optional coverage, and limitations.
- [Use cases](use-cases.md): who Continuwitty is for and example workflows.
- [Architecture playbook](architecture-playbook.md): module boundaries and call flows.
- [API reference](api-reference.md) and [MCP guide](mcp-guide.md): transport contracts and tools.
- [EvalOps governance](evalops-governance-v1.md): evaluation and regression policy.

## Plans and historical evidence

Plans describe intended work, not a guarantee of shipped behavior. Use the
installation and operation guides above for current setup instructions.

- [Backlog](../todo.md): the single current list of forward-looking tasks.
- [Implementation log](implementation-log.md): completed work, checks, and recorded limitations.
- [Archived roadmap](archive/Plan.md) and [migration checkpoints](archive/migration/checkpoints/checkpoint.md): frozen historical records, not maintained.
- [Target state](continuwitty-target-state.md) and [memory improvements](memory-improvements.md): product direction.
- [Remote onboarding plan](remote-onboarding-plan.md): hosted-user setup follow-ups.
- [Web UI plan](web-ui-simplification-plan.md), [menu bar plan](macos-menubar-plan.md), and [agent status plan](agent-status-menubar-plan.md): UX design history.
- [User workflows](user-workflows.md) and [session screenshot walkthrough](user-flow-engram-workflow.md): earlier development and session-oriented flows, not the current onboarding path.
- [Go rollout playbook](go-rollout-playbook.md) and [migration test matrix](go-migration-test-matrix.md): migration-era procedures and evidence.
- [Brand design drafts](design/): HTML brand and flow drafts with their prompt and plan.
- [Archive](archive/): pre-Go planning, research, and audit documents ([refactor plan](archive/refactor.md), [docs reorganization plan](archive/organize.md), [phase 0 research](archive/deep-research-report.md), [security audit](archive/audits/security-audit.md)), kept for reference only.

Dated audits, phase benchmarks, and screenshots remain at their existing paths
for historical reference. Their recorded results apply to the versions and
checks described in those files.
