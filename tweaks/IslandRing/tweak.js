// حلقة الجزيرة 1.4.0
// خط واقعي يدور حول الجزيرة. الرسم من Core Animation على كرت الشاشة.
// ما فيه نبضة جافاسكربت لكل إطار. الطبقة ما تستقبل لمس، واللمس يمر للجزيرة.
// الحلقة تستجيب للمس والحركات من خطافات سلبية ترجع الأصل، وتحرك طبقات جاهزة.
// التفعيل مطفي من البداية.

const NAME = "حلقة الجزيرة";
const POLL = 5;
const HOST_H = 120;
const HOST_MAX = 280;

let hostView = null;
let shape = null;
let glow = null;
let gradient = null;
let highlight = null;
let track = null;
let fadeLayers = [];
let percentLabel = null;
let passWindow = null;
let stopPoll = null;
let switchOn = true;
let batteryHeld = false;
let batteryWasOn = null;
let notifyUntil = 0;
let lastLevel = -1;
let lowPulseOn = false;
let logged = {};
let islandFrom = "";
let lastReport = "";
let islandView = null;
let lastIslandKey = "";
let hostH = HOST_H;
let islandHooks = false;
let followBusy = false;
let holder = null;
let lastState = "";
let lastRawFrame = "";
let lastIslandRect = null;
let lastPathRect = null;
let lastArea = 0;
let wasCharging = false;
let lockedIsland = "";
let lastPrefs = "";
let lastStyle = "";
let glowLayer = null;
let emitter = null;
let emitterCell = null;
let mark = null;
let lastMark = "";
let stopPrefs = null;
let prefGen = 0;
let lastThick = 0;
let rippleA = null;
let rippleB = null;
let streak = null;
let pressed = false;
let pressAt = 0;
let pressX = 0;
let pressY = 0;
let lastMoveAt = 0;
let lastWalkAt = 0;
let lastHostH = HOST_H;
let lastReactionAt = 0;
let followAgain = false;
let touchHooked = 0;
let touchMiss = "";
let touchLogged = false;
let batteryCache = null;
let batteryAt = 0;
let hapticGen = null;
let hapticMiss = false;

