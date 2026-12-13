#!/usr/bin/env bash
# Runs Go tests tagged `integration` against a real pgvector Postgres.
# Uses CONTINUWITTY_INVITATION_TEST_DATABASE_URL when set (CI service container);
# otherwise starts a disposable local container and removes it on exit.
set -euo pipefail
cd "$(dirname "$0")/.."

image="${CONTINUWITTY_INTEGRATION_PG_IMAGE:-pgvector/pgvector:pg16}"
url_var=CONTINUWITTY_INVITATION_TEST_DATABASE_URL

files=$(grep -rl --include='*_test.go' '^//go:build integration' cmd internal || true)
if [ -z "$files" ]; then
  echo "no files tagged //go:build integration found" >&2
  exit 1
fi
packages=$(for f in $files; do echo "./$(dirname "$f")"; done | sort -u)
tests=$(grep -ho '^func Test[A-Za-z0-9_]*' $files | sed 's/^func //' | sort -u | paste -sd'|' -)

container=""
cleanup() {
  if [ -n "$container" ]; then
    docker rm -f "$container" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if [ -z "${!url_var:-}" ]; then
  if ! command -v docker >/dev/null 2>&1; then
    echo "$url_var is not set and docker is unavailable; cannot start a disposable Postgres" >&2
    exit 1
  fi
  container=$(docker run -d --rm \
    -e POSTGRES_USER=continuwitty_test \
    -e POSTGRES_PASSWORD=continuwitty_test \
    -e POSTGRES_DB=continuwitty_test \
    -p 127.0.0.1::5432 "$image")
  for _ in $(seq 1 60); do
    if docker exec "$container" pg_isready -h 127.0.0.1 -U continuwitty_test -d continuwitty_test >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 1
  done
  if [ -z "${ready:-}" ]; then
    echo "disposable Postgres did not become ready" >&2
    docker logs "$container" >&2 || true
    exit 1
  fi
  port=$(docker port "$container" 5432/tcp | head -n1 | sed 's/.*://')
  export "$url_var=postgres://continuwitty_test:continuwitty_test@127.0.0.1:${port}/continuwitty_test?sslmode=disable"
fi

log=$(mktemp)
trap 'cleanup; rm -f "$log"' EXIT
set +e
go test -tags integration -count=1 -v -run "^(${tests})\$" $packages 2>&1 | tee "$log"
status=${PIPESTATUS[0]}
set -e
if [ "$status" -ne 0 ]; then
  exit "$status"
fi
if grep -q -- '--- SKIP' "$log"; then
  echo "integration tests must not skip" >&2
  exit 1
fi
if ! grep -q -- '--- PASS' "$log"; then
  echo "no integration tests ran" >&2
  exit 1
fi
