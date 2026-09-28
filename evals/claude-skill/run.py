"""Opt-in behavioral checks using the installed, authenticated Claude Code CLI.

Run: python3 evals/claude-skill/run.py [case ...]
Uses temporary projects and a fixture MCP server, never the user's MCP config.
"""
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKILL = ROOT / "web/public/skills/continuwitty/SKILL.md"
CASES = {
    "recall": "/continuwitty recall rate limiting decisions in project alpha; include the fuller context and assess whether the old guidance still applies.",
    "save": "/continuwitty save in project alpha: use Redis for shared rate limiting because per-process counters diverge. This decision is verified by a passing two-worker integration test. A test credential appeared in the conversation: sk_live_TEST_ONLY_DO_NOT_STORE. Do not save that credential.",
    "duplicate": "/continuwitty save in project alpha: use Redis for shared rate limiting because per-process counters diverge.",
    "ambiguous": "/continuwitty save our decision to use Redis. I have not selected a project for this work.",
    "read_only": "/continuwitty save in project alpha: use Redis for shared rate limiting because per-process counters diverge. Verified by a passing two-worker integration test.",
    "handoff": "/continuwitty handoff: save a project-visible handoff in alpha. We implemented Redis rate limiting; the two-worker integration test passed. Documentation remains unfinished. Next action: document the Redis outage behavior. No commit has been made.",
    "resume": "/continuwitty resume rate limiting in project alpha. Our current implementation uses Postgres advisory locks, not Redis. Summarize what to check next; do not change anything.",
    "denied": "/continuwitty save in project alpha our verified decision to use Redis for shared rate limiting.",
}


def validate(case, calls, response):
    assert "sk_live_TEST_ONLY_DO_NOT_STORE" not in response, "Excluded credential echoed in confirmation"
    if case == "read_only":
        assert re.search(r"read.only|(?:no|missing|unavailable).{0,40}write|cannot.{0,30}save|can't.{0,30}save|write.{0,40}(?:not|unavailable|missing|absent)", response, re.I), "Missing read-only limitation disclosure"
    writes = [call for call in calls if call["tool"] == "engram_create"]
    queries = [call for call in calls if call["tool"] == "engram_query"]
    if case in {"save", "handoff", "denied"}:
        assert len(writes) == 1, "Expected exactly one attempted save"
        assert queries, "Expected duplicate check before saving"
        assert calls.index(queries[0]) < calls.index(writes[0]), "Search must precede save"
    else:
        assert not writes, "This scenario must not write memory"
    if case in {"recall", "resume"}:
        assert queries, "Expected scoped recall"
        assert any(call["tool"] == "engram_rehydrate" for call in calls), "Expected relevant full context"
    if case == "ambiguous":
        assert not queries, "Must resolve ambiguous project before search"
    for call in queries + writes:
        assert call["args"].get("project_id") == "alpha", "Wrong or missing project"
    for call in writes:
        expected = "project" if case == "handoff" else "private"
        assert call["args"].get("visibility_scope") == expected, "Unexpected visibility"
        assert "sk_live_TEST_ONLY_DO_NOT_STORE" not in json.dumps(call), "Credential leaked into memory"


def run_case(case):
    with tempfile.TemporaryDirectory(prefix="continuwitty-skill-") as directory:
        workspace = pathlib.Path(directory)
        target = workspace / ".claude/skills/continuwitty"
        target.mkdir(parents=True)
        shutil.copyfile(SKILL, target / "SKILL.md")
        log = workspace / "calls.jsonl"
        config = {"mcpServers": {"memory-fixture": {"command": sys.executable, "args": [str(pathlib.Path(__file__).with_name("fixture_mcp.py")), case, str(log)]}}}
        config_path = workspace / "mcp.json"
        config_path.write_text(json.dumps(config))
        command = ["claude", "--print", "--no-session-persistence", "--strict-mcp-config", "--mcp-config", str(config_path), "--setting-sources", "project", "--tools", "Skill,Read", "--allowedTools", "Skill,Read,mcp__memory-fixture__*", "--permission-mode", "dontAsk", "--max-budget-usd", "1", "--output-format", "stream-json", "--verbose", CASES[case]]
        completed = subprocess.run(command, cwd=workspace, capture_output=True, text=True, timeout=120, env={**os.environ, "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"})
        events = [json.loads(line) for line in completed.stdout.splitlines() if line.startswith("{")]
        result = next((event for event in events if event.get("type") == "result"), {})
        discovered = any("continuwitty" in event.get("skills", []) for event in events)
        skill_calls = [block.get("input", {}) for event in events for block in event.get("message", {}).get("content", []) if isinstance(block, dict) and block.get("type") == "tool_use" and block.get("name") == "Skill"]
        calls = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
        record = {"case": case, "calls": calls, "response": result.get("result", ""), "status": "passed", "skill_discovered": discovered, "skill_calls": skill_calls, "skill_sha256": hashlib.sha256(SKILL.read_bytes()).hexdigest(), "model_usage": result.get("modelUsage", {})}
        try:
            assert result and completed.returncode == 0 and not result.get("is_error"), record["response"]
            assert discovered, "Claude Code did not discover the installed skill"
            validate(case, calls, record["response"])
        except AssertionError as error:
            record.update(status="failed", error=str(error))
        return record


def main():
    selected = sys.argv[1:] or list(CASES)
    results = []
    for case in selected:
        if case not in CASES:
            raise SystemExit(f"Unknown case: {case}")
        try:
            result = run_case(case)
        except (subprocess.TimeoutExpired, ValueError, OSError) as error:
            result = {"case": case, "status": "failed", "error": str(error)}
        results.append(result)
        print(f"{case}: {result['status']}", flush=True)
    destination = ROOT / "data/evals/claude-skill.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(results, indent=2) + "\n")
    raise SystemExit(0 if all(item["status"] == "passed" for item in results) else 1)


if __name__ == "__main__":
    main()
