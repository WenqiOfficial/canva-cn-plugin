"""Compare GitHub's release asset metadata to the published SHA256SUMS and lock."""
import hashlib
import json
from pathlib import Path
import re
import sys


def verify_release(lock, release, checksums):
    tag = "v" + lock["version"]
    if release["tag_name"] != tag or release["draft"] or release["prerelease"]:
        raise ValueError(f"Expected published release {tag}")

    expected = {f"canva-cn-{client}-{tag}.zip" for client in
                ("codex-plugin", "claude", "cursor", "antigravity", "chatgpt", "agent-skills")}
    expected.add(f"canva-skills-upstream-{lock['revision']}.zip")
    digests = {}
    for line in checksums.decode("ascii").splitlines():
        digest, _, name = line.partition("  ")
        if not re.fullmatch("[a-f0-9]{64}", digest) or name in digests or name not in expected:
            raise ValueError(f"Invalid or duplicate checksum entry: {name!r}")
        digests[name] = digest
    if expected != digests.keys():
        raise ValueError(f"Missing checksums: {sorted(expected - digests.keys())}")
    digests["SHA256SUMS"] = hashlib.sha256(checksums).hexdigest()

    assets = {a["name"]: a for a in release["assets"]}
    if len(assets) != len(release["assets"]):
        raise ValueError("Duplicate asset name in GitHub release")
    if assets.keys() != digests.keys():
        raise ValueError(f"Missing or unexpected release assets: {sorted(assets.keys() ^ digests.keys())}")
    for name, digest in digests.items():
        asset = assets[name]
        if asset["state"] != "uploaded" or asset["size"] <= 0 or asset["digest"] != "sha256:" + digest:
            raise ValueError(f"Incomplete upload or SHA-256 mismatch: {name}")


if __name__ == "__main__":
    metadata, sums = map(Path, sys.argv[1:])
    lock = json.loads((Path(__file__).resolve().parents[1] / "upstream.lock.json").read_bytes())
    verify_release(lock, json.loads(metadata.read_bytes()), sums.read_bytes())
    print(f"Verified v{lock['version']} and all published digests")
