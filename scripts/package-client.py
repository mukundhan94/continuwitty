"""Build macOS client archives without Node, Postgres, or CGO."""
import argparse
import hashlib
import json
import re
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile

root = Path(__file__).resolve().parents[1]
destination = root / "bin/client-release"
destination.mkdir(parents=True, exist_ok=True)
revision = subprocess.check_output(["git", "rev-parse", "--short=12", "HEAD"], cwd=root, text=True).strip()
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--version", help="public release version, e.g. 0.1.0; requires a clean checkout")
options = parser.parse_args()
if options.version and not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", options.version):
    parser.error("version must be MAJOR.MINOR.PATCH")
if options.version and subprocess.check_output(["git", "status", "--porcelain"], cwd=root):
    parser.error("commit all changes before packaging a public release")
version = f"client-{options.version}+{revision}" if options.version else f"client-{revision}"
checksums = []
for arch in ("arm64", "amd64"):
    with tempfile.TemporaryDirectory(prefix="continuwitty-client-") as temporary:
        binary = Path(temporary) / "continuwitty"
        subprocess.run([
            "go", "build", "-tags", "client", "-trimpath", "-ldflags",
            f"-s -w -X main.version={version}", "-o", str(binary), "./cmd/continuwitty",
        ], cwd=root, env={**os.environ, "GOOS": "darwin", "GOARCH": arch, "CGO_ENABLED": "0"}, check=True)
        archive = destination / f"continuwitty-client-darwin-{arch}.tar.gz"
        with tarfile.open(archive, "w:gz") as output:
            output.add(binary, arcname="continuwitty")
            output.add(root / "docs/client-cli.md", arcname="README.md")
        checksums.append(f"{hashlib.sha256(archive.read_bytes()).hexdigest()}  {archive.name}")
(destination / "SHA256SUMS").write_text("\n".join(checksums) + "\n")
(destination / "SOURCE.json").write_text(json.dumps({"version": version, "source_commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()}, indent=2) + "\n")
print(f"Packaged {version} in {destination}")
