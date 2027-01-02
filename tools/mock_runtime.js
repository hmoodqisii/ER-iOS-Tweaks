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
    check(live.liveTimers().every((t) => t.interval >= 500), "island ring has no per-frame timer");
    live.state.lowPower = true;
    live.advance(6000);
    check((live.state.layers || []).length > 0, "island ring stays visible in Low Power Mode");
    live.setPref("lowPowerColor", false);
    live.advance(6000);
    check((live.state.layers || []).length > 0, "island ring stays visible in Low Power Mode when the indicator is off");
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
  const colors = ["أبيض", "ذهبي", "أخضر", "قوس", "محيط", "غروب", "نيون", "نعناع", "جليد", "حمم", "بنفسجي", "وردي", "شفق", "نحاسي", "فيروزي", "أرجواني", "ليموني", "توتي", "فضي", "زيتوني", "كوبالت", "مرجاني", "طيف"];
  const styles = ["ثعبان", "نبض", "نقاط", "شحن", "تنفس", "مذنب مزدوج", "موجة", "نبض قلب", "شرر", "قوس متحرك", "رادار", "لمعان", "مزدوج"];
  const thicknesses = [1.5, 6, 14];
  const islands = [
    { name: "compact", islandWidth: 125.33, islandHeight: 36.67, islandY: 20 },
    { name: "expanded", islandWidth: 360, islandHeight: 160, islandY: 11 },
    { name: "split", islandWidth: 84, islandHeight: 36.67, islandY: 20, islandX: 48 },
    { name: "minimal", islandWidth: 36.67, islandHeight: 36.67, islandY: 20 }
  ];
  for (const island of islands) {
    for (const style of styles) {
      for (const color of colors) {
        for (const thickness of thicknesses) {
        const ring = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: style, color: color, thickness: thickness, snake: 80, stateColors: false }, island);
        ring.advance(50);
        const shape = (ring.state.layers || []).find((layer) => layer._pathRect && Math.abs((layer._lineWidth || 0) - thickness) < 0.01);
        const view = ring.state.curtain;
        let ok = !!(shape && view && shape._pathRect);
        if (ok) {
          // المسار محلي داخل الطبقة، والطبقة قد تكون داخل holder. نجمع أصول الأب لحد النافذة.
          const absOrigin = (layer) => {
            let x = 0, y = 0, node = layer;
            while (node) {
              const f = node._frame || [0, 0, 0, 0];
              x += f[0]; y += f[1];
              node = node._parent;
            }
            return [x, y];
          };
          const layerOrigin = absOrigin(shape);
          const rect = [shape._pathRect[0] + layerOrigin[0], shape._pathRect[1] + layerOrigin[1], shape._pathRect[2], shape._pathRect[3]];
          const stroke = Number(shape._lineWidth) || 0;
          const islandFrame = view._frame;
          const expect = [islandFrame[0] - stroke / 2, islandFrame[1] - stroke / 2, islandFrame[2] + stroke, islandFrame[3] + stroke];
          const win = (ring.state.views || []).map((v) => v.__raw || v).find((v) => v.__cls === "UIWindow" && v._frame && v._frame[3] <= 280 && v._frame[2] === ring.state.device.width);
          ok = Math.abs(rect[0] - expect[0]) < 0.7 && Math.abs(rect[1] - expect[1]) < 0.7 &&
            Math.abs(rect[2] - expect[2]) < 0.7 && Math.abs(rect[3] - expect[3]) < 0.7 &&
            rect[0] >= -0.6 && rect[1] >= -0.6 &&
            rect[0] + rect[2] <= ring.state.device.width + 0.6 &&
            (!win || rect[1] + rect[3] <= win._frame[3] + 0.6);
        }
        check(ok, "island ring path outsets the " + island.name + " island by half of " + thickness + " for " + style + " " + color);
        }
      }
    }
  }
  const boxes = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "ثعبان", color: "أبيض", thickness: 2.5, stateColors: false });
  boxes.advance(60);
  const ringLayers = (boxes.state.layers || []).filter((layer) => layer._pathRect && layer._frame);
  const widest = ringLayers.reduce((max, layer) => Math.max(max, layer._frame[2]), 0);
  check(ringLayers.length > 0 && widest < boxes.state.device.width * 0.75, "island ring layer boxes stay the ring box, not the screen width");
  const dashLayers = new Set((boxes.state.animations || []).filter((anim) => anim.keyPath === "lineDashPhase").map((anim) => anim.layer));
  check(dashLayers.size > 0 && dashLayers.size <= 3, "island ring animates at most three shape layers per frame");
  const spinLayers = (boxes.state.animations || []).filter((anim) => anim.keyPath === "transform.rotation.z");
  check(spinLayers.length > 0, "island ring spins the gradient on the GPU");
  const follow = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", thickness: 6, stateColors: false }, { islandWidth: 125.33, islandHeight: 36.67, islandY: 20 });
  follow.advance(50);
  follow.state.curtain._frame = [30, 11, 360, 160];
  follow.state.gain._frame = [0, 0, 360, 160];
  follow.advance(5100);
  const moved = (follow.state.layers || []).find((layer) => layer._pathRect && layer._lineWidth);
  const grown = moved && moved._pathRect && moved._pathRect[2] > 300 && moved._pathRect[3] > 140;
  check(!!grown, "island ring path follows the visible capsule when the container stays compact");
  const battery = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", thickness: 6, stateColors: false });
  battery.advance(50);
  battery.state.curtain._frame = [110, 11, 200, 168];
  battery.state.gain._frame = [0, 0, 200, 168];
  battery.advance(5100);
  const tall = (battery.state.layers || []).find((layer) => layer._pathRect && Math.abs((layer._lineWidth || 0) - 6) < 0.01);
  check(!!(tall && tall._pathRect && tall._pathRect[3] > 150), "island ring path follows the taller battery HUD");
  const volume = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", thickness: 6, stateColors: false });
  volume.advance(50);
  volume.state.curtain._frame = [36, 11, 348, 52];
  volume.state.gain._frame = [0, 0, 348, 52];
  volume.advance(5100);
  const wide = (volume.state.layers || []).find((layer) => layer._pathRect && Math.abs((layer._lineWidth || 0) - 6) < 0.01);
  check(!!(wide && wide._pathRect && wide._pathRect[2] > 320), "island ring path follows the wider volume HUD");
  const split = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", thickness: 6, stateColors: false });
  split.advance(50);
  split.state.curtain._frame = [48, 20, 84, 36.67];
  split.state.gain._frame = [0, 0, 84, 36.67];
  split.advance(5100);
  const splitPath = (split.state.layers || []).find((layer) => layer._pathRect && Math.abs((layer._lineWidth || 0) - 6) < 0.01);
  let splitOrigin = [0, 0];
  {
    let node = splitPath;
    while (node) {
      const f = node._frame || [0, 0, 0, 0];
      splitOrigin = [splitOrigin[0] + f[0], splitOrigin[1] + f[1]];
      node = node._parent;
    }
  }
  check(!!(splitPath && splitPath._pathRect && splitPath._pathRect[2] < 100 && splitPath._pathRect[0] + splitOrigin[0] < 60), "island ring path follows the split capsule");
  check(follow.state.logs.some((line) => line.indexOf("جزيرةإطار=") !== -1 && line.indexOf("مسار=") !== -1), "island ring log includes the island frame and the path");
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "أبيض", thickness: 2.5, stateColors: false, glowPower: 40 });
  live.advance(50);
  const windowsBefore = live.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  const buildsBefore = live.state.logs.filter((line) => line.indexOf("ظاهرة=نعم") !== -1).length;
  live.setPref("thickness", 12);
  live.setPref("color", "ذهبي");
  live.setPref("glowPower", 90);
  live.advance(60);
  const thickLayer = (live.state.layers || []).find((layer) => Math.abs((layer._lineWidth || 0) - 12) < 0.01);
  const windowsAfter = live.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  const buildsAfter = live.state.logs.filter((line) => line.indexOf("ظاهرة=نعم") !== -1).length;
  check(!!thickLayer && windowsAfter === windowsBefore && buildsAfter === buildsBefore, "island ring pref change updates layers without rebuilding the window");
  check(live.state.logs.some((line) => line.indexOf("إعدادات تغيرت: لون=") !== -1 && line.indexOf("مصدر=") !== -1 && line.indexOf("زمن=") !== -1), "island ring logs the live settings change");
  const shapes = ["ثعبان", "نبض", "نقاط", "شحن", "تنفس", "مذنب مزدوج", "موجة", "نبض قلب", "شرر", "قوس متحرك", "رادار", "لمعان", "مزدوج"];
  const palette = ["أبيض", "ذهبي", "أخضر", "قوس", "محيط", "غروب", "نيون", "نعناع", "جليد", "حمم", "بنفسجي", "وردي", "شفق", "نحاسي", "فيروزي", "أرجواني", "ليموني", "توتي", "فضي", "زيتوني", "كوبالت", "مرجاني", "طيف"];
  for (const style of shapes) {
    const painted = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: style, color: "أبيض", stateColors: false });
    painted.advance(20);
    let previous = "";
    let changed = true;
    for (const color of palette) {
      painted.setPref("color", color);
      // 120ms: the 50ms coalescer can be re-armed by the 0.5s fallback watcher.
      painted.advance(120);
      const gradient = (painted.state.layers || []).find((layer) => layer.__cls === "CAGradientLayer");
      const glow = (painted.state.layers || []).find((layer) => layer._stroke && layer._lineWidth);
      const stop = gradient && gradient._colors && gradient._colors[0] && (gradient._colors[0].__raw || gradient._colors[0])._rgba;
      const stroke = glow && glow._stroke && (glow._stroke.__raw || glow._stroke)._rgba;
      const mark = JSON.stringify(stop) + "|" + JSON.stringify(stroke);
      if (!gradient || !stop || mark === previous) changed = false;
      previous = mark;
    }
    check(changed, "island ring recolors every layer for each color on " + style);
  }
  const lpm = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "بنفسجي", stateColors: true, lowPowerColor: true }, { lowPower: true });
  lpm.advance(50);
  const lpmGradient = (lpm.state.layers || []).find((layer) => layer.__cls === "CAGradientLayer");
  const purple = lpmGradient && lpmGradient._colors && lpmGradient._colors[0] && (lpmGradient._colors[0].__raw || lpmGradient._colors[0])._rgba;
  check(!!(purple && Math.abs(purple[0] - 0.82) < 0.001 && Math.abs(purple[2] - 1) < 0.001), "island ring keeps the chosen purple color while Low Power Mode is on");
  check(lpm.state.logs.some((line) => line.indexOf("مؤشر خفيف: توفير الطاقة") !== -1), "island ring logs the Low Power Mode indicator");
  check(lpm.state.logs.every((line) => line.indexOf("اللون من الحالة: توفير الطاقة") === -1), "island ring does not log a Low Power Mode color override");
  lpm.setPref("color", "حمم");
  lpm.advance(60);
  const lava = lpmGradient && lpmGradient._colors && lpmGradient._colors[0] && (lpmGradient._colors[0].__raw || lpmGradient._colors[0])._rgba;
  check(!!(lava && Math.abs(lava[0] - 1) < 0.001 && Math.abs(lava[1] - 0.72) < 0.001), "island ring applies the chosen lava color during Low Power Mode");
  check(lpm.state.logs.some((line) => line.indexOf("إعدادات تغيرت: لون=حمم") !== -1 && line.indexOf("مصدر=مختار") !== -1), "island ring logs that the chosen color won during Low Power Mode");
  const lowMark = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "قوس", lowPulse: true }, { batteryLevel: 0.15, batteryState: 1 });
  lowMark.advance(6000);
  const lowGradient = (lowMark.state.layers || []).find((layer) => layer.__cls === "CAGradientLayer");
  const rainbow = lowGradient && lowGradient._colors && lowGradient._colors[0] && (lowGradient._colors[0].__raw || lowGradient._colors[0])._rgba;
  check(!!(rainbow && Math.abs(rainbow[0] - 0.45) < 0.001), "island ring keeps the chosen color while the low battery pulse is on");
  check(lowMark.state.logs.some((line) => line.indexOf("مؤشر خفيف: بطارية منخفضة") !== -1), "island ring logs the low battery indicator");
  const burst = boot(file, { enabled: true, resumeAfterInject: false, panic: false, style: "نبض", color: "أبيض", thickness: 2.5, stateColors: false, glowPower: 40 });
  burst.advance(20);
  const burstWindows = burst.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  const burstBuilds = burst.state.logs.filter((line) => line.indexOf("ظاهرة=نعم") !== -1).length;
  const burstAnims = (burst.state.animations || []).length;
  const burstLogs = burst.state.logs.filter((line) => line.indexOf("إعدادات تغيرت: لون=") !== -1).length;
  for (let i = 0; i < 20; i++) burst.setPref("glowPower", 10 + i);
  check(burst.state.logs.filter((line) => line.indexOf("إعدادات تغيرت: لون=") !== -1).length === burstLogs, "island ring waits for the slider burst to settle");
  burst.advance(60);
  const burstLogsAfter = burst.state.logs.filter((line) => line.indexOf("إعدادات تغيرت: لون=") !== -1).length;
  const burstWindowsAfter = burst.state.views.filter((v) => (v.__raw || v).__cls === "UIWindow").length;
  const burstBuildsAfter = burst.state.logs.filter((line) => line.indexOf("ظاهرة=نعم") !== -1).length;
  check(burstLogsAfter === burstLogs + 1, "island ring coalesces a slider burst into one live update");
  check(burstWindowsAfter === burstWindows && burstBuildsAfter === burstBuilds, "island ring slider burst does not rebuild the window");
  check((burst.state.animations || []).length === burstAnims, "island ring slider burst keeps the existing animations");
  check(live.liveTimers().every((timer) => timer.interval >= 50), "island ring pref watcher stays at or above 50ms");
}

