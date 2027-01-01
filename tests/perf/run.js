#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createBridge } = require("./bridge");

const ROOT = path.resolve(__dirname, "../..");
const BUDGETS = JSON.parse(fs.readFileSync(path.join(__dirname, "budgets.json"), "utf8"));
const REPO = JSON.parse(fs.readFileSync(path.join(ROOT, "repo.json"), "utf8"));

function percentile(values, p) {
  if (!values.length) return 0;
  const s = values.slice().sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[i];
}
function heapMB() {
  if (global.gc) global.gc();
  return process.memoryUsage().heapUsed / (1024 * 1024);
}
function load(file) {
  return JSON.parse(fs.readFileSync(file, "utf8")).script;
}
function boot(file, prefs) {
  const id = JSON.parse(fs.readFileSync(file, "utf8")).id;
  const bridge = createBridge({
    prefs: { resumeAfterInject: true, recommended: true, ...prefs },
    powerSaver: id === "er-power-saver",
  });
  const context = { console, Date, Math, Number, String, JSON, Array, Object, ...bridge.contextExtras() };
  vm.createContext(context);
  const t0 = process.hrtime.bigint();
  vm.runInContext(load(file), context);
  const bootMs = Number(process.hrtime.bigint() - t0) / 1e6;
  return { bridge, bootMs };
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? "PASS" : "FAIL") + " " + name + " — " + detail);
}

const DEVICES = [
  { name: "SE", width: 375, height: 667, scale: 2 },
  { name: "standard", width: 393, height: 852, scale: 3 },
  { name: "Pro Max", width: 430, height: 932, scale: 3 },
  { name: "Air", width: 420, height: 912, scale: 3 },
];

const summary = [];
for (const entry of REPO.packages) {
  const file = path.join(ROOT, entry.file);
  const bytes = fs.statSync(file).size;
  record(entry.id + " size", bytes < BUDGETS.packageBytes, bytes + " bytes");

  const idle = boot(file, { enabled: false, resumeAfterInject: false });
  record(entry.id + " idle boot", idle.bootMs <= BUDGETS.bootMs && idle.bridge.liveTimers().length === 0,
    `boot=${idle.bootMs.toFixed(2)}ms timers=${idle.bridge.liveTimers().length}`);

  const live = boot(file, { enabled: true, resumeAfterInject: true });
  live.bridge.advance(240);
  const samples = [];
  const calls = [];
  for (let i = 0; i < 80; i++) {
    const before = live.bridge.state.bridgeCalls;
    live.bridge.advance(80, (dt) => samples.push(dt));
    calls.push(live.bridge.state.bridgeCalls - before);
  }
  const p95 = percentile(samples, 95);
  const max = samples.length ? Math.max(...samples) : 0;
  const maxCalls = calls.length ? Math.max(...calls) : 0;
  record(entry.id + " tick", p95 <= BUDGETS.tickP95Ms && max <= BUDGETS.tickMaxMs && maxCalls <= BUDGETS.maxBridgeCallsPerTick,
    `p95=${p95.toFixed(3)}ms max=${max.toFixed(3)}ms calls=${maxCalls}`);

  const startHeap = heapMB();
  live.bridge.advance(BUDGETS.longRunMs);
  const endHeap = heapMB();
  record(entry.id + " long run", endHeap - startHeap <= BUDGETS.heapGrowthMB,
    `heap ${startHeap.toFixed(2)}→${endHeap.toFixed(2)} MB`);

  const stress = boot(file, { enabled: true, resumeAfterInject: true });
  const stressHeap = heapMB();
  stress.bridge.advance(2 * 60 * 60 * 1000);
  const stressEnd = heapMB();
  record(entry.id + " 2h stress", stressEnd - stressHeap <= BUDGETS.heapGrowthMB,
    `heap ${stressHeap.toFixed(2)}→${stressEnd.toFixed(2)} MB`);
  stress.bridge.setPref("panic", true);

  live.bridge.setPref("panic", true);
  const timers = live.bridge.liveTimers().length;
  const views = entry.id === "er-power-saver"
    ? live.bridge.state.views.filter((v) => {
        const raw = v.__raw || v;
        return raw.__cls === "SBFTouchPassThroughWindow" || raw.__cls === "UIWindow";
      }).length
    : live.bridge.attachedOverlay().length;
  record(entry.id + " panic teardown", timers === BUDGETS.teardownTimers && views === BUDGETS.teardownAttachedViews,
    `timers=${timers} attached=${views}`);

  for (const device of DEVICES) {
    const sized = createBridge({ width: device.width, height: device.height, scale: device.scale, prefs: { enabled: true, resumeAfterInject: true } });
    const ctx = { console, Date, Math, Number, String, JSON, Array, Object, ...sized.contextExtras() };
    vm.createContext(ctx);
    vm.runInContext(load(file), ctx);
    sized.advance(200);
    sized.setPref("panic", true);
    record(entry.id + " " + device.name, sized.liveTimers().length === 0 && sized.attachedOverlay().length === 0,
      `timers=${sized.liveTimers().length} views=${sized.attachedOverlay().length}`);
  }

  summary.push({ id: entry.id, bytes, bootMs: idle.bootMs, p95, max, maxCalls, heapGrowth: endHeap - startHeap, timers, views });
}

{
  const a = boot(path.join(ROOT, REPO.packages[0].file), { enabled: true, resumeAfterInject: true });
  const b = boot(path.join(ROOT, REPO.packages[1].file), { enabled: true, resumeAfterInject: true });
  a.bridge.advance(200);
  b.bridge.advance(200);
  a.bridge.setPref("panic", true);
  b.bridge.advance(200);
  record("isolation panic", a.bridge.liveTimers().length === 0 && b.bridge.liveTimers().length > 0,
    `a=${a.bridge.liveTimers().length} b=${b.bridge.liveTimers().length}`);
}

const outDir = path.join(__dirname, "out");
fs.mkdirSync(outDir, { recursive: true });
const report = { measuredAt: new Date().toISOString(), node: process.version, budgets: BUDGETS, summary, results };
fs.writeFileSync(path.join(outDir, "last-run.json"), JSON.stringify(report, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