function logOnce(key, msg) {
    if (logged[key]) return;
    logged[key] = true;
    log("[" + NAME + "] " + msg);
}
function boolPref(key) {
    const v = pref(key);
    if ((key === "lowPowerColor" || key === "expandBurst" || key === "touchReaction" || key === "smooth") && (v === undefined || v === null)) return true;
    return v === true || v === 1 || v === "1";
}
function numPref(key, fallback) {
    const v = Number(pref(key));
    return Number.isFinite(v) ? v : fallback;
}
function strPref(key, fallback) {
    const v = pref(key);
    return v === undefined || v === null || v === "" ? fallback : String(v);
}
function panicOn() { return boolPref("panic"); }
function userOn() { return boolPref("enabled") && !panicOn() && switchOn; }
function live() {
    // التفعيل يكفي بعد الحقن. الانتظار السابق كان يخلي enabled=1 بلا حلقة ظاهرة.
    return userOn();
}
function lowPower() {
    try { return !!cls("NSProcessInfo").processInfo().isLowPowerModeEnabled(); }
    catch (e) { logOnce("power", String(e)); return false; }
}
function listOf(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
        const n = Number(value.count());
        const out = [];
        for (let i = 0; i < n && i < 512; i++) out.push(value.objectAtIndex_(i));
        return out;
    } catch (e) { return []; }
}
function className(obj) {
    try { return String(obj.class()); } catch (e) {}
    try { return String(obj.className()); } catch (e) {}
    return "";
}
function dumpHierarchy() {
    if (!boolPref("diag") || logged.hierarchy) return;
    logged.hierarchy = true;
    const names = [];
    function walk(view, depth) {
        if (!view || depth > 4 || names.length >= 80) return;
        const name = className(view);
        if (name && names.indexOf(name) === -1) names.push(name);
        const kids = listOf((function () { try { return view.subviews(); } catch (e) { return []; } })());
        for (let i = 0; i < kids.length; i++) walk(kids[i], depth + 1);
    }
    let wins = [];
    try { wins = views("UIWindow") || []; } catch (e) { log("[" + NAME + "] تشخيص النوافذ " + String(e)); }
    for (let i = 0; i < wins.length; i++) walk(wins[i], 0);
    log("[" + NAME + "] تشخيص الأصناف=" + names.join(","));
}
function holdBattery() {
    if (batteryHeld) return;
    try {
        const dev = cls("UIDevice").currentDevice();
        try { batteryWasOn = !!dev.isBatteryMonitoringEnabled(); } catch (e) { batteryWasOn = null; }
        dev.setBatteryMonitoringEnabled_(true);
        batteryHeld = true;
    } catch (e) { logOnce("battery", String(e)); }
}
function releaseBattery() {
    if (!batteryHeld) return;
    try {
        if (batteryWasOn === false) cls("UIDevice").currentDevice().setBatteryMonitoringEnabled_(false);
    } catch (e) {}
    batteryHeld = false;
    batteryWasOn = null;
}
function readCharging() {
    holdBattery();
    try {
        const state = Number(cls("UIDevice").currentDevice().batteryState());
        return state === 2 || state === 3;
    } catch (e) { return false; }
}
function readLevel() {
    holdBattery();
    try {
        const level = Number(cls("UIDevice").currentDevice().batteryLevel());
        return level < 0 ? 0 : Math.min(1, level);
    } catch (e) { return 0; }
}
function batteryNow() {
    // النبضة الواحدة كانت تقرأ البطارية أربع مرات. الحين قراءة واحدة، والباقي من الذاكرة القريبة.
    const now = Date.now();
    if (batteryCache && now - batteryAt < 900) return batteryCache;
    const level = readLevel();
    const charge = readCharging();
    batteryCache = { level: level, charging: charge };
    batteryAt = now;
    return batteryCache;
}
function charging() { return batteryNow().charging; }
function batteryLevel() { return batteryNow().level; }
function probeMedia() {
    try {
        const media = cls("SBMediaController");
        if (!media) {
            logOnce("media-missing", "ما لقيت SBMediaController");
            return null;
        }
        const inst = media.sharedInstance();
        let plays = "غير معروف";
        try {
            plays = inst.call("respondsToSelector:", "isPlaying") ? "نعم" : "لا";
        } catch (e) { plays = "غير معروف"; }
        logOnce("media-probe", "SBMediaController sharedInstance=نعم isPlaying=" + plays);
        return plays === "لا" ? null : inst;
    } catch (e) {
        logOnce("media", String(e));
        return null;
    }
}
function musicOn() {
    const inst = probeMedia();
    if (!inst) return false;
    try { return !!inst.isPlaying(); } catch (e) { logOnce("media-play", String(e)); return false; }
}
function screen() {
    return { w: Number(device.width) || 390, h: Number(device.height) || 844 };
}
function screenScale() {
    const s = Number(device.scale);
    if (s >= 2 && s <= 4) return s;
    try {
        const n = Number(cls("UIScreen").mainScreen().scale());
        if (n >= 2 && n <= 4) return n;
    } catch (e) {}
    return 3;
}
function fallbackRect() {
    const s = screen();
    if (s.w === 420 && s.h === 912) return [147.33, 20, 125.33, 36.67];
    if (s.w >= 428) return [(s.w - 126) / 2, 11, 126, 37];
    if (s.h >= 812) return [(s.w - 126) / 2, 11, 126, 37];
    return [(s.w - 126) / 2, 8, 126, 32];
}
function usableIsland(frame) {
    if (!frame || frame.length < 4) return false;
    const s = screen();
    const w = Number(frame[2]);
    const h = Number(frame[3]);
    const y = Number(frame[1]);
    const x = Number(frame[0]);
    if (!(w >= 24 && w <= s.w - 8 && h >= 20 && h <= 280 && y >= -4 && y < 140)) return false;
    const mid = x + w / 2;
    return Math.abs(mid - s.w / 2) < s.w * 0.42;
}
function viewHidden(view) {
    try { return !!view.isHidden(); } catch (e) { return false; }
}
function considerCapsule(view, name, best) {
    if (!view || viewHidden(view)) return best;
    try {
        const f = hostView ? rectInHost(view) : view.frame();
        if (!usableIsland(f)) return best;
        const area = Number(f[2]) * Number(f[3]);
        const gain = name === "_SBGainMapView" || name.indexOf("GainMap") !== -1;
        const bestGain = best && (best.name === "_SBGainMapView" || String(best.name).indexOf("GainMap") !== -1);
        if (bestGain && !gain) return best;
        if (!best || (gain && !bestGain) || area > best.area) return { view: view, name: name, area: area, frame: f };
    } catch (e) {}
    return best;
}
function walkAperture(view, depth, best) {
    if (!view || depth > 6) return best;
    const name = className(view);
    best = considerCapsule(view, name, best);
    let kids = [];
    try { kids = listOf(view.subviews()); } catch (e) { kids = []; }
    for (let i = 0; i < kids.length; i++) best = walkAperture(kids[i], depth + 1, best);
    return best;
}
function findIslandView() {
    // الفيديو: الحاوية بقيت على الحبة الصغيرة والشكل الأسود كبر. نأخذ أكبر كبسولة ظاهرة.
    let best = null;
    let wins = [];
    try { wins = views("SBSystemApertureWindow") || []; } catch (e) { logOnce("aperture-win", String(e)); }
    for (let i = 0; i < wins.length; i++) best = walkAperture(wins[i], 0, best);
    const names = ["_SBGainMapView", "_SBSystemApertureMagiciansCurtainView", "SBSystemApertureContainerView"];
    for (let n = 0; n < names.length; n++) {
        let list = [];
        try { list = views(names[n]) || []; } catch (e) { logOnce("island-" + names[n], String(e)); }
        for (let i = 0; i < list.length; i++) best = considerCapsule(list[i], names[n], best);
    }
    if (best) {
        islandFrom = best.name || "كبسولة";
        logOnce("island-found", "لقيت الجزيرة من " + islandFrom);
        return best.view;
    }
    return null;
}
function logApertureChange() {
    let wins = [];
    try { wins = views("SBSystemApertureWindow") || []; } catch (e) { return; }
    const parts = [];
    function walk(view, depth) {
        if (!view || depth > 5 || parts.length >= 12) return;
        try {
            const f = view.frame();
            if (f && f[2] >= 20 && f[3] >= 16 && f[1] < 180) {
                parts.push(className(view) + "=" + JSON.stringify(f));
            }
        } catch (e) {}
        let kids = [];
        try { kids = listOf(view.subviews()); } catch (e) { kids = []; }
        for (let i = 0; i < kids.length; i++) walk(kids[i], depth + 1);
    }
    for (let i = 0; i < wins.length; i++) walk(wins[i], 0);
    if (parts.length) log("[" + NAME + "] جزيرة تغيرت " + parts.join(" | "));
}
function rectInHost(view) {
    const bounds = view.bounds ? view.bounds() : [0, 0, view.frame()[2], view.frame()[3]];
    if (hostView) {
        try {
            const converted = view.call("convertRect:toView:", bounds, hostView);
            if (converted && converted.length >= 4 && converted[2] > 1 && converted[3] > 1) return converted;
        } catch (e) { logOnce("convert", "convertRect " + String(e)); }
    }
    return view.frame();
}
function islandRect() {
    lastWalkAt = Date.now();
    islandView = findIslandView();
    if (islandView) return rectInHost(islandView);
    islandFrom = "مقاس الشاشة";
    logOnce("island-fallback", "ما لقيت عرض الجزيرة، استخدمت مقاس الشاشة");
    return fallbackRect();
}
function islandRawKey() {
    // قراءة واحدة لإطار العرض المتابع. تكفي عشان نعرف تغير شي قبل المشي على شجرة النافذة.
    if (!islandView) return "";
    try {
        return islandView.frame().map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
    } catch (e) { return ""; }
}
function islandRectNow() {
    // المشي الكامل على نافذة الجزيرة غالي، والخطاف ينضرب مع كل إطار في التوسيع.
    // نقرأ العرض المتابع أول، ونمشي على الشجرة كل 400ms أو إذا القراءة طلعت غير صالحة.
    const raw = islandRawKey();
    if (islandView && raw && Date.now() - lastWalkAt < 400) {
        try {
            const f = rectInHost(islandView);
            if (usableIsland(f)) return f;
        } catch (e) {}
    }
    return islandRect();
}
function strokeWidth() {
    return Math.max(1.5, Math.min(14, numPref("thickness", 2.5)));
}
function glowPower() {
    return Math.max(0, Math.min(100, numPref("glowPower", 70))) / 100;
}
function ringPathRect(island, thick) {
    // الخط يتمركز على المسار. نصف السماكة للخارج يخلي الحافة الداخلية على حد الجزيرة، والسماكة تكبر برا.
    const out = thick / 2;
    let x = island[0] - out;
    let y = island[1] - out;
    let right = island[0] + island[2] + out;
    let bottom = island[1] + island[3] + out;
    if (x < 0.5) x = 0.5;
    if (y < 0.5) y = 0.5;
    if (right > screen().w - 0.5) right = screen().w - 0.5;
    if (bottom > hostH - 0.5) bottom = hostH - 0.5;
    return [x, y, Math.max(2, right - x), Math.max(2, bottom - y)];
}
function neededHost(island, thick) {
    const bottom = island[1] + island[3] + thick + 16;
    return Math.max(HOST_H, Math.min(HOST_MAX, Math.ceil(bottom)));
}
function rgba(r, g, b, a) {
    return cls("UIColor").colorWithRed_green_blue_alpha_(r, g, b, a);
}
function clearColor() { return cls("UIColor").clearColor(); }
function palette(name) {
    if (name === "ذهبي") {
        return {
            stops: [rgba(1, 0.96, 0.78, 1), rgba(1, 0.78, 0.28, 1), rgba(0.92, 0.52, 0.12, 1), rgba(1, 0.9, 0.55, 1), rgba(1, 0.96, 0.78, 1)],
            glow: rgba(1, 0.74, 0.22, 1),
            core: rgba(1, 0.86, 0.42, 1),
            highlight: rgba(1, 0.98, 0.92, 0.72)
        };
    }
    if (name === "أخضر") {
        return {
            stops: [rgba(0.72, 1, 0.78, 1), rgba(0.22, 0.86, 0.42, 1), rgba(0.08, 0.62, 0.32, 1), rgba(0.45, 0.95, 0.58, 1), rgba(0.72, 1, 0.78, 1)],
            glow: rgba(0.2, 0.9, 0.45, 1),
            core: rgba(0.28, 0.88, 0.46, 1),
            highlight: rgba(0.9, 1, 0.92, 0.7)
        };
    }
    if (name === "قوس") {
        return {
            stops: [rgba(0.45, 0.82, 1, 1), rgba(0.62, 0.48, 1, 1), rgba(1, 0.42, 0.72, 1), rgba(1, 0.78, 0.32, 1), rgba(0.35, 0.95, 0.72, 1), rgba(0.45, 0.82, 1, 1)],
            glow: rgba(0.55, 0.7, 1, 1),
            core: rgba(0.7, 0.82, 1, 1),
            highlight: rgba(1, 1, 1, 0.7)
        };
    }
    if (name === "محيط") {
        return {
            stops: [rgba(0.55, 0.86, 1, 1), rgba(0.12, 0.48, 0.92, 1), rgba(0.05, 0.28, 0.62, 1), rgba(0.22, 0.7, 0.95, 1), rgba(0.55, 0.86, 1, 1)],
            glow: rgba(0.15, 0.55, 0.95, 1), core: rgba(0.35, 0.72, 1, 1), highlight: rgba(0.9, 0.97, 1, 0.75)
        };
    }
    if (name === "غروب") {
        return {
            stops: [rgba(1, 0.78, 0.42, 1), rgba(1, 0.42, 0.28, 1), rgba(0.72, 0.18, 0.42, 1), rgba(1, 0.55, 0.32, 1), rgba(1, 0.78, 0.42, 1)],
            glow: rgba(1, 0.4, 0.28, 1), core: rgba(1, 0.55, 0.32, 1), highlight: rgba(1, 0.92, 0.8, 0.72)
        };
    }
    if (name === "نيون") {
        return {
            stops: [rgba(0.4, 1, 0.85, 1), rgba(0.2, 0.95, 1, 1), rgba(0.85, 0.25, 1, 1), rgba(1, 0.3, 0.7, 1), rgba(0.4, 1, 0.85, 1)],
            glow: rgba(0.3, 0.95, 1, 1), core: rgba(0.55, 1, 0.9, 1), highlight: rgba(1, 1, 1, 0.78)
        };
    }
    if (name === "نعناع") {
        return {
            stops: [rgba(0.78, 1, 0.9, 1), rgba(0.28, 0.86, 0.7, 1), rgba(0.1, 0.62, 0.55, 1), rgba(0.45, 0.95, 0.78, 1), rgba(0.78, 1, 0.9, 1)],
            glow: rgba(0.25, 0.9, 0.72, 1), core: rgba(0.45, 0.95, 0.78, 1), highlight: rgba(0.92, 1, 0.96, 0.72)
        };
    }
    if (name === "جليد") {
        return {
            stops: [rgba(0.92, 0.98, 1, 1), rgba(0.62, 0.84, 1, 1), rgba(0.4, 0.62, 0.95, 1), rgba(0.78, 0.92, 1, 1), rgba(0.92, 0.98, 1, 1)],
            glow: rgba(0.55, 0.8, 1, 1), core: rgba(0.75, 0.9, 1, 1), highlight: rgba(1, 1, 1, 0.8)
        };
    }
    if (name === "حمم") {
        return {
            stops: [rgba(1, 0.72, 0.28, 1), rgba(0.95, 0.28, 0.08, 1), rgba(0.55, 0.05, 0.05, 1), rgba(1, 0.45, 0.12, 1), rgba(1, 0.72, 0.28, 1)],
            glow: rgba(1, 0.32, 0.08, 1), core: rgba(1, 0.48, 0.16, 1), highlight: rgba(1, 0.9, 0.7, 0.7)
        };
    }
    if (name === "بنفسجي") {
        return {
            stops: [rgba(0.82, 0.7, 1, 1), rgba(0.48, 0.28, 0.92, 1), rgba(0.28, 0.12, 0.62, 1), rgba(0.62, 0.4, 1, 1), rgba(0.82, 0.7, 1, 1)],
            glow: rgba(0.5, 0.3, 0.95, 1), core: rgba(0.68, 0.48, 1, 1), highlight: rgba(0.95, 0.9, 1, 0.72)
        };
    }
    if (name === "وردي") {
        return {
            stops: [rgba(1, 0.82, 0.88, 1), rgba(0.95, 0.42, 0.62, 1), rgba(0.72, 0.18, 0.42, 1), rgba(1, 0.58, 0.72, 1), rgba(1, 0.82, 0.88, 1)],
            glow: rgba(0.95, 0.4, 0.6, 1), core: rgba(1, 0.55, 0.7, 1), highlight: rgba(1, 0.94, 0.96, 0.72)
        };
    }
    if (name === "شفق") {
        return {
            stops: [rgba(0.35, 1, 0.72, 1), rgba(0.2, 0.7, 1, 1), rgba(0.55, 0.35, 1, 1), rgba(0.95, 0.4, 0.75, 1), rgba(0.35, 1, 0.72, 1)],
            glow: rgba(0.35, 0.85, 0.9, 1), core: rgba(0.55, 0.9, 0.85, 1), highlight: rgba(1, 1, 1, 0.72)
        };
    }
    if (name === "نحاسي") {
        return {
            stops: [rgba(0.95, 0.72, 0.48, 1), rgba(0.72, 0.38, 0.22, 1), rgba(0.42, 0.2, 0.14, 1), rgba(0.86, 0.52, 0.32, 1), rgba(0.95, 0.72, 0.48, 1)],
            glow: rgba(0.8, 0.42, 0.22, 1), core: rgba(0.9, 0.58, 0.36, 1), highlight: rgba(1, 0.92, 0.82, 0.7)
        };
    }
    if (name === "فيروزي") {
        return {
            stops: [rgba(0.72, 1, 0.98, 1), rgba(0.2, 0.88, 0.86, 1), rgba(0.05, 0.55, 0.6, 1), rgba(0.45, 0.95, 0.92, 1), rgba(0.72, 1, 0.98, 1)],
            glow: rgba(0.15, 0.85, 0.85, 1), core: rgba(0.4, 0.95, 0.92, 1), highlight: rgba(0.9, 1, 1, 0.75)
        };
    }
    if (name === "أرجواني") {
        return {
            stops: [rgba(0.95, 0.8, 1, 1), rgba(0.7, 0.35, 0.95, 1), rgba(0.42, 0.12, 0.7, 1), rgba(0.85, 0.55, 1, 1), rgba(0.95, 0.8, 1, 1)],
            glow: rgba(0.75, 0.35, 1, 1), core: rgba(0.85, 0.55, 1, 1), highlight: rgba(1, 0.95, 1, 0.72)
        };
    }
    if (name === "ليموني") {
        return {
            stops: [rgba(0.92, 1, 0.6, 1), rgba(0.6, 0.92, 0.18, 1), rgba(0.34, 0.62, 0.05, 1), rgba(0.8, 1, 0.35, 1), rgba(0.92, 1, 0.6, 1)],
            glow: rgba(0.65, 0.95, 0.15, 1), core: rgba(0.8, 1, 0.4, 1), highlight: rgba(0.98, 1, 0.85, 0.7)
        };
    }
    if (name === "توتي") {
        return {
            stops: [rgba(1, 0.62, 0.8, 1), rgba(0.88, 0.18, 0.5, 1), rgba(0.55, 0.05, 0.3, 1), rgba(1, 0.4, 0.66, 1), rgba(1, 0.62, 0.8, 1)],
            glow: rgba(0.95, 0.25, 0.55, 1), core: rgba(1, 0.45, 0.7, 1), highlight: rgba(1, 0.9, 0.95, 0.72)
        };
    }
    if (name === "فضي") {
        return {
            stops: [rgba(0.98, 0.99, 1, 1), rgba(0.74, 0.78, 0.84, 1), rgba(0.52, 0.57, 0.64, 1), rgba(0.88, 0.91, 0.95, 1), rgba(0.98, 0.99, 1, 1)],
            glow: rgba(0.8, 0.85, 0.92, 1), core: rgba(0.9, 0.93, 0.97, 1), highlight: rgba(1, 1, 1, 0.8)
        };
    }
    if (name === "زيتوني") {
        return {
            stops: [rgba(0.86, 0.92, 0.62, 1), rgba(0.55, 0.66, 0.26, 1), rgba(0.3, 0.38, 0.12, 1), rgba(0.72, 0.82, 0.4, 1), rgba(0.86, 0.92, 0.62, 1)],
            glow: rgba(0.55, 0.68, 0.25, 1), core: rgba(0.75, 0.86, 0.45, 1), highlight: rgba(0.95, 1, 0.85, 0.7)
        };
    }
    if (name === "كوبالت") {
        return {
            stops: [rgba(0.5, 0.72, 1, 1), rgba(0.16, 0.36, 0.95, 1), rgba(0.05, 0.16, 0.6, 1), rgba(0.32, 0.56, 1, 1), rgba(0.5, 0.72, 1, 1)],
            glow: rgba(0.2, 0.42, 1, 1), core: rgba(0.4, 0.62, 1, 1), highlight: rgba(0.9, 0.95, 1, 0.75)
        };
    }
    if (name === "مرجاني") {
        return {
            stops: [rgba(1, 0.82, 0.74, 1), rgba(1, 0.5, 0.4, 1), rgba(0.78, 0.24, 0.2, 1), rgba(1, 0.66, 0.52, 1), rgba(1, 0.82, 0.74, 1)],
            glow: rgba(1, 0.45, 0.35, 1), core: rgba(1, 0.6, 0.48, 1), highlight: rgba(1, 0.95, 0.9, 0.72)
        };
    }
    if (name === "طيف") {
        return {
            stops: [rgba(1, 0.32, 0.36, 1), rgba(1, 0.78, 0.25, 1), rgba(0.4, 0.95, 0.45, 1), rgba(0.3, 0.75, 1, 1), rgba(0.62, 0.42, 1, 1), rgba(1, 0.45, 0.85, 1)],
            glow: rgba(0.6, 0.6, 1, 1), core: rgba(0.9, 0.85, 1, 1), highlight: rgba(1, 1, 1, 0.75)
        };
    }
    if (name === "مكالمة") {
        return {
            stops: [rgba(0.45, 0.95, 0.55, 1), rgba(0.12, 0.72, 0.38, 1), rgba(0.05, 0.45, 0.28, 1), rgba(0.3, 0.88, 0.5, 1), rgba(0.45, 0.95, 0.55, 1)],
            glow: rgba(0.15, 0.8, 0.4, 1), core: rgba(0.3, 0.9, 0.5, 1), highlight: rgba(0.9, 1, 0.92, 0.72)
        };
    }
    if (name === "موسيقى") {
        return {
            stops: [rgba(1, 0.45, 0.7, 1), rgba(0.55, 0.35, 1, 1), rgba(0.25, 0.55, 1, 1), rgba(0.95, 0.4, 0.85, 1), rgba(1, 0.45, 0.7, 1)],
            glow: rgba(0.7, 0.35, 1, 1), core: rgba(0.85, 0.5, 1, 1), highlight: rgba(1, 0.95, 1, 0.72)
        };
    }
    if (name === "توفير") {
        return {
            stops: [rgba(1, 0.86, 0.35, 1), rgba(0.95, 0.62, 0.12, 1), rgba(0.7, 0.4, 0.05, 1), rgba(1, 0.75, 0.25, 1), rgba(1, 0.86, 0.35, 1)],
            glow: rgba(0.95, 0.65, 0.15, 1), core: rgba(1, 0.78, 0.3, 1), highlight: rgba(1, 0.96, 0.85, 0.7)
        };
    }
    return {
        stops: [rgba(1, 1, 1, 1), rgba(0.72, 0.9, 1, 1), rgba(0.55, 0.78, 1, 1), rgba(0.92, 0.96, 1, 1), rgba(1, 1, 1, 1)],
        glow: rgba(0.7, 0.88, 1, 1),
        core: rgba(0.95, 0.98, 1, 1),
        highlight: rgba(1, 1, 1, 0.78)
    };
}
function chargePalette() {
    return {
        stops: [rgba(0.55, 0.98, 0.62, 1), rgba(0.2, 0.84, 0.4, 1), rgba(0.12, 0.7, 0.34, 1), rgba(0.48, 0.95, 0.58, 1), rgba(0.55, 0.98, 0.62, 1)],
        glow: rgba(0.22, 0.9, 0.42, 1),
        core: rgba(0.28, 0.86, 0.44, 1),
        highlight: rgba(0.88, 1, 0.9, 0.7)
    };
}
function inCall() {
    try {
        const tel = cls("SBTelephonyManager");
        if (tel) return !!tel.sharedTelephonyManager().inCall();
    } catch (e) { logOnce("call", "SBTelephonyManager " + String(e)); }
    try {
        const center = cls("TUCallCenter");
        if (center) return !!center.sharedInstance().inCall();
    } catch (e) { logOnce("call-center", "TUCallCenter " + String(e)); }
    return false;
}
function stateKey() {
    if (!boolPref("stateColors")) return "لون";
    if (inCall()) return "مكالمة";
    if (charging()) return "شحن";
    if (musicOn()) return "موسيقى";
    return "لون";
}
function colorSource() {
    if (!boolPref("stateColors")) return "مختار";
    if (inCall() || charging() || musicOn()) return "حالة";
    return "مختار";
}
function activePalette() {
    // اللون المختار يفوز من البداية. لون الحالة، إذا انشغل، يتبع المكالمة والشحن والموسيقى فقط.
    // توفير الطاقة والبطارية المنخفضة ما يستبدلون اللون.
    if (boolPref("stateColors")) {
        if (inCall()) return palette("مكالمة");
        if (charging()) return chargePalette();
        if (musicOn()) return palette("موسيقى");
    }
    return palette(strPref("color", "أبيض"));
}
function markKind() {
    if (lowPower() && boolPref("lowPowerColor")) return "توفير";
    const level = batteryLevel();
    if (!charging() && level > 0 && level < 0.2) return "منخفض";
    return "";
}
function hideReason() {
    if (!userOn()) return "التفعيل مطفي";
    const when = strPref("when", "دائماً");
    if (when === "شحن" && !charging()) return "مو على الشاحن";
    if (when === "موسيقى" && !musicOn()) return "ما فيه موسيقى";
    return "";
}
function shouldShow() { return hideReason() === ""; }
function overlayLost(win) {
    // NetHUD: بعد القفل النافذة تقدر تبقى ظاهرة للكود ومشهدها راح. الفحص السابق كان يشوف isHidden فقط.
    if (!win) return true;
    try { if (win.isHidden()) return true; } catch (e) { return true; }
    try {
        const scene = win.windowScene();
        if (!scene) return true;
        if (Number(scene.activationState()) === -1) return true;
    } catch (e) {}
    return false;
}
function stopWatch() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
}
function stopPrefsWatch() {
    if (stopPrefs) { try { stopPrefs(); } catch (e) {} stopPrefs = null; }
}
function armPrefsWatch() {
    if (stopPrefs) return;
    // jinsb يستدعي onPrefs فور التغيير. الفحص الخفيف احتياط إذا النداء ما وصل.
    stopPrefs = every(0.5, function () {
        if (!live() || !shape) return;
        if (prefsSnapshot() !== lastPrefs) schedulePrefs();
    });
}
function schedulePrefs() {
    // سحبة الشريط تكتب الإعداد مرات كثيرة. ننتظر 50ms بعد آخر كتابة، ثم نطبّق مرة واحدة.
    const gen = ++prefGen;
    after(0.05, function () {
        if (gen !== prefGen) return;
        if (!live()) { stopWatch(); stopPrefsWatch(); removeRing(); reportVisible("التفعيل مطفي"); return; }
        armPoll();
        armPrefsWatch();
        if (shape && passWindow && !overlayLost(passWindow) && shouldShow()) applyLivePrefs();
        else sync();
    });
}
function dropLayer(layer) {
    if (!layer) return;
    try { layer.removeAllAnimations(); } catch (e) {}
    try { layer.removeFromSuperlayer(); } catch (e) {}
}
function fadeHost(to) {
    if (!hostView) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("opacity");
        anim.setFromValue_(to > 0.5 ? 0 : 1);
        anim.setToValue_(to);
        anim.setDuration_(0.28);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(false);
        hostView.layer().addAnimation_forKey_(anim, "fade");
    } catch (e) {}
    try { hostView.setAlpha_(to); } catch (e) {}
}
function removeRing() {
    dropLayer(shape);
    dropLayer(glow);
    dropLayer(glowLayer);
    dropLayer(emitter);
    dropLayer(mark);
    dropLayer(gradient);
    dropLayer(holder);
    dropLayer(highlight);
    dropLayer(track);
    dropLayer(rippleA);
    dropLayer(rippleB);
    dropLayer(streak);
    rippleA = null;
    rippleB = null;
    streak = null;
    pressed = false;
    for (let i = 0; i < fadeLayers.length; i++) dropLayer(fadeLayers[i]);
    fadeLayers = [];
    shape = null;
    glow = null;
    glowLayer = null;
    emitter = null;
    emitterCell = null;
    mark = null;
    lastMark = "";
    gradient = null;
    holder = null;
    highlight = null;
    track = null;
    if (percentLabel) {
        try { percentLabel.removeFromSuperview(); } catch (e) {}
        percentLabel = null;
    }
    if (hostView) {
        try { hostView.setHidden_(true); hostView.removeFromSuperview(); } catch (e) {}
        hostView = null;
    }
    if (passWindow) {
        try { passWindow.setHidden_(true); } catch (e) {}
        passWindow = null;
    }
    lastLevel = -1;
    lowPulseOn = false;
    lastIslandKey = "";
    lastRawFrame = "";
    lastIslandRect = null;
    lastPathRect = null;
    lastState = "";
    lastArea = 0;
    wasCharging = false;
    hostH = HOST_H;
    lastHostH = HOST_H;
    batteryCache = null;
    releaseBattery();
}
function sceneList() {
    try {
        const scenes = cls("UIApplication").sharedApplication().connectedScenes();
        if (!scenes) return [];
        if (typeof scenes.allObjects === "function") return scenes.allObjects() || [];
        if (scenes.length) return scenes;
    } catch (e) { logOnce("scenes", String(e)); }
    return [];
}
function foregroundScene() {
    const list = sceneList();
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < list.length; i++) {
        const scene = list[i];
        let score = 0;
        try { if (Number(scene.activationState()) === 0) score += 1; } catch (e) {}
        try {
            const role = String(scene.session().role() || "");
            if (role.indexOf("Application") !== -1) score += 2;
        } catch (e) {}
        try {
            if (!scene.call("isKindOfClass:", cls("UIWindowScene"))) continue;
        } catch (e) {}
        if (score > bestScore) { bestScore = score; best = scene; }
    }
    return best;
}
function attachHost() {
    const s = screen();
    hostView = cls("UIView").alloc().initWithFrame_([0, 0, s.w, hostH]);
    hostView.setUserInteractionEnabled_(false);
    hostView.setBackgroundColor_(clearColor());
    try { hostView.layer().setContentsScale_(screenScale()); } catch (e) {}
    // نافذة الجزيرة SBSystemApertureWindow ترسم فوق نافذة الشاشة الرئيسية.
    // NetHUD يثبت نافذة على مشهد الواجهة بمستوى عال واللمس مطفي.
    const scene = foregroundScene();
    const Window = cls("UIWindow");
    passWindow = scene ? Window.alloc().initWithWindowScene_(scene) : Window.alloc().initWithFrame_([0, 0, s.w, hostH]);
    // نافذة بعرض الشاشة وارتفاع الشريط فقط. النافذة الكاملة بمستوى عال كانت خطر حادثة الدلة.
    passWindow.setFrame_([0, 0, s.w, hostH]);
    passWindow.call("setWindowLevel:", 100000000);
    passWindow.setUserInteractionEnabled_(false);
    passWindow.setBackgroundColor_(clearColor());
    try {
        const controller = cls("UIViewController").alloc().init();
        controller.view().setBackgroundColor_(clearColor());
        controller.view().setUserInteractionEnabled_(false);
        passWindow.setRootViewController_(controller);
        controller.view().addSubview_(hostView);
    } catch (e) {
        logOnce("root", String(e));
        passWindow.addSubview_(hostView);
    }
    passWindow.setHidden_(false);
    whenGone(passWindow, "setHidden:", 1);
    whenGone(hostView, "setHidden:", 1);
}
function reportVisible(reason) {
    let win = "لا";
    let level = "";
    let frame = "";
    let layers = 0;
    let hidden = true;
    try { if (passWindow) { win = "UIWindow"; level = String(passWindow.windowLevel()); hidden = !!passWindow.isHidden(); } } catch (e) {}
    try { if (hostView) frame = JSON.stringify(hostView.frame()); } catch (e) {}
    try { if (hostView) layers = (hostView.layer().sublayers() || []).length; } catch (e) { layers = shape ? 1 : 0; }
    const visible = !!(shape && passWindow && !hidden && !reason);
    const islandText = lastIslandRect ? JSON.stringify(lastIslandRect) : "لا";
    const pathText = lastPathRect ? JSON.stringify(lastPathRect) : "لا";
    const line = "تفعيل=" + (userOn() ? "نعم" : "لا") + " جزيرة=" + (islandFrom || "ما انبحث") + " جزيرةإطار=" + islandText + " مسار=" + pathText + " نافذة=" + win + " مستوى=" + level + " إطار=" + frame + " طبقات=" + layers + " ظاهرة=" + (visible ? "نعم" : "لا") + (reason ? " سبب=" + reason : " سبب=ظاهرة");
    if (line === lastReport) return;
    lastReport = line;
    log("[" + NAME + "] " + line);
}
function paintLayer(layer) {
    try { layer.setContentsScale_(screenScale()); } catch (e) {}
    try { layer.setRasterizationScale_(screenScale()); } catch (e) {}
    try { layer.setShouldRasterize_(false); } catch (e) {}
    try { layer.setAllowsEdgeAntialiasing_(true); } catch (e) {}
}
function stadiumLength(frame) {
    const w = frame[2];
    const h = frame[3];
    return 2 * Math.max(0, w - h) + Math.PI * h;
}
function makeStroke(path, width, color) {
    const layer = cls("CAShapeLayer").alloc().init();
    paintLayer(layer);
    try { layer.setFrame_([0, 0, screen().w, hostH]); } catch (e) {}
    layer.setPath_(path.CGPath());
    layer.setFillColor_(clearColor().CGColor());
    layer.setStrokeColor_(color.CGColor());
    layer.setLineWidth_(width);
    layer.setLineCap_("round");
    try { layer.setLineJoin_("round"); } catch (e) {}
    return layer;
}
function colorStops(pal) {
    const out = [];
    for (let i = 0; i < pal.stops.length; i++) out.push(pal.stops[i].CGColor());
    return out;
}
function makeGradient(frame, pal, island) {
    const layer = cls("CAGradientLayer").alloc().init();
    paintLayer(layer);
    layer.setFrame_(frame);
    const cx = (island[0] + island[2] / 2) / frame[2];
    const cy = (island[1] + island[3] / 2) / frame[3];
    let conic = false;
    try {
        layer.setType_("conic");
        conic = true;
    } catch (e) { logOnce("conic", String(e)); }
    layer.setColors_(colorStops(pal));
    if (pal.stops.length === 5) layer.setLocations_([0, 0.18, 0.46, 0.74, 1]);
    else layer.setLocations_([0, 0.16, 0.34, 0.52, 0.76, 1]);
    if (conic) {
        layer.setStartPoint_([cx, cy]);
        layer.setEndPoint_([Math.min(0.98, cx + 0.28), cy]);
    } else {
        layer.setStartPoint_([0, 0.5]);
        layer.setEndPoint_([1, 0.5]);
    }
    return layer;
}
function addAnim(layer, keyPath, from, to, duration, key, reverse) {
    const anim = cls("CABasicAnimation").animationWithKeyPath_(keyPath);
    anim.setFromValue_(from);
    anim.setToValue_(to);
    anim.setDuration_(duration);
    try { anim.setRepeatCount_(1e20); } catch (e) { anim.setRepeatCount_(999999); }
    anim.setRemovedOnCompletion_(false);
    if (reverse) {
        try { anim.setAutoreverses_(true); } catch (e) {}
    }
    try {
        const name = reverse ? "easeInEaseOut" : "linear";
        anim.setTimingFunction_(cls("CAMediaTimingFunction").functionWithName_(name));
    } catch (e) {}
    layer.addAnimation_forKey_(anim, key);
}
function orbitDuration() {
    return Math.max(0.8, 3.6 / Math.max(0.4, numPref("speed", 1)));
}
function applyGlow(layer, pal, path, strong) {
    const power = glowPower();
    const thick = strokeWidth();
    try { layer.setShadowColor_(pal.glow.CGColor()); } catch (e) {}
    if (path) {
        try { layer.setShadowPath_(path.CGPath()); } catch (e) {}
    }
    layer.setShadowOffset_([0, 0]);
    if (power <= 0 && !strong) {
        layer.setShadowOpacity_(0);
        layer.setShadowRadius_(0);
        return;
    }
    const boost = strong ? 0.15 : 0;
    layer.setShadowOpacity_(Math.min(1, 0.25 + power * 0.7 + boost));
    let radius = 3 + thick * 0.45 + power * 10 + (strong ? 3 : 0);
    const top = lastIslandRect ? Number(lastIslandRect[1]) : 20;
    const room = Math.max(2, top - 2);
    if (radius > room) radius = room;
    layer.setShadowRadius_(radius);
}
function setPercent(level) {
    if (!percentLabel) return;
    const pct = Math.round(level * 100);
    try { percentLabel.setText_(String(pct) + "%"); } catch (e) {}
}
function spinGradient(layer, island, duration) {
    // الدوران حول مركز الجزيرة، مو مركز الشريط. القناع ما يدور مع التدرج.
    const cx = island[0] + island[2] / 2;
    const cy = island[1] + island[3] / 2;
    try { layer.setAnchorPoint_([cx / screen().w, cy / hostH]); } catch (e) {}
    try { layer.setPosition_([cx, cy]); } catch (e) {}
    addAnim(layer, "transform.rotation.z", 0, Math.PI * 2, duration, "spin", false);
}
function fitHost(island, thick) {
    const next = neededHost(island, thick);
    if (next === hostH || !hostView || !passWindow) { hostH = next; return; }
    hostH = next;
    const s = screen();
    try { hostView.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
    try { passWindow.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
}
function buildRing() {
    const rect = islandRect();
    const thick = strokeWidth();
    fitHost(rect, thick);
    const frame = ringPathRect(rect, thick);
    const radius = Math.max(1, frame[3] / 2);
    const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, radius);
    const style = strPref("style", "ثعبان");
    lastStyle = style;
    lastThick = thick;
    lastPrefs = prefsSnapshot();
    const pal = activePalette();
    const peri = stadiumLength(frame);
    const snake = Math.max(12, Math.min(peri * 0.42, numPref("snake", 36)));
    const hostFrame = [0, 0, screen().w, hostH];
    const duration = orbitDuration();
    lastIslandKey = rect.map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
    lastIslandRect = rect;
    lastPathRect = frame;
    lastState = stateKey();
    try { if (islandView) lastRawFrame = islandView.frame().map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(","); } catch (e) { lastRawFrame = ""; }

    glow = makeStroke(path, thick, pal.glow);
    glow.setStrokeColor_(pal.glow.CGColor());
    try { glow.setOpacity_(0.55); } catch (e) {}
    applyGlow(glow, pal, path, false);
    hostView.layer().addSublayer_(glow);
    glowLayer = makeStroke(path, thick + 2 + glowPower() * 6, pal.glow);
    try { glowLayer.setOpacity_(0.18 + glowPower() * 0.28); } catch (e) {}
    hostView.layer().addSublayer_(glowLayer);

    if (style === "شحن" || style === "رادار") {
        track = makeStroke(path, thick, rgba(1, 1, 1, 0.16));
        hostView.layer().addSublayer_(track);
    }

    shape = makeStroke(path, thick, rgba(1, 1, 1, 1));
    if (style === "نقاط") shape.setLineDashPattern_([0.1, 9]);
    else if (style === "نبض" || style === "شحن") shape.setLineDashPattern_(null);
    else shape.setLineDashPattern_([snake, Math.max(24, peri - snake)]);
    if (style === "شحن") {
        lastLevel = batteryLevel();
        shape.setStrokeEnd_(lastLevel);
        shape.setLineDashPattern_(null);
    }

    try {
        // القناع على طبقة ثابتة. التدرج يدور داخلها، والمسار ما يدور معه.
        holder = cls("CALayer").alloc().init();
        paintLayer(holder);
        holder.setFrame_(hostFrame);
        gradient = makeGradient(hostFrame, pal, rect);
        holder.addSublayer_(gradient);
        holder.setMask_(shape);
        hostView.layer().addSublayer_(holder);
    } catch (e) {
        logOnce("gradient", String(e));
        shape.setStrokeColor_(pal.core.CGColor());
        hostView.layer().addSublayer_(shape);
        gradient = null;
        holder = null;
    }

    highlight = makeStroke(path, Math.max(0.8, thick * 0.38), pal.highlight);
    try { highlight.setOpacity_(0.7); } catch (e) {}
    if (style === "نقاط") highlight.setLineDashPattern_([0.1, 9]);
    else if (style === "نبض" || style === "شحن") highlight.setLineDashPattern_(null);
    else highlight.setLineDashPattern_([snake * 0.62, Math.max(24, peri - snake * 0.62)]);
    if (style === "شحن") highlight.setStrokeEnd_(lastLevel < 0 ? batteryLevel() : lastLevel);
    hostView.layer().addSublayer_(highlight);

    // طبقات الاستجابة. تنبني مرة واحدة وتجلس بشفافية صفر، فاللمس ما يخصص ولا يبني طبقة.
    rippleA = makeStroke(path, thick + 2, pal.glow);
    rippleB = makeStroke(path, thick + 4, pal.core);
    streak = makeStroke(path, Math.max(1, thick * 0.5), pal.highlight);
    try { rippleA.setOpacity_(0); } catch (e) {}
    try { rippleB.setOpacity_(0); } catch (e) {}
    try { streak.setOpacity_(0); } catch (e) {}
    try { rippleA.setLineDashPattern_(null); } catch (e) {}
    try { rippleB.setLineDashPattern_(null); } catch (e) {}
    try { streak.setLineDashPattern_([Math.max(10, peri * 0.12), Math.max(18, peri - Math.max(10, peri * 0.12))]); } catch (e) {}
    hostView.layer().addSublayer_(rippleA);
    hostView.layer().addSublayer_(rippleB);
    hostView.layer().addSublayer_(streak);

    if (style === "ثعبان") {
        const fades = [
            { len: snake * 0.7, opacity: 0.42, width: thick * 0.92 },
            { len: snake * 0.42, opacity: 0.22, width: thick * 0.78 },
            { len: snake * 0.22, opacity: 0.1, width: thick * 0.58 }
        ];
        for (let i = 0; i < fades.length; i++) {
            const fade = makeStroke(path, fades[i].width, pal.core);
            fade.setLineDashPattern_([fades[i].len, Math.max(24, peri - fades[i].len)]);
            try { fade.setOpacity_(fades[i].opacity); } catch (e) {}
            try { fade.setLineDashPhase_(snake - fades[i].len); } catch (e) {}
            hostView.layer().addSublayer_(fade);
            fadeLayers.push(fade);
            addAnim(fade, "lineDashPhase", snake - fades[i].len, snake - fades[i].len + peri, duration, "tail" + i, false);
        }
        addAnim(shape, "lineDashPhase", 0, peri, duration, "orbit", false);
        addAnim(highlight, "lineDashPhase", 0, peri, duration, "orbitHi", false);
        addAnim(glow, "lineDashPhase", 0, peri, duration, "orbitGlow", false);
        glow.setLineDashPattern_([snake, Math.max(24, peri - snake)]);
        if (gradient) spinGradient(gradient, rect, duration * 2.4);
    } else if (style === "نقاط") {
        glow.setLineDashPattern_([0.1, 9]);
        addAnim(shape, "lineDashPhase", 0, 18, duration, "orbit", false);
        addAnim(highlight, "lineDashPhase", 0, 18, duration, "orbitHi", false);
        addAnim(glow, "lineDashPhase", 0, 18, duration, "orbitGlow", false);
        if (gradient) spinGradient(gradient, rect, duration * 2.2);
    } else if (style === "نبض") {
        const pulse = Math.max(0.8, 2.1 / Math.max(0.4, numPref("speed", 1)));
        const cx = rect[0] + rect[2] / 2;
        const cy = rect[1] + rect[3] / 2;
        try { shape.setAnchorPoint_([cx / screen().w, cy / hostH]); shape.setPosition_([cx, cy]); } catch (e) {}
        try { highlight.setAnchorPoint_([cx / screen().w, cy / hostH]); highlight.setPosition_([cx, cy]); } catch (e) {}
        try { glow.setAnchorPoint_([cx / screen().w, cy / hostH]); glow.setPosition_([cx, cy]); } catch (e) {}
        addAnim(shape, "opacity", 0.42, 1, pulse, "pulse", true);
        addAnim(highlight, "opacity", 0.25, 0.85, pulse, "pulseHi", true);
        addAnim(glow, "opacity", 0.28, 0.7, pulse, "pulseGlow", true);
        // النبض يكبر حول مركز الجزيرة، وبحد لا يطلع الخط برا الحبة.
        addAnim(shape, "transform.scale", 0.985, 1, pulse, "pulseScale", true);
        if (gradient) spinGradient(gradient, rect, duration * 3);
    } else if (style === "تنفس") {
        const breath = Math.max(0.9, 2.4 / Math.max(0.4, numPref("speed", 1)));
        // التوهج يتحرك بالشفافية. تحريك نصف قطر الظل يعيد حساب الضبابية كل إطار.
        if (glowLayer) addAnim(glowLayer, "opacity", 0.1, 0.32 + glowPower() * 0.5, breath, "breath", true);
        addAnim(glow, "opacity", 0.35, 0.9, breath, "breathOp", true);
        if (gradient) spinGradient(gradient, rect, duration * 4);
    } else if (style === "مذنب مزدوج") {
        const half = Math.max(16, peri * 0.22);
        shape.setLineDashPattern_([half, Math.max(18, peri / 2 - half)]);
        glow.setLineDashPattern_([half, Math.max(18, peri / 2 - half)]);
        addAnim(shape, "lineDashPhase", 0, peri, duration, "twin", false);
        addAnim(glow, "lineDashPhase", 0, peri, duration, "twinGlow", false);
        if (gradient) spinGradient(gradient, rect, duration * 2);
    } else if (style === "موجة") {
        addAnim(highlight, "opacity", 0.15, 0.95, Math.max(0.7, 1.4 / Math.max(0.4, numPref("speed", 1))), "wave", true);
        addAnim(shape, "lineDashPhase", 0, peri, duration * 1.4, "waveDash", false);
        shape.setLineDashPattern_([Math.max(10, peri * 0.18), Math.max(16, peri * 0.12)]);
        if (gradient) spinGradient(gradient, rect, duration * 1.6);
    } else if (style === "نبض قلب") {
        const beat = Math.max(0.7, 1.15 / Math.max(0.4, numPref("speed", 1)));
        addAnim(glow, "opacity", 0.25, 1, beat, "heart", true);
        addAnim(shape, "opacity", 0.55, 1, beat, "heartShape", true);
        if (glowLayer) addAnim(glowLayer, "opacity", 0.12, 0.3 + glowPower() * 0.45, beat, "heartGlow", true);
    } else if (style === "شرر") {
        try {
            emitter = cls("CAEmitterLayer").alloc().init();
            paintLayer(emitter);
            emitter.setFrame_([0, 0, screen().w, hostH]);
            const cell = cls("CAEmitterCell").emitterCell();
            cell.setBirthRate_(6);
            cell.setLifetime_(1.2);
            cell.setVelocity_(8);
            cell.setScale_(0.04);
            cell.setColor_(pal.glow.CGColor());
            emitterCell = cell;
            emitter.setEmitterCells_([cell]);
            emitter.setEmitterPosition_([rect[0] + rect[2] / 2, rect[1] + rect[3] / 2]);
            emitter.setEmitterShape_("rectangle");
            emitter.setEmitterSize_([rect[2], rect[3]]);
            hostView.layer().addSublayer_(emitter);
        } catch (e) { logOnce("emitter", "الشرر " + String(e)); }
        if (gradient) spinGradient(gradient, rect, duration * 2.5);
    } else if (style === "قوس متحرك") {
        if (gradient) spinGradient(gradient, rect, duration * 1.2);
        addAnim(highlight, "opacity", 0.3, 0.9, 1.2, "rainbowHi", true);
    } else if (style === "رادار") {
        // موجة رادار: حلقة تتسع وتخفت على نفس المسار.
        const wave = Math.max(1, 1.7 / Math.max(0.4, numPref("speed", 1)));
        addAnim(track, "opacity", 0.5, 0, wave, "radarOp", false);
        addAnim(track, "transform.scale", 1, 1.05, wave, "radarScale", false);
        if (glowLayer) addAnim(glowLayer, "opacity", 0.08, 0.34, Math.max(0.9, wave * 1.6), "radarGlow", true);
        if (gradient) spinGradient(gradient, rect, duration * 3.2);
    } else if (style === "لمعان") {
        // شريط لمعان ضيق يلف حول الحلقة.
        const shine = Math.max(0.7, 2.2 / Math.max(0.4, numPref("speed", 1)));
        addAnim(highlight, "lineDashPhase", 0, peri, shine, "shine", false);
        if (glowLayer) addAnim(glowLayer, "opacity", 0.12, 0.4, 1.4, "shineGlow", true);
        if (gradient) spinGradient(gradient, rect, duration * 1.8);
    } else if (style === "مزدوج") {
        // ثعبانان يدوران بعكس بعض.
        const twin = Math.max(14, peri * 0.2);
        shape.setLineDashPattern_([twin, Math.max(20, peri - twin)]);
        glow.setLineDashPattern_([twin, Math.max(20, peri - twin)]);
        addAnim(shape, "lineDashPhase", 0, peri, duration, "dualA", false);
        addAnim(glow, "lineDashPhase", 0, peri, duration, "dualB", false);
        addAnim(highlight, "lineDashPhase", peri, 0, duration * 1.1, "dualHi", false);
        if (gradient) spinGradient(gradient, rect, duration * 2);
    } else {
        addAnim(highlight, "opacity", 0.35, 0.8, 1.6, "chargeHi", true);
        if (gradient) spinGradient(gradient, rect, 8);
        try {
            percentLabel = cls("UILabel").alloc().initWithFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]);
            percentLabel.setTextAlignment_(1);
            percentLabel.setTextColor_(rgba(1, 1, 1, 0.92));
            try { percentLabel.setFont_(cls("UIFont").systemFontOfSize_(11)); } catch (e) {}
            setPercent(lastLevel < 0 ? batteryLevel() : lastLevel);
            hostView.addSubview_(percentLabel);
        } catch (e) { logOnce("percent", String(e)); }
    }
    placeMark();
}
function dropMark() {
    dropLayer(mark);
    mark = null;
}
function briefTint() {
    if (!glow) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("opacity");
        anim.setFromValue_(1);
        anim.setToValue_(0.42);
        anim.setDuration_(0.32);
        anim.setRepeatCount_(1);
        try { anim.setAutoreverses_(true); } catch (e) {}
        anim.setRemovedOnCompletion_(true);
        glow.addAnimation_forKey_(anim, "stateTint");
    } catch (e) {}
}
function placeMark() {
    const kind = markKind();
    if (!kind || !hostView) {
        dropMark();
        lastMark = "";
        return;
    }
    const rect = lastIslandRect || fallbackRect();
    const size = 6;
    const thick = strokeWidth();
    let x = rect[0] + rect[2] + thick + 4;
    if (x + size > screen().w - 2) x = Math.max(2, rect[0] - thick - size - 4);
    const y = Math.max(2, rect[1] + rect[3] / 2 - size / 2);
    if (!mark) {
        try {
            mark = cls("CALayer").alloc().init();
            paintLayer(mark);
            try { mark.setCornerRadius_(size / 2); } catch (e) {}
            hostView.layer().addSublayer_(mark);
        } catch (e) {
            logOnce("mark", "المؤشر " + String(e));
            mark = null;
            return;
        }
    }
    try { mark.setFrame_([x, y, size, size]); } catch (e) {}
    const color = kind === "منخفض" ? rgba(1, 0.28, 0.22, 1) : rgba(1, 0.78, 0.2, 1);
    try { mark.setBackgroundColor_(color.CGColor()); } catch (e) {}
    if (kind !== lastMark) {
        lastMark = kind;
        briefTint();
        log("[" + NAME + "] مؤشر خفيف: " + (kind === "منخفض" ? "بطارية منخفضة" : "توفير الطاقة"));
    }
}
function touchStrength() {
    return Math.max(0, Math.min(100, numPref("touchStrength", 60))) / 100;
}
function quickAnim(layer, keyPath, from, to, duration, key, auto) {
    // حركة قصيرة تنتهي عند القيمة النهائية. ما تضيف طبقة ولا مؤقت.
    if (!layer) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_(keyPath);
        anim.setFromValue_(from);
        anim.setToValue_(to);
        anim.setDuration_(duration);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(true);
        if (auto) { try { anim.setAutoreverses_(true); } catch (e) {} }
        try { anim.setTimingFunction_(cls("CAMediaTimingFunction").functionWithName_("easeOut")); } catch (e) {}
        layer.addAnimation_forKey_(anim, key);
    } catch (e) { logOnce("touch-anim", "حركة اللمس " + String(e)); }
}
function buzzSoft() {
    if (!boolPref("haptic") || hapticMiss) return;
    try {
        if (!hapticGen) {
            hapticGen = cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(1);
            if (hapticGen) { try { hapticGen.prepare(); } catch (e) {} }
        }
        if (hapticGen) hapticGen.impactOccurred();
    } catch (e) {
        hapticMiss = true;
        hapticGen = null;
        logOnce("haptic", "اهتزاز اللمس " + String(e));
    }
}
function logTouchOnce() {
    if (touchLogged) return;
    touchLogged = true;
    log("[" + NAME + "] استجابة اللمس=نعم خطاف=" + touchHooked + " قوة=" + Math.round(touchStrength() * 100) + (touchMiss ? " ملاحظة=" + touchMiss : ""));
}
function touchPoint(touches) {
    try {
        let touch = null;
        if (touches && touches.anyObject) touch = touches.anyObject();
        else if (touches && touches.count) touch = touches.objectAtIndex_(0);
        if (!touch) return null;
        const p = touch.locationInView_(null);
        if (!p || p.length < 2) return null;
        const x = Number(p[0]);
        const y = Number(p[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
        return [x, y];
    } catch (e) { return null; }
}
function insideIsland(x, y) {
    const r = lastIslandRect || fallbackRect();
    if (!r) return false;
    const pad = 12;
    return x >= Number(r[0]) - pad && x <= Number(r[0]) + Number(r[2]) + pad &&
        y >= Number(r[1]) - pad && y <= Number(r[1]) + Number(r[3]) + pad;
}
function pressRing() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    quickAnim(rippleA, "opacity", 0, 0.18 + 0.35 * s, 0.12, "touchPress", false);
    quickAnim(rippleA, "transform.scale", 1, 1 + 0.012 * s, 0.14, "touchPressScale", false);
}
function dragRing(dx) {
    const s = touchStrength();
    lastReactionAt = Date.now();
    const peri = lastPathRect ? stadiumLength(lastPathRect) : 300;
    const kick = Math.max(-peri * 0.5, Math.min(peri * 0.5, dx * 0.8));
    quickAnim(streak, "opacity", 0, 0.3 + 0.5 * s, 0.1, "touchDragOp", false);
    quickAnim(streak, "lineDashPhase", 0, kick, 0.18, "touchDrag", false);
}
function tapFlash() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    quickAnim(rippleA, "opacity", 0.45 + 0.4 * s, 0, 0.32, "touchTap", false);
    quickAnim(rippleB, "opacity", 0.3 + 0.4 * s, 0, 0.44, "touchTapOut", false);
    quickAnim(rippleB, "transform.scale", 1, 1 + 0.02 * s, 0.44, "touchTapScale", false);
    quickAnim(streak, "opacity", 0, 0, 0.1, "touchDragOp", false);
    buzzSoft();
}
function swipeKick(sign) {
    const s = touchStrength();
    lastReactionAt = Date.now();
    const peri = lastPathRect ? stadiumLength(lastPathRect) : 300;
    quickAnim(streak, "opacity", 0.5 + 0.4 * s, 0, 0.3, "touchSwipeOp", false);
    quickAnim(streak, "lineDashPhase", 0, sign * peri * 0.4, 0.3, "touchSwipe", false);
    quickAnim(rippleA, "opacity", 0.15 + 0.3 * s, 0, 0.24, "touchPress", false);
    buzzSoft();
}
function holdBloom() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    quickAnim(rippleB, "opacity", 0.1, 0.3 + 0.4 * s, 0.5, "touchHold", true);
    quickAnim(rippleA, "opacity", 0.15 + 0.3 * s, 0.08, 0.4, "touchPress", true);
    buzzSoft();
}
function releaseRing(dt, dx, dy) {
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 28 && Math.abs(dx) > Math.abs(dy) * 0.8) { swipeKick(dx > 0 ? 1 : -1); return; }
    if (dist <= 14 && dt >= 450) { holdBloom(); return; }
    if (dist <= 14 && dt < 450) { tapFlash(); return; }
    swipeKick(dx >= 0 ? 1 : -1);
}
function touchPhase(phase, touches) {
    // كل الاستجابة من هنا. ترجع فوراً إذا المفتاح مطفي، وما تستهلك اللمس أبداً.
    if (!shape || !boolPref("touchReaction")) return;
    const point = touchPoint(touches);
    if (phase === "ended" || phase === "cancelled") {
        if (!pressed) return;
        pressed = false;
        const now = Date.now();
        const p = point || [pressX, pressY];
        releaseRing(phase === "cancelled" ? 999 : now - pressAt, p[0] - pressX, p[1] - pressY);
        return;
    }
    if (!point || !insideIsland(point[0], point[1])) return;
    const now = Date.now();
    if (phase === "began") {
        // اللمس الواحد يوصل عبر سلسلة المستجيبين. نستجيب مرة وحدة.
        if (pressed && now - pressAt < 50) return;
        pressed = true;
        pressAt = now;
        pressX = point[0];
        pressY = point[1];
        lastMoveAt = 0;
        pressRing();
        logTouchOnce();
        return;
    }
    if (phase === "moved") {
        if (!pressed) return;
        if (now - lastMoveAt < 16) return;
        lastMoveAt = now;
        dragRing(point[0] - pressX);
    }
}
function installTouchHooks() {
    // خطافات سلبية على عروض الجزيرة. اللمس يمر: نستدعي الأصل ونرجع نتيجته.
    // إذا الصنف ما ينفّذ المحدد، jinsb يرفض الخطاف، ونكتب السبب مرة.
    const names = ["SBSystemApertureContainerView", "_SBSystemApertureMagiciansCurtainView", "_SBGainMapView"];
    const phases = [
        ["touchesBegan:withEvent:", "began"],
        ["touchesMoved:withEvent:", "moved"],
        ["touchesEnded:withEvent:", "ended"],
        ["touchesCancelled:withEvent:", "cancelled"]
    ];
    let ok = 0;
    let miss = 0;
    for (let i = 0; i < names.length; i++) {
        for (let s = 0; s < phases.length; s++) {
            const phase = phases[s][1];
            try {
                hook(names[i], phases[s][0], function (self, orig, touches, event) {
                    if (boolPref("touchReaction") && userOn() && shape) {
                        try { touchPhase(phase, touches); } catch (e) { logOnce("touch-" + phase, "لمس " + String(e)); }
                    }
                    return orig(touches, event);
                });
                ok++;
            } catch (e) {
                miss++;
                if (!touchMiss) touchMiss = String(e);
            }
        }
    }
    touchHooked = ok;
    if (!ok) logOnce("touch-miss", "ما لقيت خطاف اللمس، استجابة اللمس مطفي");
}
function prefsSnapshot() {
    return [
        strPref("color", "أبيض"), strPref("style", "ثعبان"), strPref("when", "دائماً"),
        strokeWidth(), numPref("speed", 1), numPref("snake", 36), glowPower(),
        boolPref("glow"), boolPref("stateColors"), boolPref("lowPowerColor"), boolPref("expandBurst"),
        boolPref("touchReaction"), numPref("touchStrength", 60)
    ].join("|");
}
function bounceRing() {
    if (!glow) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("transform.scale");
        anim.setFromValue_(1);
        anim.setToValue_(1.035);
        anim.setDuration_(0.18);
        anim.setRepeatCount_(1);
        anim.setAutoreverses_(true);
        anim.setRemovedOnCompletion_(true);
        glow.addAnimation_forKey_(anim, "bounce");
    } catch (e) { logOnce("bounce", String(e)); }
}
function paintPalette(pal) {
    try { if (gradient) gradient.setColors_(colorStops(pal)); } catch (e) {}
    try { if (shape) shape.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (highlight) highlight.setStrokeColor_(pal.highlight.CGColor()); } catch (e) {}
    try { if (glow) glow.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (glow) glow.setShadowColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (glowLayer) glowLayer.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    for (let i = 0; i < fadeLayers.length; i++) {
        try { fadeLayers[i].setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    }
    try {
        if (emitterCell) emitterCell.setColor_(pal.glow.CGColor());
        if (emitter && emitterCell) emitter.setEmitterCells_([emitterCell]);
    } catch (e) {}
    try { if (rippleA) rippleA.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (rippleB) rippleB.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (streak) streak.setStrokeColor_(pal.highlight.CGColor()); } catch (e) {}
}
function applyLivePrefs() {
    const started = Date.now();
    if (!shape || !hostView) { sync(); return; }
    const style = strPref("style", "ثعبان");
    // الشكل وحده يعيد بناء الحركة. اللون والسماكة والنور يتحدثون على الطبقات الحالية.
    if (style !== lastStyle) { sync(); return; }
    const ca = cls("CATransaction");
    try { if (ca && ca.begin) ca.begin(); } catch (e) {}
    try { if (ca) ca.setDisableActions_(true); } catch (e) {}
    try {
        const thick = strokeWidth();
        const pal = activePalette();
        let path = null;
        if (thick !== lastThick) {
            const rect = lastIslandRect || islandRect();
            fitHost(rect, thick);
            const frame = ringPathRect(rect, thick);
            path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, Math.max(1, frame[3] / 2));
            const cg = path.CGPath();
            const layers = [shape, glow, highlight, track, glowLayer, rippleA, rippleB, streak].concat(fadeLayers);
            for (let i = 0; i < layers.length; i++) {
                if (!layers[i]) continue;
                try { layers[i].setPath_(cg); } catch (e) {}
            }
            lastPathRect = frame;
            lastThick = thick;
            placeMark();
        }
        try { shape.setLineWidth_(thick); } catch (e) {}
        try { if (glow) glow.setLineWidth_(thick); } catch (e) {}
        try { if (highlight) highlight.setLineWidth_(Math.max(0.8, thick * 0.38)); } catch (e) {}
        try { if (glowLayer) glowLayer.setLineWidth_(thick + 2 + glowPower() * 6); } catch (e) {}
        paintPalette(pal);
        try { if (glow) applyGlow(glow, pal, path, false); } catch (e) {}
        lastPrefs = prefsSnapshot();
        lastState = stateKey();
        const ms = Math.max(0, Date.now() - started);
        log("[" + NAME + "] إعدادات تغيرت: لون=" + strPref("color", "أبيض") + " مصدر=" + colorSource() + " زمن=" + ms);
    } catch (e) {
        logOnce("prefs-live", "تطبيق الإعدادات " + String(e));
        sync();
    }
    try { if (ca) ca.setDisableActions_(false); } catch (e) {}
    try { if (ca && ca.commit) ca.commit(); } catch (e) {}
}
function burstGlow(reason) {
    if (!glow || !boolPref("expandBurst")) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("shadowOpacity");
        anim.setFromValue_(0.95);
        anim.setToValue_(boolPref("glow") ? 0.62 : 0.28);
        anim.setDuration_(0.42);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(true);
        try { anim.setAutoreverses_(false); } catch (e) {}
        glow.addAnimation_forKey_(anim, "burst");
    } catch (e) { logOnce("burst", "الومضة " + String(e)); }
    logOnce("burst-log", "ومضة الجزيرة سبب=" + reason);
}
function followIsland() {
    if (!shape || !hostView) return;
    if (followBusy) { followAgain = true; return; }
    followBusy = true;
    try {
        // الخطاف ينضرب مع كل تغيير إطار في الجزيرة. القراءة الرخيصة تمنع المشي الكامل على الشجرة.
        const rawKey = islandRawKey();
        if (rawKey && rawKey === lastRawFrame && Date.now() - lastWalkAt < 400) return;
        const rect = islandRectNow();
        const key = rect.map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
        lastRawFrame = rawKey;
        if (key === lastIslandKey) return;
        if (boolPref("diag")) logApertureChange();
        const thick = strokeWidth();
        fitHost(rect, thick);
        const frame = ringPathRect(rect, thick);
        const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, Math.max(1, frame[3] / 2));
        const cg = path.CGPath();
        // طبقات الاستجابة تنضم للمتابعة فقط وقت وجود استجابة. غير كذا ما نكلم الجسر منشانها.
        const liveReactions = Date.now() - lastReactionAt < 700;
        const layers = [shape, glow, glowLayer, highlight, track].concat(fadeLayers);
        if (liveReactions) layers.push(rippleA, rippleB, streak);
        const hostFrame = [0, 0, screen().w, hostH];
        // القفزة الكبيرة تنعم بحركة، والتغير الصغير يمشي مع الجزيرة فوراً بلا تأخير.
        const span = Math.abs(Number(rect[2]) - (lastIslandRect ? Number(lastIslandRect[2]) : Number(rect[2]))) +
            Math.abs(Number(rect[3]) - (lastIslandRect ? Number(lastIslandRect[3]) : Number(rect[3])));
        const animate = span > 8;
        const step = Math.max(0.16, Math.min(0.34, 0.16 + span / 420));
        const moved = hostH !== lastHostH;
        for (let i = 0; i < layers.length; i++) {
            if (!layers[i]) continue;
            if (moved) { try { layers[i].setFrame_(hostFrame); } catch (e) {} }
            if (animate) {
                try {
                    const anim = cls("CABasicAnimation").animationWithKeyPath_("path");
                    anim.setDuration_(step);
                    anim.setToValue_(cg);
                    try { anim.setTimingFunction_(cls("CAMediaTimingFunction").functionWithName_("easeOut")); } catch (e) {}
                    layers[i].addAnimation_forKey_(anim, "follow");
                } catch (e) {}
            }
            try { layers[i].setPath_(cg); } catch (e) {}
        }
        lastHostH = hostH;
        try { if (glow) glow.setShadowPath_(cg); } catch (e) {}
        if (moved) {
            try { if (holder) holder.setFrame_(hostFrame); } catch (e) {}
            try { if (gradient) gradient.setFrame_(hostFrame); } catch (e) {}
        }
        const style = strPref("style", "ثعبان");
        const peri = stadiumLength(frame);
        const snake = Math.max(12, Math.min(peri * 0.42, numPref("snake", 36)));
        if (style === "ثعبان" || style === "مزدوج") {
            try { shape.setLineDashPattern_([snake, Math.max(24, peri - snake)]); } catch (e) {}
            try { highlight.setLineDashPattern_([snake * 0.62, Math.max(24, peri - snake * 0.62)]); } catch (e) {}
            try { glow.setLineDashPattern_([snake, Math.max(24, peri - snake)]); } catch (e) {}
        } else if (style === "نقاط") {
            try { shape.setLineDashPattern_([0.1, 9]); } catch (e) {}
            try { highlight.setLineDashPattern_([0.1, 9]); } catch (e) {}
            try { glow.setLineDashPattern_([0.1, 9]); } catch (e) {}
        } else if (style === "موجة") {
            try { shape.setLineDashPattern_([Math.max(10, peri * 0.18), Math.max(16, peri * 0.12)]); } catch (e) {}
        } else if (style === "لمعان") {
            try { highlight.setLineDashPattern_([Math.max(10, peri * 0.1), Math.max(18, peri - peri * 0.1)]); } catch (e) {}
        } else if (style === "مذنب مزدوج") {
            const twin = Math.max(16, peri * 0.22);
            try { shape.setLineDashPattern_([twin, Math.max(18, peri / 2 - twin)]); } catch (e) {}
            try { glow.setLineDashPattern_([twin, Math.max(18, peri / 2 - twin)]); } catch (e) {}
        }
        if (streak) {
            const beam = Math.max(10, peri * 0.12);
            try { streak.setLineDashPattern_([beam, Math.max(18, peri - beam)]); } catch (e) {}
        }
        const cx = rect[0] + rect[2] / 2;
        const cy = rect[1] + rect[3] / 2;
        if (style === "نبض") {
            try { shape.setAnchorPoint_([cx / screen().w, cy / hostH]); shape.setPosition_([cx, cy]); } catch (e) {}
            try { highlight.setAnchorPoint_([cx / screen().w, cy / hostH]); highlight.setPosition_([cx, cy]); } catch (e) {}
            try { glow.setAnchorPoint_([cx / screen().w, cy / hostH]); glow.setPosition_([cx, cy]); } catch (e) {}
        }
        if (gradient) {
            try { gradient.setAnchorPoint_([cx / screen().w, cy / hostH]); } catch (e) {}
            try { gradient.setPosition_([cx, cy]); } catch (e) {}
        }
        if (percentLabel) {
            try { percentLabel.setFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]); } catch (e) {}
        }
        placeMark();
        const area = Number(rect[2]) * Number(rect[3]);
        if (lastArea > 0 && area > lastArea * 1.18) {
            burstGlow("كبرت");
            bounceRing();
        }
        lastArea = area;
        lastIslandKey = key;
        lastIslandRect = rect;
        lastPathRect = frame;
        try { if (islandView) lastRawFrame = islandView.frame().map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(","); } catch (e) {}
        logOnce("follow", "الحلقة تبعت إطار الجزيرة");
    } catch (e) { logOnce("follow-miss", "متابعة الجزيرة " + String(e)); }
    finally { followBusy = false; }
    if (followAgain) { followAgain = false; followIsland(); }
}
function installIslandHooks() {
    if (islandHooks) return;
    islandHooks = true;
    const names = ["SBSystemApertureContainerView", "_SBSystemApertureMagiciansCurtainView", "_SBGainMapView", "SBSystemApertureWindow"];
    const sels = ["setFrame:", "setBounds:", "layoutSubviews"];
    for (let i = 0; i < names.length; i++) {
        const name = names[i];
        for (let s = 0; s < sels.length; s++) {
            const sel = sels[s];
            try {
                hook(name, sel, function (self, orig, arg) {
                    if (arg === undefined) orig();
                    else orig(arg);
                    try { if (userOn() && shape) followIsland(); } catch (e) {}
                });
            } catch (e) { logOnce("hook-" + sel + name, sel + " " + name + " " + String(e)); }
        }
    }
}
function sync() {
    dumpHierarchy();
    removeRing();
    const reason = hideReason();
    if (reason) {
        reportVisible(reason);
        return;
    }
    try {
        attachHost();
        buildRing();
        fadeHost(1);
        reportVisible("");
    } catch (e) {
        logOnce("build", "فشل البناء " + String(e));
        removeRing();
        reportVisible("فشل البناء");
    }
}
function armPoll() {
    if (stopPoll) return;
    stopPoll = every(POLL, function () {
        try {
        if (!userOn()) { stopWatch(); stopPrefsWatch(); removeRing(); return; }
        const want = shouldShow();
        const lost = overlayLost(passWindow);
        // NetHUD يعيد النافذة إذا انخفت أو إذا مشهدها راح. الشكل لحاله ما يكفي.
        if (want && (!shape || lost)) sync();
        if (!want && shape) { fadeHost(0); removeRing(); }
        if (want && shape && stateKey() !== lastState) { schedulePrefs(); }
        if (want && shape && prefsSnapshot() !== lastPrefs) schedulePrefs();
        if (want && shape) followIsland();
        if (want && shape) placeMark();
        // قراءة واحدة للبطارية في النبضة، والباقي يرجع من الذاكرة القريبة.
        batteryCache = null;
        const levelNow = batteryLevel();
        const chargingNow = charging();
        if (shape && chargingNow && !wasCharging) burstGlow("شحن");
        wasCharging = chargingNow;
        if (shape && boolPref("lowPulse") && !chargingNow && levelNow > 0 && levelNow < 0.2) {
            if (!lowPulseOn) {
                lowPulseOn = true;
                try {
                    if (glow) addAnim(glow, "opacity", 0.28, 0.95, 1.1, "lowPulse", true);
                    if (glowLayer) addAnim(glowLayer, "opacity", 0.18, 0.72, 1.1, "lowPulseGlow", true);
                    if (shape) addAnim(shape, "opacity", 0.4, 1, 1.1, "lowPulseShape", true);
                } catch (e) { logOnce("lowPulse", String(e)); }
                logOnce("low", "بطارية منخفضة، النبض اشتغل");
            }
        } else if (lowPulseOn) {
            lowPulseOn = false;
            sync();
            return;
        }
        if (shape && boolPref("fullGlow") && levelNow >= 0.995) {
            try {
                if (glow) {
                    glow.setShadowOpacity_(1);
                    glow.setShadowRadius_(12);
                }
            } catch (e) {}
            logOnce("full", "الشحن مكتمل، التوهج اشتغل");
        }
        if (shape && strPref("style", "ثعبان") === "شحن") {
            try { shape.setStrokeEnd_(levelNow); } catch (e) {}
            try { if (highlight) highlight.setStrokeEnd_(levelNow); } catch (e) {}
            setPercent(levelNow);
            lastLevel = levelNow;
        }
        if (shape && notifyUntil && Date.now() > notifyUntil) {
            notifyUntil = 0;
            try {
                if (glow) {
                    glow.setShadowOpacity_(boolPref("glow") ? 0.72 : 0.28);
                    glow.setShadowRadius_(boolPref("glow") ? 6 : 3);
                }
            } catch (e) {}
        }
        } catch (e) { logOnce("poll", "فحص " + String(e)); }
    });
}

// طريقة بنر الإشعار القديمة غير موجودة في iOS 27. jinsb يسجّل أن الخطاف غير موجود.
// توهج الإشعار انشال بدل خطاف يفشل.
log("[" + NAME + "] توهج الإشعار مطفي: طريقة البنر غير موجودة في iOS 27");

onPrefs(function () {
    if (!live()) { prefGen++; stopWatch(); stopPrefsWatch(); removeRing(); reportVisible("التفعيل مطفي"); return; }
    schedulePrefs();
});
onSwitch(function (on) {
    switchOn = !!on;
    if (!switchOn) { prefGen++; stopWatch(); stopPrefsWatch(); removeRing(); reportVisible("مفتاح الحزمة مطفي"); }
    else { sync(); if (live()) { armPoll(); armPrefsWatch(); } }
});
installIslandHooks();
installTouchHooks();
sync();
if (live()) { armPoll(); armPrefsWatch(); }
else { stopWatch(); stopPrefsWatch(); }
probeMedia();
log("[" + NAME + "] جاهز");
