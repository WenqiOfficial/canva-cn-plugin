"""Build deterministic, self-contained release archives from the verified checkout."""
import base64
import hashlib
import json
from pathlib import Path, PurePosixPath
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent.parent
lock = json.loads((root / "upstream.lock.json").read_bytes())
version = lock["version"]
out = root / "dist" / ("v" + version)
out.mkdir(parents=True, exist_ok=True)
expected = set(lock["sources"]) | set(lock["extensions"])
checks = []


def payload(path):
    """Match Git's LF checkout even when a local editor has written CRLF."""
    data = path.read_bytes()
    if path.suffix in (".md", ".json") or path.name in ("LICENSE", "NOTICE"):
        return data.replace(b"\r\n", b"\n")
    return data


common = {name: payload(root / name) for name in ("LICENSE", "NOTICE")}


def bundle(name, entries, prefix="canva-cn", modes=None):
    target = out / (name + ".zip")
    with ZipFile(target, "w") as archive:
        for rel, data in sorted(entries.items()):
            path = PurePosixPath(rel)
            if path.is_absolute() or ".." in path.parts or "\\" in rel or ":" in rel:
                raise ValueError("Invalid archive path " + rel)
            info = ZipInfo((prefix + "/" if prefix else "") + rel)
            info.create_system = 3
            info.external_attr = int((modes or {}).get(rel, "100644"), 8) << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(target) as archive:
        if archive.testzip() or len(archive.namelist()) != len(entries):
            raise ValueError("Archive failed integrity check")
        if modes is None:
            skills = [p.split("/")[-2] for p in archive.namelist() if p.endswith("/SKILL.md")]
            if set(skills) != expected or len(skills) != len(expected):
                raise ValueError("Unexpected skill inventory in " + name)
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    checks.append(digest + "  " + target.name)
    print(target.name, len(entries), "files")


def folder(directory, prefix=""):
    source = root / directory
    return {prefix + f.relative_to(source).as_posix(): payload(f)
            for f in source.rglob("*") if f.is_file() and not f.is_symlink()}


def metadata(*paths):
    return {p: payload(root / p) for p in paths}


def verify_chatgpt(archive):
    """Check the distributed ZIP, including the absence of desktop-only MCP declarations."""
    with ZipFile(archive) as package:
        # A project wrapper, hidden MCP file or another host's manifest can invalidate a web import.
        shared = {**folder("plugins/canva-cn/skills", "skills/"), **common,
                  "assets/logo.png": (root / "plugins/canva-cn/assets/logo.png").read_bytes()}
        if set(package.namelist()) != set(shared) | {"plugin.json"}:
            raise ValueError("ChatGPT ZIP must contain only the manifest, logo, skills and license files at root")
        for path, data in shared.items():
            if package.read(path) != data:
                raise ValueError("ChatGPT ZIP differs from shared sources: " + path)
        manifest = json.loads(package.read("plugin.json"))
        if (manifest["$schema"] != "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"
                or manifest["name"] != "canva-cn" or manifest["version"] != version
                or {"mcpServers", "apps", "interface", "skills", "hooks"} & manifest.keys()
                or set(manifest["extensions"]) != {"com.openai"}
                or set(manifest["extensions"]["com.openai"]) != {"interface"}):
            raise ValueError("Expected a portable ChatGPT skills manifest without bundled connections")
        ui = manifest["extensions"]["com.openai"]["interface"]
        if (ui["displayName"] != "可画中国版" or not 1 <= len(ui["shortDescription"]) <= 30
                or ui["logo"] != "./assets/logo.png" or ui["composerIcon"] != ui["logo"]
                or not 1 <= len(ui["defaultPrompt"]) <= 3):
            raise ValueError("Invalid ChatGPT presentation metadata")


codex = folder("plugins/canva-cn", "plugins/canva-cn/")
bundle("canva-cn-codex-plugin-v" + version, {
    **codex, **common, **metadata(".agents/plugins/marketplace.json", "README.md", "upstream.lock.json")
})
for client in ("claude", "antigravity"):
    bundle("canva-cn-" + client + "-v" + version, {
        **folder("plugins/canva-cn-" + client), **common
    })
web = "canva-cn-chatgpt-v" + version
bundle(web, {
    **folder("plugins/canva-cn-chatgpt"), **common
}, prefix="")
verify_chatgpt(out / (web + ".zip"))
# Expand the workspace link so Cursor works on Windows even without symlink support.
bundle("canva-cn-cursor-v" + version, {
    **folder("plugins/canva-cn-cursor/skills", ".cursor/skills/"),
    **common, **metadata(".cursor/mcp.json", ".cursor/README.md")
})
bundle("canva-cn-agent-skills-v" + version, {
    **folder("plugins/canva-cn/skills", "skills/"), **common,
    "mcp.json": payload(root / "plugins/canva-cn-antigravity/mcp.json"),
    "README.md": payload(root / "docs/agent-skills.md")
})

# Use the locked blobs directly so archive content cannot be changed by Git filters or autocrlf.
snapshot = json.loads((root / lock["snapshot"]["path"]).read_bytes())
source = {}
modes = {}
for path, entry in snapshot["files"].items():
    blob = snapshot["blobs"][entry["oid"]]
    data = ("\n".join(blob["lines"]).encode() if "lines" in blob else base64.b64decode(blob["base64"], validate=True))
    if hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest() != entry["oid"]:
        raise ValueError("Upstream blob mismatch for " + path)
    source[path], modes[path] = data, entry["mode"]
bundle("canva-skills-upstream-" + lock["revision"], source, "canva-skills", modes)
(out / "SHA256SUMS").write_bytes(("\n".join(checks) + "\n").encode())
