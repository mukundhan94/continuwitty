# CodeScene repository audit — 2026-09-26

Credentials were loaded from the user's `~/.zshrc` into subprocesses without
printing or storing them. `cs review --output-format json` was attempted once
for every tracked text file, including the checked-in Langfuse tree. The CSV
records every one of the 3,794 tracked paths at the start of the audit.

| Result | Files |
| --- | ---: |
| Scored | 2,465 |
| Supported format, no scorable code | 290 |
| Unsupported format (including SQL, Markdown, YAML, JSON) | 967 |
| Binary, skipped | 70 |
| Symlink, skipped | 2 |

All 967 CLI errors were the same unsupported-file-format diagnostic. No
supported source file failed authentication or analysis. This measures code
maintainability, not security, correctness, or runtime performance.

## CLI cleanup

The initial scan found four new CLI files below 9. Extracted command routing,
credential loading, token validation, asset routing, database lifecycle helpers,
and JSON-RPC frame processing without changing their behavior. Targeted reviews
were repeated only for the changed files after cleanup.

| File | Initial | Final |
| --- | ---: | ---: |
| `internal/cli/run.go` | 7.38 | 9.09 |
| `internal/cli/serve.go` | 8.79 | 9.02 |
| `internal/cli/stdio.go` | 8.67 | 9.68 |
| `internal/cli/token.go` | 8.09 | 9.38 |

Every new CLI, managed-database, and local-state source/test file now scores
at least 9. Remaining findings include long orchestration methods and argument
counts; the scores do not imply an absence of maintainability debt.

## Existing debt

Six application files remain below 9:

| File | Score |
| --- | ---: |
| `acceptance-tests/src/steps/engram-auto-metadata-mock.steps.ts` | 7.78 |
| `acceptance-tests/src/steps/lifecycle-mock.steps.ts` | 7.87 |
| `acceptance-tests/src/steps/mcp-token-auth-mock.steps.ts` | 8.52 |
| `internal/repository/engram.go` | 8.81 |
| `internal/repository/engram_unit_test.go` | 8.81 |
| `web/src/api/mcpClient.ts` | 8.83 |

The checked-in `langfuse/` tree has 333 of 1,781 scored files below 9, including
generated code. These pre-existing files were inspected but not refactored in
the CLI packaging phase. See the CSV for all scores and finding categories.

## Validation

- CodeScene MCP pre-commit safeguard, launched with the refreshed shell
  environment: passed; all four refactored files improved.
- `make check`: passed (Go formatting, vet, tests, and evals).
- CLI regression tests: passed after both refactor iterations.
- Embedded CLI build and `scripts/cli-smoke.py`: passed against native Postgres,
  including web UI, token lifecycle, two-client MCP context sharing, and shutdown.
- Graphify regenerated its graph, but HTML rendering still fails because the
  graph exceeds the visualization node limit (12,040 nodes).

The four previous implementation commits were local only. Their authors and
committers are corrected to `mukundhan94` with the verified GitHub noreply email
before a normal, non-force push. No published history is rewritten.
