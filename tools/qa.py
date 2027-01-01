#!/usr/bin/env python3
"""فحص محلي. مو آيفون."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from catalog import PACKAGES  # noqa: E402


def pkg_version(pkg):
    meta = json.loads((ROOT / "tweaks" / pkg["folder"] / "package.json").read_text(encoding="utf-8"))
    return meta.get("version")


def arabic(text):
    return any("\u0600" <= ch <= "\u06ff" for ch in str(text or ""))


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

    check(len(PACKAGES) == 15, f"catalog has 15 packages (got {len(PACKAGES)})")
    repo = json.loads((ROOT / "repo.json").read_text(encoding="utf-8"))
    check(repo.get("name") == "ER iOS Tweaks", "repo name stays ASCII")
    check(len(repo.get("packages", [])) == 15, "repo.json lists 15 packages")
    ids = [p["id"] for p in repo.get("packages", [])]
    check(ids == ["er-power-saver", "er-island-ring", "er-net-speed", "er-status-date", "er-battery-hint", "er-icon-clean", "er-no-home-bar", "er-no-page-dots", "er-no-camera-swipe", "er-hide-lock-buttons", "er-no-app-library", "er-face-skip", "er-tap-to-lock", "er-hide-lock-clock", "er-hide-lock-status"], "repo order keeps the first two then the new tweaks")
    check(not any(i.startswith("er-charge") for i in ids), "overlay packages are gone from repo.json")

    for pkg, entry in zip(PACKAGES, repo.get("packages", [])):
        path = ROOT / entry["file"]
        check(path.is_file(), f"package file {entry['file']}")
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        check(digest == entry["sha256"], f"sha256 {pkg['id']} matches file bytes")
        check(not data.endswith(b"\n"), f"{pkg['id']} package bytes have no trailing newline")
        check(len(data) < 192 * 1024, f"{pkg['id']} stays under 192 KB ({len(data)} bytes)")
        body = json.loads(data)
        check(body.get("id") == pkg["id"], f"{pkg['id']} id")
        check(body.get("version") == pkg_version(pkg), f"{pkg['id']} version matches package.json")
        check(arabic(body.get("name")), f"{pkg['id']} Arabic display name")
        check(arabic(body.get("description")), f"{pkg['id']} Arabic description")
        check(arabic(body.get("section")), f"{pkg['id']} Arabic section")
        script = body.get("script") or ""
        check("ER.start" not in script, f"{pkg['id']} does not use the old overlay runtime")
        if pkg["id"] in ("er-island-ring", "er-net-speed", "er-battery-hint"):
            check("100000000" in script and "setUserInteractionEnabled_(false)" in script, pkg["id"] + " uses the NetHUD window level with touches off")
        else:
            check("100000000" not in script, f"{pkg['id']} does not use window level 100000000")
        check("CADisplayLink" not in script, f"{pkg['id']} does not use CADisplayLink")
        check("fetch(" not in script and "XMLHttpRequest" not in script, f"{pkg['id']} has no network calls")
        prefs = body.get("prefs") or []
        keys = {p.get("key"): p for p in prefs if p.get("key")}
        for key in ("resumeAfterInject", "panic"):
            check(key in keys and keys[key].get("default") is False, f"{pkg['id']} {key} defaults off")
        if pkg["id"] == "er-island-ring":
            check(keys.get("enabled", {}).get("default") is True, "island ring enabled defaults on")
        else:
            check(keys.get("enabled", {}).get("default") is False, f"{pkg['id']} enabled defaults off")
        for pref in prefs:
            title = pref.get("title") or ""
            if title:
                check(arabic(title), f"{pkg['id']} Arabic pref {title[:32]}")
        if pkg["id"] == "er-island-ring":
            check("CABasicAnimation" in script and "lineDashPhase" in script, "island ring animates with Core Animation")
            check("CAShapeLayer" in script and "setMask_" not in script, "island ring draws strokes without a mask")
            check("setContentsScale_" in script and "setLineCap_(\"round\")" in script, "island ring uses anti-aliased round strokes")
            check("setUserInteractionEnabled_(false)" in script, "island ring view ignores touches")
            check("initWithWindowScene_" in script and "ظاهرة=" in script, "island ring attaches a scene window and logs visibility")
            check("SBNotificationBannerDestination" not in script, "island ring does not hook the missing banner method")
            check("CSCoverSheetView" not in script and "شاشة القفل" not in script, "island ring does not gate on the cover sheet")
            check("diag" in script and "تشخيص" in script, "island ring has a one-time hierarchy dump")
            check("fullGlow" in script and "الشحن مكتمل" in script, "island ring can glow when charging is complete")
            check("lowPulse" in script and "بطارية منخفضة" in script, "island ring can pulse when the battery is low")
            check("ما لقيت عرض الجزيرة" in script, "island ring logs the geometry fallback")
            check("every(0." not in script and "const POLL = 2" in script, "island ring fallback check is 2 seconds and has no sub-second timer")
            check("setFrame_([0, 0, s.w, hostH])" in script and "HOST_MAX" in script, "island ring window is a top strip, not the full screen")
            check("s.h]" not in script.split("passWindow.setFrame_")[1][:80], "island ring window frame is not full screen height")
            check("convertRect:toView:" in script and "SBSystemApertureContainerView" in script, "island ring measures the aperture container")
            check("walkAperture" not in script and "bestGain" not in script, "island ring does not walk the aperture window for the gain map")
            check("جزيرة تغيرت" in script and "layoutSubviews" in script, "island ring logs aperture frames and hooks layout")
            check("setShouldRasterize_(!!raster)" in script and "setShadowPath_" in script, "island ring rasterizes the static glow and sets a shadow path")
            check("جزيرةإطار=" in script and "مسار=" in script, "island ring logs the converted island frame and the path")
            check("expandBurst" in script and "burstGlow" in script, "island ring bursts with Core Animation when the island grows")
            check("glowPower" in script and "قوة النور" in (ROOT / "tweaks" / "IslandRing" / "package.json").read_text(encoding="utf-8"), "island ring has an Arabic glow strength slider")
            check("إعدادات تغيرت: لون=" in script and "applyLivePrefs" in script and "every(POLL" in script, "island ring applies settings on the existing layers")
            check("after(0.05" in script and "schedulePrefs" in script and "setDisableActions_" in script, "island ring coalesces pref bursts and updates layers with actions disabled")
            check(keys.get("stateColors", {}).get("default") is False, "island ring state colors default off")
            check("اللون من الحالة: توفير الطاقة" not in script, "island ring does not replace the chosen color in Low Power Mode")
            check("placeMark" not in script and "مؤشر خفيف" not in script and "lowPowerColor" not in script, "island ring has no state indicator dot")
            check("setFrame:" in script and "pauseMotion" in script and "screenOff" in script, "island ring follows from the island frame hook and pauses motion")
            check("spinGradient" not in script and "transform.rotation.z" not in script, "island ring does not rotate a gradient layer")
            preview = ROOT / "previews" / "er-island-ring.gif"
            check(preview.is_file() and preview.stat().st_size > 100, "island ring gif preview")
            movie = ROOT / "previews" / "er-island-ring.mp4"
            check(movie.is_file() and movie.stat().st_size > 100, "island ring mp4 preview")
        if pkg["id"] == "er-net-speed":
            check("traffic()" in script and "every(POLL" in script, "network speed reads traffic on a slow poll")
            check("const POLL = 3" in script, "network speed polls every 3 seconds")
            check("every(0." not in script, "network speed has no sub-second timer")
            check("setRootViewController_" in script and "windowScene" in script, "network speed uses a root controller and recovers a lost scene")
        if pkg["id"] == "er-status-date":
            check("STUIStatusBarStringView" in script and "setText_" in script, "status date uses the proven clock view")
            check("CSCoverSheetView" not in script, "status date does not gate on the cover sheet")
        if pkg["id"] == "er-battery-hint":
            check("batteryLevel" in script and "واط=غير مقروء" in script, "battery hint logs that wattage is unread")
        if pkg["id"] == "er-icon-clean":
            check("SBIconView" in script and "setIconLabelAlpha_" in script, "icon clean uses the proven icon label setter")
            check("accessoryView" in script and "hideBadges" in script, "icon clean hides badges through the proven accessory view")
            check("every(POLL" in script and "every(0." not in script, "icon clean polls slowly")
        if pkg["id"] == "er-no-page-dots":
            check("SBIconListPageControl" in script and "setHidden_" in script, "page dots hide uses the proven page control")
            check("every(POLL" in script and "every(0." not in script, "page dots hide polls slowly")
        if pkg["id"] == "er-no-camera-swipe":
            check("CSCoverSheetView" in script and "cameraSwipeBlocked" in script, "camera swipe block uses the proven lock screen check")
            check("every(" not in script, "camera swipe block has no timer")
        if pkg["id"] == "er-hide-lock-buttons":
            check("CSQuickActionsView" in script and "refreshSupportedButtons" in script, "lock buttons hide uses the proven quick actions view")
            check("every(POLL" in script and "every(0." not in script, "lock buttons hide polls slowly")
        if pkg["id"] == "er-face-skip":
            check("SBLockScreenManager" in script and "biometricAuthenticationCoordinator:requestsUnlockWithIntent:" in script, "face skip uses the proven unlock hook")
            check("every(" not in script, "face skip has no timer")
        if pkg["id"] == "er-tap-to-lock":
            check("setCancelsTouchesInView_(false)" in script and "_simulateLockButtonPress" in script, "tap to lock does not cancel touches")
            check("every(POLL" in script and "every(0." not in script, "tap to lock polls slowly")
        if pkg["id"] == "er-no-app-library":
            check("SBRootFolderView" in script and "trailingCustomPageCount" in script, "app library hide uses the proven trailing page count")
            check("every(POLL" in script and "every(0." not in script, "app library hide polls slowly")
        if pkg["id"] == "er-hide-lock-clock":
            check("SBFLockScreenDateView" in script and "setTimeAlpha:subtitleAlpha:" in script, "lock clock hide uses the proven date view alpha")
            check("every(POLL" in script and "every(0." not in script, "lock clock hide polls slowly")
        if pkg["id"] == "er-hide-lock-status":
            check("SBDashBoardStatusBarController" in script and "setStatusBarHidden:forReason:" in script, "lock status hide uses the proven status bar controller")
            check("every(POLL" in script and "every(0." not in script, "lock status hide polls slowly")
        if pkg["id"] == "er-island-ring":
            check("windowScene" in script and "activationState" in script, "island ring rebuilds when the window scene is gone")
        if pkg["id"] == "er-battery-hint":
            check("setRootViewController_" in script and "windowScene" in script, "battery hint uses a root controller and recovers a lost scene")
        if pkg["id"] == "er-no-home-bar":
            check("SBHomeGrabberView" in script and "setHidden:forReason:withAnimationSettings:" in script, "home bar hide uses the proven grabber reason")
            check("CSHomeAffordanceView" in script, "home bar hide can hide the lock screen bar")
            check("every(POLL" in script and "every(0." not in script, "home bar hide polls slowly")
        if pkg["id"] == "er-power-saver":
            check("restoreAll" in script, "power saver restores saved flags")
            check("SBFolderBackgroundView" not in script and "NCNotificationListView" not in script, "power saver dropped unproven blur class names")
            check("setParallaxEnabled_" in script and "sbh_removeGlass" in script, "power saver applies live wallpaper and dock changes")
            check("walkMatch" in script and "أصناف" in script, "power saver walks the window tree and logs class names")
            check("PBUIWallpaperView" in script, "power saver also searches the wallpaper superclass")
            check("SBDockView" in script and "backgroundView" in script, "power saver clears glass on the normal dock view")
            check("iconParallax" not in script, "power saver dropped the icon tilt switch that changed nothing")
            check('hook("UIView", "addMotionEffect:"' not in script, "power saver does not hook every UIView motion effect")
            check("const POLL = 8" in script, "power saver polls every 8 seconds")
            preview = ROOT / "previews" / "er-power-saver-settings.png"
            check(preview.is_file() and preview.stat().st_size > 100, "power saver settings preview")
        preview_png = ROOT / "previews" / f"{pkg['id']}.png"
        check(preview_png.is_file() and preview_png.stat().st_size > 1000, f"{pkg['id']} realistic preview")
        icon_png = ROOT / "assets" / "icons" / f"{pkg['id']}.png"
        check(icon_png.is_file() and icon_png.stat().st_size > 500, f"{pkg['id']} icon")
        src = (ROOT / "tweaks" / pkg["folder"] / "tweak.js").read_text(encoding="utf-8")
        for label, text in (("source", src), ("built", script)):
            tmp = Path("/tmp/er-syntax.js")
            tmp.write_text(text, encoding="utf-8")
            result = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
            check(result.returncode == 0, f"JS syntax {pkg['id']} {label}")

    incident = (ROOT / "docs" / "INCIDENT.md").read_text(encoding="utf-8")
    check(arabic(incident), "incident report is Arabic")
    sums = (ROOT / "dist" / "SHA256SUMS").read_text(encoding="utf-8").strip().splitlines()
    check(len(sums) == 15, "SHA256SUMS has 15 lines")
    device_test = (ROOT / "docs" / "DEVICE_TEST.md").read_text(encoding="utf-8")
    check(arabic(device_test), "device test checklist is Arabic")
    check("er-icon-clean" in device_test and "er-no-home-bar" in device_test and "er-face-skip" in device_test and "er-tap-to-lock" in device_test and "er-hide-lock-clock" in device_test and "er-hide-lock-status" in device_test, "device test covers the new packages")
    safety = (ROOT / "docs" / "SAFETY.md").read_text(encoding="utf-8")
    check(arabic(safety), "safety audit is Arabic")
    check("setPref" in safety and "respring" in safety, "safety audit documents the real off switch")
    check("addMotionEffect" in safety and "HOST_H" in safety, "safety audit records the hook and window fixes")
    evidence = (ROOT / "docs" / "EVIDENCE.md").read_text(encoding="utf-8")
    check(arabic(evidence), "evidence table is Arabic")
    check("مثبت" in evidence and "مرجح" in evidence and "غير معروف" in evidence, "evidence table uses the three grades")
    check("SBMediaController.isPlaying" in evidence and "traffic()" in evidence, "evidence table covers media playback and traffic")
    print(f"\n{len(passed)} passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
