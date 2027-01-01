#!/usr/bin/env python3
"""Local QA for ER iOS Tweaks. Does not talk to an iPhone."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from catalog import PACKAGES  # noqa: E402


def main():
    failures = []
    passed = []

    def check(cond, msg):
        if cond:
            passed.append(msg)
            print("PASS", msg)
        else:
            failures.append(msg)
            print("FAIL", msg)

    check(len(PACKAGES) == 29, f"catalog has 29 packages (got {len(PACKAGES)})")
    repo = json.loads((ROOT / "repo.json").read_text(encoding="utf-8"))
    check(repo.get("name") == "ER iOS Tweaks", "repo name")
    check(len(repo.get("packages", [])) == 29, "repo.json lists 29 packages")

    ids = []
    for pkg, entry in zip(PACKAGES, repo.get("packages", [])):
        ids.append(pkg["id"])
        folder = ROOT / "assets" / "sprites" / pkg["id"]
        for name, count in pkg["frames"].items():
            for i in range(count):
                path = folder / f"{name}_{i:02d}.png"
                check(path.is_file() and path.stat().st_size > 40, f"frame {pkg['id']}/{name}_{i:02d}.png")
        check(entry.get("id") == pkg["id"], f"repo order {pkg['id']}")
        path = ROOT / entry["file"]
        check(path.is_file(), f"package file {entry['file']}")
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        check(digest == entry["sha256"], f"sha256 {pkg['id']} matches file bytes")
        check(not data.endswith(b"\n"), f"{pkg['id']} package bytes have no trailing newline")
        check(len(data) < 2 * 1024 * 1024, f"{pkg['id']} under 2 MB ({len(data)} bytes)")
        check(len(data) < 1024 * 1024, f"{pkg['id']} under 1 MB target ({len(data)} bytes)")
        body = json.loads(data)
        check(body.get("id") == pkg["id"], f"{pkg['id']} id")
        check(body.get("version") == entry.get("version"), f"{pkg['id']} version")
        script = body.get("script") or ""
        hook_only = pkg.get("embedRuntime") is False
        if hook_only:
            check("ER.start" not in script, f"{pkg['id']} does not start the overlay runtime")
            check("restoreAll" in script, f"{pkg['id']} has a restore path")
            check("preferredFrameRateRange" not in script, f"{pkg['id']} does not touch preferredFrameRateRange")
            check("CAFrameRateRange" not in script, f"{pkg['id']} does not touch CAFrameRateRange")
            check("maximumFramesPerSecond" not in script, f"{pkg['id']} does not touch maximumFramesPerSecond")
            check("preferredFramesPerSecond" not in script, f"{pkg['id']} does not touch preferredFramesPerSecond")
            check("CADisplayLink" not in script, f"{pkg['id']} does not touch CADisplayLink")
        else:
            check("ER.start" in script, f"{pkg['id']} starts through ER runtime")
            check("full stop" in script or "fullStopNow" in script, f"{pkg['id']} has a stop path")
            check("initWithBase64EncodedString_options_" in script, f"{pkg['id']} loads images with alloc/initWithBase64EncodedString:options:")
        check("fetch(" not in script and "XMLHttpRequest" not in script, f"{pkg['id']} has no network calls")
        check("dataWithBase64EncodedString_options_" not in script, f"{pkg['id']} does not use the NSData class method that jinsb failed to resolve")
        prefs = {p.get("key"): p for p in body.get("prefs", []) if p.get("key")}
        for key in ("enabled", "resumeAfterInject", "panic"):
            check(key in prefs, f"{pkg['id']} pref {key}")
            check(prefs[key].get("default") is False, f"{pkg['id']} {key} defaults off")
        if hook_only:
            check(prefs.get("recommended", {}).get("default") is True, f"{pkg['id']} recommended preset defaults on")
            for key, row in prefs.items():
                if key in ("enabled", "resumeAfterInject", "panic", "recommended"):
                    continue
                if row.get("kind") == "switch":
                    check(row.get("default") is False, f"{pkg['id']} {key} defaults off")
                    title = row.get("title") or ""
                    check("·" in title, f"{pkg['id']} {key} has a bilingual label")
        src = (ROOT / "tweaks" / pkg["folder"] / "tweak.js").read_text(encoding="utf-8")
        for label, text in (("source", src), ("built", script)):
            tmp = Path("/tmp/er-syntax.js")
            tmp.write_text(text, encoding="utf-8")
            r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
            check(r.returncode == 0, f"JS syntax {pkg['id']} {label}: {r.stderr.strip() or 'ok'}")

    check(len(set(ids)) == 29, "package ids are unique")
    sums = (ROOT / "dist" / "SHA256SUMS").read_text(encoding="utf-8").strip().splitlines()
    check(len(sums) == 29, "SHA256SUMS has 29 lines")

    print(f"\n{len(passed)} passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
