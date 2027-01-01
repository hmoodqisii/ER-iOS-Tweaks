#!/usr/bin/env node
/* Offline stand-in for the jinsb JS bridge. Not an iPhone. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createBridge } = require("../tests/perf/bridge");

const ROOT = path.resolve(__dirname, "..");
const repo = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));

function boot(file, prefs) {
  const body = JSON.parse(fs.readFileSync(file, "utf8"));
  const bridge = createBridge({ prefs, powerSaver: body.id === "er-power-saver" });
  const context = {
    console, Date, Math, Number, String, JSON, Array, Object,
    ...bridge.contextExtras(),
  };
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
  const hookOnly = entry.id === "er-power-saver";
  const overlayCount = (bridge) => hookOnly
    ? bridge.state.views.filter((v) => {
        const raw = v.__raw || v;
        return raw.__cls === "SBFTouchPassThroughWindow" || raw.__cls === "UIWindow";
      }).length
    : bridge.attachedOverlay().length;
  const idle = boot(file, { enabled: false, resumeAfterInject: false, panic: false });
  check(idle.liveTimers().length === 0, entry.id + " stays idle while Enable is off");
  check(overlayCount(idle) === 0, entry.id + " draws nothing while Enable is off");

  const waiting = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  check(overlayCount(waiting) === 0, entry.id + " waits after Inject when resume is off");
  if (hookOnly) {
    check(waiting.liveTimers().length === 0, entry.id + " waits after Inject when resume is off");
  }

  const live = boot(file, { enabled: true, resumeAfterInject: true, panic: false, recommended: true });
  live.advance(400);
  if (hookOnly) {
    check(live.liveTimers().length > 0, entry.id + " runs a poll timer after enable + resume");
    check(overlayCount(live) === 0, entry.id + " draws no overlay");
  } else {
    check(live.liveTimers().length > 0, entry.id + " runs a timer after enable + resume");
    const labels = live.state.views.filter((v) => v.__cls === "UILabel" && !v._removed && String(v._text || ""));
    check(labels.every((v) => v._align === 4 || v._align === 2), entry.id + " Arabic labels use right or natural alignment");
    check(labels.every((v) => !/^[)\\].]/.test(String(v._text || ""))), entry.id + " Arabic labels do not start with reversed punctuation");
  }
  check(!live.state.logs.some((line) => line.includes("dataWithBase64EncodedString")), entry.id + " did not hit the unsupported NSData class method");
  live.setPref("panic", true);
  check(live.liveTimers().length === 0, entry.id + " panic stops timers");
  check(overlayCount(live) === 0, entry.id + " panic removes overlay views");

  if (!hookOnly) {
    const powered = boot(file, { enabled: true, resumeAfterInject: true, panic: false, pauseOnLowPower: true });
    powered.advance(200);
    powered.state.lowPower = true;
    powered.advance(6000);
    check(powered.liveTimers().length > 0, entry.id + " low power keeps the watch timer");
    const hiddenRoot = powered.state.views.some((v) => v._hidden && v._frame && v._frame[2] === powered.state.device.width && v._frame[3] === powered.state.device.height);
    check(hiddenRoot, entry.id + " low power hides the overlay");
    powered.state.lowPower = false;
    powered.advance(6000);
    const shownRoot = powered.state.views.some((v) => !v._hidden && !v._removed && v._frame && v._frame[2] === powered.state.device.width && v._superview);
    check(shownRoot, entry.id + " resumes after Low Power Mode ends");
    powered.setPref("panic", true);

    const stopped = boot(file, { enabled: true, resumeAfterInject: true, panic: false });
    stopped.advance(120);
    const chip = stopped.state.recognizers.find((r) => String(r._name || "").endsWith("haltchip"));
    check(!!chip, entry.id + " has a five-tap stop chip");
    if (chip) {
      for (let i = 0; i < 5; i++) stopped.fireGesture(chip._name);
      check(stopped.liveTimers().length === 0, entry.id + " five taps stop timers");
      check(stopped.attachedOverlay().length === 0, entry.id + " five taps remove the overlay");
    }
  }

  if (!hookOnly) {
    const se = createBridge({ width: 375, height: 667, scale: 2, prefs: { enabled: true, resumeAfterInject: true } });
    const seCtx = { console, Date, Math, Number, String, JSON, Array, Object, ...se.contextExtras() };
    vm.createContext(seCtx);
    vm.runInContext(JSON.parse(fs.readFileSync(file, "utf8")).script, seCtx);
    se.advance(200);
    const overflow = se.state.views.filter((v) => v.__cls === "UILabel" && !v._removed && v._frame && (v._frame[0] < -1 || v._frame[0] + v._frame[2] > 376));
    check(overflow.length === 0, entry.id + " Arabic labels stay inside the SE width");
    se.setPref("panic", true);
  }

  const switched = boot(file, { enabled: true, resumeAfterInject: true, panic: false, recommended: true });
  switched.advance(200);
  switched.setSwitch(false);
  check(switched.liveTimers().length === 0, entry.id + " switch off stops timers");
}

{
  const bridge = createBridge();
  const extras = bridge.contextExtras();
  let rejected = false;
  try {
    extras.cls("NSData").dataWithBase64EncodedString_options_("aaaa", 0);
  } catch (e) {
    rejected = String(e).includes("no method dataWithBase64EncodedString_options:");
  }
  check(rejected, "mock bridge rejects NSData dataWithBase64EncodedString:options:");
  const data = extras.cls("NSData").alloc().initWithBase64EncodedString_options_("aaaa", 0);
  const image = extras.cls("UIImage").imageWithData_(data);
  check(!!data && !!image && bridge.state.imageDecodes === 1, "mock bridge accepts alloc/initWithBase64EncodedString:options: then imageWithData:");
}

{
  const file = path.join(ROOT, repo.packages[0].file);
  const ramadan = boot(file, { enabled: true, resumeAfterInject: true, occasions: true });
  ramadan.state.hijriMonth = 9;
  ramadan.state.hijriDay = 10;
  ramadan.setPref("opacity", 100);
  ramadan.advance(80);
  const ramadanText = ramadan.state.views.some((v) => String(v._text || "").indexOf("رمضان") !== -1);
  check(ramadanText, "Ramadan skin label appears when Hijri month is 9");

  const founding = createBridge({
    prefs: { enabled: true, resumeAfterInject: true, occasions: true },
    hijriOK: false,
    year: 2027,
    month: 2,
    day: 22,
    hijriMonth: 1,
  });
  const foundingCtx = {
    console, Date, Math, Number, String, JSON, Array, Object,
    ...founding.contextExtras(),
  };
  vm.createContext(foundingCtx);
  vm.runInContext(JSON.parse(fs.readFileSync(file, "utf8")).script, foundingCtx);
  founding.advance(80);
  const foundingText = founding.state.views.some((v) => String(v._text || "").indexOf("التأسيس") !== -1);
  check(foundingText, "Founding Day skin uses the fallback date table when Hijri calendar fails");

  const quiet = boot(file, { enabled: true, resumeAfterInject: true, haptic: false });
  quiet.advance(80);
  const chip = quiet.state.recognizers.find((r) => String(r._name || "").endsWith("haltchip"));
  if (chip) quiet.fireGesture(chip._name);
  check(quiet.state.hapticCalls === 0, "haptic stays off by default");

  const buzz = boot(file, { enabled: true, resumeAfterInject: true, haptic: true });
  buzz.advance(80);
  const chip2 = buzz.state.recognizers.find((r) => String(r._name || "").endsWith("haltchip"));
  if (chip2) buzz.fireGesture(chip2._name);
  check(buzz.state.hapticCalls > 0, "haptic fires only when the pref is on");

  const filmed = createBridge({
    prefs: { enabled: true, resumeAfterInject: true },
    captured: true,
  });
  const filmedCtx = { console, Date, Math, Number, String, JSON, Array, Object, ...filmed.contextExtras() };
  vm.createContext(filmedCtx);
  vm.runInContext(JSON.parse(fs.readFileSync(file, "utf8")).script, filmedCtx);
  filmed.advance(200);
  const chipHidden = filmed.state.views.some((v) => String(v._text || "") === "×" && v._hidden);
  check(chipHidden, "TikTok capture hides the stop chip");
  filmed.state.captured = false;
  filmed.advance(200);
  const chipShown = filmed.state.views.some((v) => String(v._text || "") === "×" && !v._hidden && !v._removed);
  check(chipShown, "stop chip returns after capture ends");

  const banner = boot(file, { enabled: true, resumeAfterInject: true });
  banner.advance(80);
  const hook = banner.state.hooks.find((h) => String(h.sel).indexOf("postNotificationRequest") !== -1);
  check(!!hook, "banner presentation hook is installed");
  if (hook) {
    let passed = false;
    hook.fn(null, () => { passed = true; }, null, null);
    check(passed, "banner hook calls the original presentation");
  }
}

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