{
  const file = path.join(ROOT, repo.packages.find((p) => p.id === "er-island-ring").file);
  const touch = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true, touchStrength: 80, style: "نبض", color: "أبيض" });
  touch.advance(60);
  const frame = touch.state.curtain._frame;
  const cx = frame[0] + frame[2] / 2;
  const cy = frame[1] + frame[3] / 2;
  const timersBefore = touch.liveTimers().length;
  const keysOf = (state) => (state.animations || []).map((anim) => anim.key);
  touch.fireTouch("began", cx, cy);
  check(touch.state.logs.some((line) => line.indexOf("استجابة اللمس=نعم") !== -1), "island ring logs that the touch reaction is on");
  check(keysOf(touch.state).indexOf("touchPress") !== -1, "island ring answers a touch down on the island");
  touch.fireTouch("moved", cx + 60, cy);
  check(keysOf(touch.state).indexOf("touchDrag") !== -1, "island ring follows a finger drag with a streak");
  touch.fireTouch("ended", cx + 60, cy);
  check(keysOf(touch.state).indexOf("touchSwipe") !== -1, "island ring kicks the ring on a swipe");
  check(touch.liveTimers().length === timersBefore, "island ring touch reaction adds no timer");
  touch.fireTouch("began", cx, cy);
  touch.fireTouch("ended", cx + 2, cy + 1);
  check(keysOf(touch.state).some((key) => key === "touchTap"), "island ring flashes a ripple on a tap");

  // شريط اللمس: الدوران على التدرج، مو على طبقة الشكل. تدوير الطبقة كان يطلّع قوس برا الحلقة.
  const spin = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true, touchStrength: 80 });
  spin.advance(60);
  const spinFrame = spin.state.curtain._frame;
  const spinX = spinFrame[0] + spinFrame[2] / 2;
  const spinY = spinFrame[1] + spinFrame[3] / 2;
  spin.fireTouch("began", spinX, spinY);
  spin.fireTouch("moved", spinX + 70, spinY);
  spin.fireTouch("ended", spinX + 70, spinY);
  const rotated = (spin.state.animations || [])
    .filter((anim) => anim.keyPath === "transform.rotation.z")
    .map((anim) => (spin.state.layers || []).find((layer) => layer.__id === anim.layer))
    .filter(Boolean);
  check(rotated.length > 0 && rotated.every((layer) => layer.__cls === "CAGradientLayer"),
    "island ring rotates the streak gradient, not a shape layer");
  check((spin.state.animations || []).some((anim) => anim.key === "touchSwipeOp"), "island ring fades the touch streak out on release");

  const quiet = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true });
  quiet.advance(60);
  const quietBefore = (quiet.state.animations || []).length;
  quiet.fireTouch("began", 6, 600);
  quiet.fireTouch("ended", 6, 600);
  check((quiet.state.animations || []).length === quietBefore, "island ring ignores a touch away from the island");

  const off = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: false });
  off.advance(60);
  const offBefore = (off.state.animations || []).length;
  off.fireTouch("began", cx, cy);
  off.fireTouch("ended", cx, cy);
  check((off.state.animations || []).length === offBefore, "island ring leaves the island alone when the touch reaction is off");

  const buzz = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true, haptic: true });
  buzz.advance(60);
  buzz.fireTouch("began", cx, cy);
  buzz.fireTouch("ended", cx, cy);
  check(buzz.state.hapticCalls > 0, "island ring buzzes on a tap when the haptic switch is on");

  const silent = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true });
  silent.advance(60);
  silent.fireTouch("began", cx, cy);
  silent.fireTouch("ended", cx, cy);
  check(silent.state.hapticCalls === 0, "island ring stays silent when the haptic switch is off");

  const offSwitch = boot(file, { enabled: true, resumeAfterInject: false, panic: false, touchReaction: true });
  offSwitch.advance(60);
  offSwitch.setPref("touchReaction", false);
  offSwitch.advance(80);
  const switchBefore = (offSwitch.state.animations || []).length;
  offSwitch.fireTouch("began", cx, cy);
  check((offSwitch.state.animations || []).length === switchBefore, "island ring stops answering touches when the switch is turned off live");
}

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
