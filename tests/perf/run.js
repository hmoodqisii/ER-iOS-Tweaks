#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createBridge } = require("./bridge");

const ROOT = path.resolve(__dirname, "../..");
const REPO = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));
const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? "PASS" : "FAIL") + " " + name + " — " + detail);
}
function heapMB() {
  if (global.gc) global.gc();
  return process.memoryUsage().heapUsed / (1024 * 1024);
}
function boot(file, prefs, extra = {}) {
  const body = JSON.parse(fs.readFileSync(file, "utf8"));
  const bridge = createBridge(Object.assign({ prefs: { recommended: true, ...prefs }, powerSaver: body.id === "er-power-saver" }, extra));
  const context = { console, Date, Math, Number, String, JSON, Array, Object, ...bridge.contextExtras() };
  vm.createContext(context);
  vm.runInContext(body.script, context);
  return bridge;
}

const SIZES = [
  { name: "SE", width: 375, height: 667 },
  { name: "standard", width: 393, height: 852 },
  { name: "Pro Max", width: 430, height: 932 },
  { name: "Air", width: 420, height: 912 },
];

for (const entry of REPO.packages) {
  const file = path.join(ROOT, entry.file);
  record(entry.id + " size", fs.statSync(file).size < 200000, fs.statSync(file).size + " bytes");
  const live = boot(file, { enabled: true });
  live.advance(100);
  if (entry.id === "er-island-ring") {
    const fast = live.state.timers.filter((t) => !t.cancelled && t.repeat && t.interval < 1000);
    const animated = new Set((live.state.animations || []).map((anim) => anim.layer));
    const mixed = (live.state.layers || []).filter((layer) => layer._mask && Number(layer._shadowRadius || 0) > 0);
    record(entry.id + " zero per-frame JS", fast.length === 0 && (live.state.animations || []).length > 0,
      `fastTimers=${fast.length} animations=${(live.state.animations || []).length}`);
    record(entry.id + " frame budget", fast.length === 0 && animated.size <= 2 && mixed.length === 0,
      `fastTimers=${fast.length} animatedLayers=${animated.size} maskAndShadow=${mixed.length}`);
  }
  const start = heapMB();
  live.advance(2 * 60 * 60 * 1000);
  const end = heapMB();
  record(entry.id + " 2h stress", end - start <= 30, `heap ${start.toFixed(2)}→${end.toFixed(2)} MB`);
  live.setPref("panic", true);
  record(entry.id + " panic", live.liveTimers().length === 0, `timers=${live.liveTimers().length}`);
  for (const size of SIZES) {
    const sized = boot(file, { enabled: true }, { width: size.width, height: size.height });
    sized.advance(100);
    sized.setPref("panic", true);
    record(entry.id + " " + size.name, sized.liveTimers().length === 0, "panic cleared timers");
  }
}

{
  const ring = boot(path.join(ROOT, REPO.packages.find((p) => p.id === "er-island-ring").file), { enabled: true });
  const saver = boot(path.join(ROOT, REPO.packages.find((p) => p.id === "er-power-saver").file), { enabled: true });
  ring.advance(100);
  saver.advance(100);
  saver.setPref("panic", true);
  record("isolation", ring.liveTimers().length > 0 && saver.liveTimers().length === 0,
    `ring=${ring.liveTimers().length} saver=${saver.liveTimers().length}`);
}

{
  const live = REPO.packages.map((entry) => boot(path.join(ROOT, entry.file), { enabled: true }));
  for (const item of live) item.advance(100);
  const timers = live.map((item) => item.liveTimers().length);
  live[0].setPref("panic", true);
  const quiet = new Set(["er-no-camera-swipe", "er-face-skip"]);
  record("isolation all fifteen", live[0].liveTimers().length === 0 && live.every((item, idx) => idx === 0 || quiet.has(REPO.packages[idx].id) || item.liveTimers().length > 0),
    "timers=" + timers.join(","));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${results.length} total, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
