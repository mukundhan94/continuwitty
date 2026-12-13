"""Fail if the remote-only CLI links host runtime packages."""
import subprocess

packages = subprocess.check_output(
    ["go", "list", "-tags", "client", "-deps", "./cmd/continuwitty"], text=True
).splitlines()
forbidden = (
    "engram/internal/server", "engram/internal/localdb", "engram/internal/repository",
    "engram/internal/providers", "engram/web", "engram/db", "github.com/jackc/",
)
violations = [name for name in packages if name.startswith(forbidden)]
if violations:
    raise SystemExit("Client includes host dependencies: " + ", ".join(violations))
print("Client dependency boundary passed")
