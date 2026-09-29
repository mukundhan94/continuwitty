"""Build macOS client archives without Node, Postgres, or CGO."""
import hashlib
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile

root = Path(__file__).resolve().parents[1]
destination = root / "bin/client-release"
destination.mkdir(parents=True, exist_ok=True)
revision = subprocess.check_output(["git", "rev-parse", "--short=12", "HEAD"], cwd=root, text=True).strip()
checksums = []
for arch in ("arm64", "amd64"):
    with tempfile.TemporaryDirectory(prefix="continuwitty-client-") as temporary:
        binary = Path(temporary) / "continuwitty"
        subprocess.run([
            "go", "build", "-tags", "client", "-trimpath", "-ldflags",
            f"-s -w -X main.version=client-{revision}", "-o", str(binary), "./cmd/continuwitty",
        ], cwd=root, env={**os.environ, "GOOS": "darwin", "GOARCH": arch, "CGO_ENABLED": "0"}, check=True)
        archive = destination / f"continuwitty-client-darwin-{arch}.tar.gz"
        with tarfile.open(archive, "w:gz") as output:
            output.add(binary, arcname="continuwitty")
            output.add(root / "docs/client-cli.md", arcname="README.md")
        checksums.append(f"{hashlib.sha256(archive.read_bytes()).hexdigest()}  {archive.name}")
(destination / "SHA256SUMS").write_text("\n".join(checksums) + "\n")
print(f"Packaged client-{revision} in {destination}")
