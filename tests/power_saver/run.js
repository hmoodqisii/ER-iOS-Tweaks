#!/usr/bin/env node
"use strict";

/* Strict mock, avoided-work counts, isolation, and four screen sizes.
 * This is not an iPhone and cannot measure battery. */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { createBridge } = require("../perf/bridge");

const ROOT = path.resolve(__dirname, "../..");
const repo = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));
const entry = repo.packages.find((p) => p.id === "er-power-saver");
const other = repo.packages.find((p) => p.id === "er-island-ring");

const results = [];
function check(cond, msg) {
  results.push({ ok: !!cond, msg });
  console.log((cond ? "PASS" : "FAIL") + " " + msg);
}

function load(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function boot(file, prefs, extra = {}) {
  const body = load(file);
  const bridge = createBridge({
    prefs: Object.assign({ recommended: true }, prefs),
    powerSaver: body.id === "er-power-saver",
    wallpaperClass: extra.wallpaperClass,
    dockClass: extra.dockClass,
    width: extra.width,
    height: extra.height,
    scale: extra.scale,
    model: extra.model,
  });
  const context = {
    console, Date, Math, Number, String, JSON, Array, Object,
    ...bridge.contextExtras(),
  };
  vm.createContext(context);
  vm.runInContext(body.script, context);
  return bridge;
}

function wallpaper(bridge) {
  return bridge.state.views.map((v) => v.__raw || v).find((v) => v.__cls === "SBFWallpaperView" || v.__cls === "PBUIWallpaperView");
}
function dock(bridge) {
  const views = bridge.state.views.map((v) => v.__raw || v);
  const platter = views.find((v) => v.__cls === "SBFloatingDockPlatterView");
  if (platter) return platter;
  const phone = views.find((v) => v.__cls === "SBDockView");
  return phone && phone._background ? phone._background : phone;
}
function folder(bridge) {
  return bridge.state.views.map((v) => v.__raw || v).find((v) => v.__cls === "SBFolderBackgroundView");
}
function notes(bridge) {
  return bridge.state.views.map((v) => v.__raw || v).find((v) => v.__cls === "NCNotificationListView");
}
function avoidedLine(bridge) {
  return bridge.state.logs.filter((line) => line.includes("تطبيق")).pop() || "";
}

check(!!entry, "repo.json lists er-power-saver");
const file = path.join(ROOT, entry.file);
const body = load(file);
const bytes = fs.readFileSync(file);
const digest = crypto.createHash("sha256").update(bytes).digest("hex");
check(digest === entry.sha256, "sha256 matches served package bytes");
check(!bytes.toString("utf8").endsWith("\n"), "package bytes have no trailing newline");
check(bytes.length < 2 * 1024 * 1024, "package under 2 MB (" + bytes.length + " bytes)");

const script = body.script;
for (const banned of [
  "preferredFrameRateRange", "CAFrameRateRange", "maximumFramesPerSecond",
  "preferredFramesPerSecond", "UIAccessibility",
]) {
  check(!script.includes(banned), "script does not mention " + banned);
}

{
  const idle = boot(file, { enabled: false, resumeAfterInject: false, panic: false });
  check(idle.liveTimers().length === 0, "idle: no timers");
  check(wallpaper(idle)._parallax === true, "idle: wallpaper parallax stays on");
  check(dock(idle)._glass === true, "idle: dock glass stays on");
}

{
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false, recommended: true });
  live.advance(50);
  const wall = wallpaper(live);
  check(wall._parallax === false, "recommended: wallpaper parallax off");
  check(wall._sample === false, "recommended: colour sampling off");
  check(wall._blurGen === false, "recommended: wallpaper blur generation off");
  check((wall._motion || []).length === 0, "recommended: wallpaper motion effects removed");
  check(dock(live)._glass === false, "recommended: dock glass removed");
  check(folder(live)._hidden === false, "recommended: folder background stays, its switch was dropped");
  check(notes(live)._hidden === false, "recommended: notification list stays visible");
  check(!live.state.views.some((v) => {
    const raw = v.__raw || v;
    return raw.__cls === "SBFTouchPassThroughWindow" || raw.__cls === "UIWindow";
  }), "recommended: no overlay window");
  const line = avoidedLine(live);
  check(line.includes("ميل="), "mock reports applied counts: " + line);
  check(/ميل=[1-9]/.test(line), "parallax count is at least 1");
  check(/زجاج=[1-9]/.test(line), "dock count is at least 1");
  check(/خلفيات=[1-9]/.test(line), "wallpaper view count is at least 1");
  check(/حركة=[1-9]/.test(line), "motion count is at least 1");
  check(script.indexOf("CADisplayLink") === -1, "display links touched stays 0");
  check(live.state.displayLinkTouched === 0, "mock display-link counter stays 0");

  live.setPref("panic", true);
  check(live.liveTimers().length === 0, "panic stops the poll timer");
  check(wallpaper(live)._parallax === true, "panic restores wallpaper parallax");
  check(dock(live)._glass === true, "panic restores dock glass");
}

