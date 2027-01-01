#!/usr/bin/env python3
"""Local QA for ER iOS Tweaks. Does not talk to an iPhone."""
from __future__ import annotations

import hashlib
import re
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
        check(any("\u0600" <= ch <= "\u06ff" for ch in str(body.get("name") or "")), f"{pkg['id']} Arabic display name")
        check(any("\u0600" <= ch <= "\u06ff" for ch in str(body.get("section") or "")), f"{pkg['id']} Arabic section")
        for pref in body.get("prefs", []):
            title = str(pref.get("title") or "")
            if title:
                check(any("\u0600" <= ch <= "\u06ff" for ch in title), f"{pkg['id']} pref title Arabic: {title[:40]}")
                check(not title.startswith((".", ")", "،")), f"{pkg['id']} pref title punctuation order")
        expect_version = "1.0.0" if pkg["id"] == "er-power-saver" else "1.3.0"
        check(body.get("version") == expect_version, f"{pkg['id']} version {expect_version}")
        check(entry.get("version") == expect_version, f"{pkg['id']} repo version {expect_version}")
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
                    check(any("\u0600" <= ch <= "\u06ff" for ch in title), f"{pkg['id']} {key} Arabic label")
            preview = ROOT / "previews" / "er-power-saver-settings.png"
            check(preview.is_file() and preview.stat().st_size > 100, f"{pkg['id']} settings preview")
        else:
            for key in ("opacity", "reduceMotion", "preset", "dayNight", "occasions", "pauseOnLowPower", "haptic"):
                check(key in prefs, f"{pkg['id']} pref {key}")
                title = str(prefs[key].get("title") or "")
                check(any("\u0600" <= ch <= "\u06ff" for ch in title), f"{pkg['id']} Arabic {key}")
            check(prefs["haptic"].get("default") is False, f"{pkg['id']} haptic defaults off")
            check(prefs["opacity"].get("default") == 100, f"{pkg['id']} opacity defaults to 100")
            check(prefs["reduceMotion"].get("default") is True, f"{pkg['id']} respects Reduce Motion by default")
            check(prefs["preset"].get("default") == "playful", f"{pkg['id']} preset defaults to playful")
            check(prefs["dayNight"].get("default") is True, f"{pkg['id']} day/night defaults on")
            check(prefs["occasions"].get("default") is True, f"{pkg['id']} occasions default on")
            check(prefs["pauseOnLowPower"].get("default") is True, f"{pkg['id']} low power pause defaults on")
            check("islamic-umalqura" in script, f"{pkg['id']} can ask for the Umm al-Qura calendar")
            check("isLowPowerModeEnabled" in script, f"{pkg['id']} reads Low Power Mode")
            check("UIImpactFeedbackGenerator" in script, f"{pkg['id']} haptic call is present and off by default")
            check("isCaptured" in script, f"{pkg['id']} reads screen capture state")
            check("postNotificationRequest:forCoalescedNotification:" in script, f"{pkg['id']} banner hook calls through")
            check(any("\u0600" <= ch <= "\u06ff" for ch in str(body.get("description") or "")), f"{pkg['id']} Arabic description")
            preview = ROOT / "previews" / f"{pkg['id']}.gif"
            check(preview.is_file() and preview.stat().st_size > 100, f"{pkg['id']} gif preview")
        src = (ROOT / "tweaks" / pkg["folder"] / "tweak.js").read_text(encoding="utf-8")
        if not hook_only:
            for shown in re.findall(r'(?:setText_|api\.label)\([^;\n]*?"([^"]*)"', src):
                if shown in ("phrase", "handle", "eventName"):
                    continue
                if re.search(r"[A-Za-z]{2,}", shown) and not re.search(r"[\u0600-\u06FF]", shown):
                    check(False, f"{pkg['id']} on-screen text lacks Arabic: {shown}")
            check("setTextAlignment_(4)" in script, f"{pkg['id']} labels use natural RTL alignment")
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
