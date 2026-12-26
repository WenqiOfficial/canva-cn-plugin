"""Offline release checks. Only the temporary checkout is changed."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

from scripts.check_release import verify_release

ROOT = Path(__file__).resolve().parents[1]


class ReleasePackages(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        for folder in ("plugins", "upstream", "scripts", ".agents/plugins", ".cursor", "docs"):
            shutil.copytree(ROOT / folder, self.base / folder,
                            ignore=lambda path, _: ["skills"] if Path(path).name == ".cursor" else ["__pycache__"])
        for name in ("LICENSE", "NOTICE", "README.md", "upstream.lock.json"):
            shutil.copyfile(ROOT / name, self.base / name)
        self.lock = json.loads((ROOT / "upstream.lock.json").read_bytes())
        self.out = self.base / "dist" / ("v" + self.lock["version"])

    def build(self):
        subprocess.run([sys.executable, "-B", "scripts/package.py"], cwd=self.base,
                       check=True, stdout=subprocess.DEVNULL)
        return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in self.out.iterdir()}

    def test_line_endings_never_change_the_package(self):
        # Keep the same binary logo and upstream blob bytes in both builds.
        def with_endings(sep):
            for path in self.base.rglob("*"):
                if path.suffix in (".md", ".json") or path.name in ("LICENSE", "NOTICE"):
                    path.write_bytes(path.read_bytes().replace(b"\r\n", b"\n").replace(b"\n", sep))
            return self.build()
        self.assertEqual(with_endings(b"\n"), with_endings(b"\r\n"))
        with ZipFile(next(self.out.glob("canva-cn-chatgpt-*.zip"))) as web:
            logo = (ROOT / "plugins/canva-cn/assets/logo.png").read_bytes()
            self.assertEqual(web.read("assets/logo.png"), logo)

    def test_published_assets_must_match_lock_and_checksums(self):
        assets = [{"name": name, "size": (self.out / name).stat().st_size,
                   "state": "uploaded", "digest": "sha256:" + digest}
                  for name, digest in self.build().items()]
        release = {"tag_name": "v" + self.lock["version"], "draft": False,
                   "prerelease": False, "assets": assets}
        sums = (self.out / "SHA256SUMS").read_bytes()
        verify_release(self.lock, release, sums)
        for change in ({"assets": assets[:-1]}, {"draft": True}, {"tag_name": "v0.0.0"},
                       {"assets": [*assets, assets[0]]},
                       {"assets": [{**assets[0], "state": "starter"}, *assets[1:]]},
                       {"assets": [{**assets[0], "digest": "sha256:" + "0" * 64}, *assets[1:]]}):
            with self.assertRaises(ValueError):
                verify_release(self.lock, {**release, **change}, sums)
        for bad in (sums + sums, sums.split(b"\n", 1)[1], sums.replace(b".zip", b".old")):
            with self.assertRaises(ValueError):
                verify_release(self.lock, release, bad)


if __name__ == "__main__":
    unittest.main()