{
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false, recommended: true }, { wallpaperClass: "PBUIWallpaperView" });
  live.advance(20);
  check(wallpaper(live) && wallpaper(live)._parallax === false, "superclass wallpaper view still loses parallax");
  check(/خلفيات=[1-9]/.test(avoidedLine(live)), "superclass wallpaper search counts the live view");
}

{
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false, recommended: true }, { dockClass: "SBDockView" });
  live.advance(20);
  check(dock(live) && dock(live)._glass === false, "normal dock background loses its glass");
  check(/دوك=[1-9]/.test(avoidedLine(live)), "normal dock search counts the live dock");
  live.setPref("panic", true);
  check(dock(live)._glass === true, "panic restores normal dock glass");
}

{
  const live = boot(file, {
    enabled: true, resumeAfterInject: false, panic: false, recommended: false,
    wallpaperParallax: true,
  });
  live.advance(20);
  check(wallpaper(live)._parallax === false, "custom: wallpaper parallax toggle works alone");
  check(dock(live)._glass === true, "custom: dock glass stays when its toggle is off");
  live.setPref("enabled", false);
  check(wallpaper(live)._parallax === true, "disable restores wallpaper parallax");
}

{
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  live.advance(20);
  live.setSwitch(false);
  check(live.liveTimers().length === 0, "tweak switch off stops timers");
  check(wallpaper(live)._parallax === true, "tweak switch off restores parallax");
}

{
  const sizes = [
    { name: "SE", width: 375, height: 667, scale: 2, model: "iPhone14,6" },
    { name: "standard", width: 390, height: 844, scale: 3, model: "iPhone15,2" },
    { name: "Pro Max", width: 430, height: 932, scale: 3, model: "iPhone16,2" },
    { name: "Air", width: 420, height: 912, scale: 3, model: "iPhone18,4" },
  ];
  for (const size of sizes) {
    const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false }, size);
    live.advance(20);
    check(wallpaper(live)._parallax === false, size.name + " applies recommended savings");
    check(live.state.logs.some((line) => line.includes(size.width + "x" + size.height)), size.name + " logs its screen size");
    live.setPref("panic", true);
    check(wallpaper(live)._parallax === true, size.name + " panic restores parallax");
    check(live.liveTimers().length === 0, size.name + " panic leaves no timers");
  }
}

{
  const brewFile = path.join(ROOT, other.file);
  const brew = boot(brewFile, { enabled: true, resumeAfterInject: false, panic: false });
  brew.advance(400);
  const brewViews = brew.attachedOverlay().length;
  check(brewViews > 0, "isolation: Island Ring still draws with Power Saver absent from its process");

  const saver = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  saver.advance(50);
  check(!saver.state.views.some((v) => {
    const raw = v.__raw || v;
    return raw.__cls === "SBFTouchPassThroughWindow" || raw.__cls === "UIWindow";
  }), "isolation: Power Saver adds no overlay beside Island Ring");
  check(wallpaper(saver)._parallax === false, "isolation: Power Saver still applies in its own mock");

  const brewAgain = boot(brewFile, { enabled: true, resumeAfterInject: false, panic: false });
  brewAgain.advance(400);
  check(brewAgain.attachedOverlay().length === brewViews, "isolation: Island Ring overlay count is unchanged");
}

{
  const live = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  const errors = [];
  const orig = live.contextExtras;
  live.advance(20);
  const before = live.state.logs.length;
  live.advance(20000);
  const added = live.state.logs.slice(before);
  const repeats = added.filter((line) => /no method|Error/.test(line));
  check(repeats.length === 0, "long run does not flood error logs (" + repeats.length + ")");
  check(live.state.logs.length - before < 20, "long run log growth stays small");
}

{
  const extras = createBridge({ powerSaver: true }).contextExtras();
  let rejected = false;
  try { extras.cls("CADisplayLink").preferredFramesPerSecond(); } catch (e) {
    rejected = String(e).includes("no method");
  }
  check(rejected, "strict mock rejects CADisplayLink preferredFramesPerSecond");
}

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
