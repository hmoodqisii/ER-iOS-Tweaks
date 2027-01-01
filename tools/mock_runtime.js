#!/usr/bin/env node
/* محاكاة جسر jinsb. مو آيفون. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createBridge } = require("../tests/perf/bridge");

const ROOT = path.resolve(__dirname, "..");
const repo = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));

function boot(file, prefs, extra = {}) {
  const body = JSON.parse(fs.readFileSync(file, "utf8"));
  const bridge = createBridge(Object.assign({ prefs, powerSaver: body.id === "er-power-saver" }, extra));
  const context = { console, Date, Math, Number, String, JSON, Array, Object, ...bridge.contextExtras() };
  vm.createContext(context);
  vm.runInContext(body.script, context);
  return bridge;
}

const results = [];
function check(cond, msg) {
  results.push({ ok: !!cond, msg });
  console.log((cond ? "PASS" : "FAIL") + " " + msg);
}

for (const entry of repo.packages) {
  const file = path.join(ROOT, entry.file);
  const idle = boot(file, { enabled: false, resumeAfterInject: false, panic: false });
  check(idle.liveTimers().length === 0, entry.id + " stays idle while Enable is off");

  const livePrefs = { enabled: true, resumeAfterInject: false, panic: false, recommended: true };
  if (entry.id === "er-icon-clean") {
    livePrefs.hideLabels = true;
    livePrefs.hideBadges = true;
    livePrefs.labelOpacity = 40;
  }
  if (entry.id === "er-no-home-bar") livePrefs.hideLock = true;
  const live = boot(file, livePrefs);
  live.advance(200);
  if (entry.id === "er-island-ring") {
    check((live.state.animations || []).length > 0, "island ring starts a Core Animation");
    check(live.state.views.every((v) => v.__cls !== "UIView" || v._user === false || v.__cls !== "UIView"), "island ring host does not take touches");
    const hosts = live.state.views.filter((v) => v.__cls === "UIView" && v._user === false && v._frame && v._frame[3] === 120);
    check(hosts.length > 0 && hosts.every((v) => v._user === false), "island ring overlay ignores touches");
    const windows = live.state.views.filter((v) => v.__cls === "UIWindow" && v._user === false);
    check(windows.length > 0 && windows.every((v) => v._level === 100000000), "island ring window sits above the island");
    check(windows.every((v) => v._frame && v._frame[3] === 120), "island ring window is a top strip");
    check(live.state.logs.some((line) => line.indexOf("ظاهرة=نعم") !== -1), "island ring logs that it is visible");
    check(live.liveTimers().every((t) => t.interval >= 5000), "island ring has no per-frame timer");
    live.state.lowPower = true;
    live.advance(6000);
    check((live.state.layers || []).length > 0, "island ring stays visible in Low Power Mode with the amber color");
    live.setPref("lowPowerColor", false);
    live.advance(6000);
    check((live.state.layers || []).length === 0, "island ring hides in Low Power Mode when the amber color is off");
  } else if (entry.id === "er-no-camera-swipe" || entry.id === "er-face-skip") {
    check(live.liveTimers().length === 0, entry.id + " has no timer");
    if (entry.id === "er-no-camera-swipe") check(live.state.logs.some((line) => line.indexOf("cameraSwipeBlocked") !== -1 || line.indexOf("CSCoverSheetView=") !== -1), "camera swipe block logs the lock screen class");
    if (entry.id === "er-face-skip") check(live.state.logs.some((line) => line.indexOf("SBLockScreenManager=") !== -1), "face skip logs the lock screen manager");
  } else if (entry.id === "er-power-saver" || entry.id === "er-net-speed" || entry.id === "er-status-date" || entry.id === "er-battery-hint" || entry.id === "er-icon-clean" || entry.id === "er-no-home-bar" || entry.id === "er-no-page-dots" || entry.id === "er-hide-lock-buttons" || entry.id === "er-no-app-library" || entry.id === "er-tap-to-lock" || entry.id === "er-hide-lock-clock" || entry.id === "er-hide-lock-status") {
    check(live.liveTimers().length > 0, entry.id + " polls while enabled");
    check(live.liveTimers().every((t) => t.interval >= 1000), entry.id + " poll is at least 1 second");
  }
  if (entry.id === "er-icon-clean") {
    const icons = live.state.views.filter((v) => (v.__raw || v).__cls === "SBIconView");
    check(icons.length > 0 && icons.every((v) => ((v.__raw || v)._labelAlpha === 0)), "icon clean hides labels on live icons");
    const badges = live.state.views.filter((v) => (v.__raw || v).__cls === "SBIconBadgeView");
    check(badges.length > 0 && badges.every((v) => (v.__raw || v)._hidden === true), "icon clean hides live badges");
    check(live.state.logs.some((line) => line.indexOf("أيقونات=") !== -1), "icon clean logs how many icons it found");
  }
  if (entry.id === "er-hide-lock-buttons") {
    check(live.state.logs.some((line) => line.indexOf("أزرار=") !== -1), "lock buttons hide logs how many button views it found");
    check((live.state.always || []).some((row) => row.c === "CSQuickActionsView" && row.on), "lock buttons hide turns on the proven hide flag");
  }
  if (entry.id === "er-tap-to-lock") {
    check(live.state.logs.some((line) => line.indexOf("نقرة=") !== -1), "tap to lock logs that the gesture is installed");
    const taps = live.state.recognizers.filter((r) => r._name === "er.taptolock");
    check(taps.length > 0 && taps.every((r) => r._enabled !== false), "tap to lock enables its gesture");
  }
  if (entry.id === "er-no-app-library") {
    check(live.state.logs.some((line) => line.indexOf("مكتبة=") !== -1), "app library hide logs that it applied");
    check((live.state.always || []).some((row) => row.c === "SBRootFolderView" && row.on), "app library hide sets the trailing page count");
  }
  if (entry.id === "er-hide-lock-clock") {
    const clocks = live.state.views.filter((v) => (v.__raw || v).__cls === "SBFLockScreenDateView");
    check(clocks.length > 0 && clocks.every((v) => (v.__raw || v)._timeAlpha === 0 && (v.__raw || v)._subtitleAlpha === 0), "lock clock hide sets the lock screen time and date alpha to zero");
    check(live.state.logs.some((line) => line.indexOf("ساعات=") !== -1), "lock clock hide logs how many clocks it found");
  }
  if (entry.id === "er-hide-lock-status") {
    check(live.state.logs.some((line) => line.indexOf("شريط=") !== -1), "lock status hide logs whether the bar is hidden");
    check((live.state.hooks || []).some((h) => h.c === "SBDashBoardStatusBarController"), "lock status hide hooks the proven status bar controller");
  }
  if (entry.id === "er-no-page-dots") {
    const dots = live.state.views.filter((v) => (v.__raw || v).__cls === "SBIconListPageControl");
    check(dots.length > 0 && dots.every((v) => (v.__raw || v)._hidden === true), "page dots hide hides the page control");
    check(live.state.logs.some((line) => line.indexOf("نقاط=") !== -1), "page dots hide logs how many controls it found");
  }
  if (entry.id === "er-no-home-bar") {
    const bars = live.state.views.filter((v) => (v.__raw || v).__cls === "SBHomeGrabberView");
    check(bars.length > 0 && bars.every((v) => (v.__raw || v)._hidden === true), "home bar hide hides the grabber");
    check(live.state.logs.some((line) => line.indexOf("أشرطة=") !== -1), "home bar hide logs how many bars it found");
  }
  live.setPref("panic", true);
  check(live.liveTimers().length === 0, entry.id + " panic stops timers");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-island-ring").file);
  const unlockedCover = boot(file, { enabled: true, resumeAfterInject: false }, { locked: false });
  unlockedCover.advance(100);
  const cover = unlockedCover.state.views.find((v) => (v.__raw || v).__cls === "CSCoverSheetView");
  if (cover) (cover.__raw || cover)._hidden = false;
  unlockedCover.setPref("thickness", 5);
  unlockedCover.advance(50);
  check((unlockedCover.state.layers || []).length > 0, "island ring stays visible when the cover sheet view is not hidden");
  check(unlockedCover.state.logs.every((line) => line.indexOf("شاشة القفل") === -1), "island ring does not treat the cover sheet as a lock");
}

{
  const speed = boot(path.join(ROOT, repo.packages.find((p) => p.id === "er-net-speed").file), { enabled: true });
  speed.advance(2100);
  check(speed.state.logs.some((line) => line.indexOf("traffic=نعم") !== -1), "network speed logs that traffic works");
  const speedRoot = speed.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow" && (v.__raw || v)._root);
  check(speedRoot.length > 0, "network speed window has a root controller");
  const date = boot(path.join(ROOT, repo.packages.find((p) => p.id === "er-status-date").file), { enabled: true });
  date.advance(100);
  check(date.state.logs.some((line) => line.indexOf("ساعات=") !== -1), "status date logs how many clocks it found");
  const battery = boot(path.join(ROOT, repo.packages.find((p) => p.id === "er-battery-hint").file), { enabled: true });
  battery.advance(100);
  check(battery.state.logs.some((line) => line.indexOf("واط=غير مقروء") !== -1), "battery hint logs that wattage is unread");
  const rooted = battery.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow" && (v.__raw || v)._root);
  check(rooted.length > 0, "battery hint window has a root controller");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-island-ring").file);
  const low = boot(file, { enabled: true, resumeAfterInject: false, panic: false, lowPulse: true }, { batteryLevel: 0.15, batteryState: 1 });
  low.advance(6000);
  check(low.state.logs.some((line) => line.indexOf("بطارية منخفضة") !== -1), "island ring logs the low battery pulse");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-island-ring").file);
  const lost = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  lost.advance(100);
  const before = (lost.state.layers || []).length;
  if (lost.state.scene) lost.state.scene._activation = -1;
  lost.advance(6000);
  check(before > 0 && (lost.state.layers || []).length > 0, "island ring rebuilds after the window scene is gone");
  check(lost.state.scene && lost.state.scene._activation === -1, "island ring scene-loss test kept the scene unattached");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-battery-hint").file);
  const lost = boot(file, { enabled: true });
  lost.advance(100);
  if (lost.state.scene) lost.state.scene._activation = -1;
  const windowsBefore = lost.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  lost.advance(6000);
  const windowsAfter = lost.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  check(windowsAfter > windowsBefore, "battery hint rebuilds its window after the scene is gone");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-net-speed").file);
  const lost = boot(file, { enabled: true });
  lost.advance(100);
  if (lost.state.scene) lost.state.scene._activation = -1;
  const windowsBefore = lost.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  lost.advance(4000);
  const windowsAfter = lost.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  check(windowsAfter > windowsBefore, "network speed rebuilds its window after the scene is gone");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-hide-lock-status").file);
  const locked = boot(file, { enabled: true, resumeAfterInject: false, panic: false }, { locked: true });
  locked.advance(100);
  check(locked.state.statusHidden === true, "lock status hide hides the bar while the phone is locked");
  const fake = locked.state.views.find((v) => (v.__raw || v).__cls === "CSCoverSheetFakeStatusBar");
  check(fake && (fake.__raw || fake)._hidden === true, "lock status hide hides the stand-in status bar");
  locked.setPref("panic", true);
  check(locked.state.statusHidden === false, "lock status hide restores the bar on panic");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-island-ring").file);
  const colors = ["أبيض", "ذهبي", "أخضر", "قوس", "محيط", "غروب", "نيون", "نعناع", "جليد", "حمم", "بنفسجي", "وردي", "شفق", "نحاسي"];
  const styles = ["ثعبان", "نبض", "نقاط", "شحن"];
  const islands = [
    { name: "compact", islandWidth: 125.33, islandHeight: 36.67, islandY: 20 },
    { name: "expanded", islandWidth: 360, islandHeight: 160, islandY: 11 },
    { name: "split", islandWidth: 84, islandHeight: 36.67, islandY: 20, islandX: 48 },
    { name: "minimal", islandWidth: 36.67, islandHeight: 36.67, islandY: 20 }
  ];
  for (const island of islands) {
    for (const style of styles) {
      for (const color of colors) {
        const ring = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: style, color: color, thickness: 6, snake: 80, stateColors: false }, island);
        ring.advance(50);
        const shape = (ring.state.layers || []).find((layer) => layer._pathRect && layer._lineWidth);
        const view = ring.state.island;
        let ok = !!(shape && view && shape._pathRect);
        if (ok) {
          const rect = shape._pathRect;
          const stroke = Number(shape._lineWidth) || 0;
          const outer = [rect[0] - stroke / 2, rect[1] - stroke / 2, rect[2] + stroke, rect[3] + stroke];
          const islandFrame = view._frame;
          ok = outer[0] >= islandFrame[0] - 0.6 && outer[1] >= islandFrame[1] - 0.6 &&
            outer[0] + outer[2] <= islandFrame[0] + islandFrame[2] + 0.6 &&
            outer[1] + outer[3] <= islandFrame[1] + islandFrame[3] + 0.6 &&
            outer[0] >= -0.6 && outer[1] >= -0.6 &&
            outer[0] + outer[2] <= ring.state.device.width + 0.6;
        }
        check(ok, "island ring path stays inside the " + island.name + " island for " + style + " " + color);
      }
    }
  }
  const follow = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", thickness: 6, stateColors: false }, { islandWidth: 125.33, islandHeight: 36.67, islandY: 20 });
  follow.advance(50);
  follow.state.island._frame = [30, 11, 360, 160];
  follow.advance(5100);
  const moved = (follow.state.layers || []).find((layer) => layer._pathRect && layer._lineWidth);
  const grown = moved && moved._pathRect && moved._pathRect[2] > 300 && moved._pathRect[3] > 140;
  check(!!grown, "island ring path follows the island when it expands");
  check(follow.state.logs.some((line) => line.indexOf("جزيرةإطار=") !== -1 && line.indexOf("مسار=") !== -1), "island ring log includes the island frame and the path");
}

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
