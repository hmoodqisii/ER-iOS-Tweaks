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
  const bridge = createBridge({ prefs });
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
  const idle = boot(file, { enabled: false, resumeAfterInject: false, panic: false });
  check(idle.liveTimers().length === 0, entry.id + " stays idle while Enable is off");
  check(idle.attachedOverlay().length === 0, entry.id + " draws nothing while Enable is off");

  const waiting = boot(file, { enabled: true, resumeAfterInject: false, panic: false });
  check(waiting.attachedOverlay().length === 0, entry.id + " waits after Inject when resume is off");

  const live = boot(file, { enabled: true, resumeAfterInject: true, panic: false });
  live.advance(400);
  check(live.liveTimers().length > 0, entry.id + " runs a timer after enable + resume");
  check(!live.state.logs.some((line) => line.includes("dataWithBase64EncodedString")), entry.id + " did not hit the unsupported NSData class method");
  live.setPref("panic", true);
  check(live.liveTimers().length === 0, entry.id + " panic stops timers");
  check(live.attachedOverlay().length === 0, entry.id + " panic removes overlay views");

  const switched = boot(file, { enabled: true, resumeAfterInject: true, panic: false });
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

const failed = results.filter((r) => !r.ok);
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
