---
name: codescene
description: Analyze and improve code health using CodeScene MCP tools. Use when the user mentions code health, code smells, technical debt, refactoring, or CodeScene.
user-invocable: true
argument-hint: "[file-or-action]"
---

# CodeScene Code Health

Analyze code health, fix approved issues, and validate changes using CodeScene's MCP tools.
Read `AGENT.md` first. Its scope and approval rules apply to every workflow below.
An audit or review does not authorize edits, commits, pushes, or paid evaluations.
Discover available tools and their schemas; hotspot/goal tool names may differ
from the conceptual names below. Report unavailable capabilities rather than guessing.

## Usage

```
/codescene                          # Run pre-commit safeguard on current changes
/codescene review path/to/file      # Deep review a specific file
/codescene hotspots                 # List technical debt hotspots
/codescene fix path/to/file         # Review, fix, and test a file
/codescene goals                    # Show technical debt goals
```

## Workflow

Follow these steps based on the action requested:

### Default (no args or `check`): Pre-commit safeguard

1. Call `pre_commit_code_health_safeguard` to validate uncommitted changes
2. If code health regressed, report the issues clearly
3. Suggest specific fixes for each regression

### `review <file>`: Deep code health review

1. Call `code_health_review` on the specified file
2. Report the code health score and all identified issues
3. List each issue with its location and severity
4. Suggest concrete fixes ordered by impact

### `hotspots`: Technical debt hotspots

1. Call `list_technical_debt_hotspots` to find high-risk areas
2. Present results as a prioritized table: file, score, change frequency
3. Recommend which files to address first (worst score + most changed)

### `goals`: Technical debt goals

1. Call `list_technical_debt_goals`
2. Present active goals and progress

### `fix <file>`: Review, fix, and test

Use this workflow only for explicitly approved fixes within a named scope:

1. **Review** - Call `code_health_review` on the target file. Note the starting score.
2. **Read** - Read the file to understand the code.
3. **Plan fixes** - From the review results, pick the highest-impact issues to fix. Focus on:
   - Complex conditionals (simplify or extract)
   - Long functions (extract a named responsibility only when it improves understanding)
   - Deep nesting (flatten with early returns)
   - Code duplication (extract shared logic)
   - Naming issues (rename for clarity)
4. **Apply fixes** - Edit the file. Make small, focused changes. Do NOT change behavior.
5. **Validate** - Call `pre_commit_code_health_safeguard` and inspect the findings. Investigate regressions; do not accept a lower score for changed supported code.
6. **Test** - Run the project's test suite to ensure nothing broke:
   - Use focused checks during edits and the applicable gates in `AGENT.md` before committing.
   - If tests fail, revert the breaking change and try a different approach.
7. **Report** - Show before/after scores and what changed.

Stop when the approved maintenance problem is resolved. An unchanged score is not a score gain and does not require more edits. After at most three unsuccessful approaches to a problem, report it as blocked. Do not keep refactoring only to reach a numerical target.

## Rules

- Never change observable behavior. Refactoring only.
- Make small, incremental edits. Re-validate after every 3-5 changes.
- Use scores to support prioritization, not as proof of correctness or a mandate to rewrite every file. Report unsupported and unanalyzed files explicitly.
- If automated refactoring is available, review its proposed diff against the approved scope and behavior checks before accepting it.
- Always run tests after making changes.
- Report measured scores alongside concrete findings. A score of 10.0 does not establish absence of defects.
- A safeguard with no findings does not establish repository-wide health, especially for unsupported file types.
- Commit locally only when authorized, stage explicit paths, and ask separately before every push.
