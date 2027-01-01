#!/usr/bin/env python3
"""Build the jinsb source phones download.

Package JSON uses the same shape as jinsb tools/make_source.py:
indent=1, UTF-8, and no trailing newline. SHA-256 is computed from those
exact bytes after they are written to disk.
"""
from __future__ import annotations

import base64
import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from catalog import PACKAGES  # noqa: E402

RUNTIME = (ROOT / "src" / "runtime.js").read_text(encoding="utf-8")
INDEX = ("id", "name", "version", "author", "description", "section")


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def dump_bytes(obj) -> bytes:
    # Match jinsb make_source.py. No extra newline. Hash the bytes that are written.
    return json.dumps(obj, ensure_ascii=False, indent=1).encode("utf-8")


def embed(pkg: dict, script: str) -> str:
    sprites = {}
    folder = ROOT / "assets" / "sprites" / pkg["id"]
    for name, count in pkg["frames"].items():
        frames = []
        for i in range(count):
            path = folder / f"{name}_{i:02d}.png"
            if not path.is_file():
                raise SystemExit(f"missing frame {path}")
            frames.append(b64(path))
        sprites[name] = frames
    if "const SPRITES = {};" not in script:
        raise SystemExit(f"{pkg['folder']}: tweak.js must declare const SPRITES = {{}};")
    script = script.replace("const SPRITES = {};", "const SPRITES = " + json.dumps(sprites, separators=(",", ":")) + ";", 1)
    return RUNTIME + "\n" + script


def main():
    source = json.loads((ROOT / "source.json").read_text(encoding="utf-8"))
    packages_dir = ROOT / "packages"
    icons_dir = ROOT / "icons"
    dist = ROOT / "dist"
    packages_dir.mkdir(exist_ok=True)
    for old in list(packages_dir.glob("*.json")) + list(dist.glob("*.json")):
        old.unlink()
    icons_dir.mkdir(exist_ok=True)
    dist.mkdir(exist_ok=True)

    icon_src = ROOT / "assets" / "icon.png"
    if icon_src.is_file():
        shutil.copyfile(icon_src, ROOT / "icon.png")

    repo = {
        "name": source["name"],
        "description": source.get("description", ""),
        "icon": "icon.png",
        "packages": [],
    }
    sums = []
    for pkg in PACKAGES:
        meta = json.loads((ROOT / "tweaks" / pkg["folder"] / "package.json").read_text(encoding="utf-8"))
        raw_script = (ROOT / "tweaks" / pkg["folder"] / "tweak.js").read_text(encoding="utf-8")
        script = raw_script if pkg.get("embedRuntime") is False else embed(pkg, raw_script)
        body = {k: meta[k] for k in INDEX if k in meta}
        body["description"] = pkg.get("description", meta.get("description", ""))
        body["prefs"] = pkg.get("prefs") or meta.get("prefs", [])
        body["script"] = script
        data = dump_bytes(body)
        if len(data) >= 2 * 1024 * 1024:
            raise SystemExit(f"{meta['id']} is {len(data)} bytes, over the 2 MB limit")
        rel = f"packages/{meta['id']}-{meta['version']}.json"
        path = ROOT / rel
        path.write_bytes(data)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        icon_pkg = ROOT / "assets" / "icons" / f"{pkg['id']}.png"
        entry = {k: meta[k] for k in INDEX if k in meta}
        entry["description"] = pkg.get("description", meta.get("description", ""))
        entry["file"] = rel
        entry["sha256"] = digest
        if icon_pkg.is_file():
            shutil.copyfile(icon_pkg, icons_dir / f"{meta['id']}.png")
            entry["icon"] = f"icons/{meta['id']}.png"
        repo["packages"].append(entry)
        shutil.copyfile(path, dist / path.name)
        sums.append(f"{digest}  {path.name}")
        print(f"built {rel}  {len(data)} bytes  {digest}")

    repo_bytes = dump_bytes(repo) + b"\n"
    (ROOT / "repo.json").write_bytes(repo_bytes)
    (dist / "SHA256SUMS").write_text("\n".join(sums) + "\n", encoding="utf-8")
    print(f"repo.json: {len(repo['packages'])} packages")


if __name__ == "__main__":
    main()
