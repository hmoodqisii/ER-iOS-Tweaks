// حلقة الجزيرة 1.5.1
// خط واقعي يدور حول الجزيرة. الرسم من Core Animation على كرت الشاشة.
// ما فيه نبضة جافاسكربت لكل إطار. الطبقة ما تستقبل لمس، واللمس يمر للجزيرة.
// 1.5.0: طبقات الحركة صارت بإطار صندوق الحلقة بدل عرض الشاشة.
// 1.5.1: الحركة على طبقة واحدة (القناع). شريط اللمس يدور تدرجه داخل القناع، مو الطبقة.
// التفعيل ما يوقف المؤقت نهائياً، وإعادة البناء لها سقف زمني.
// القناع بإطاره الصغير (55 ألف بكسل بدل 98). ما نمشي على شجرة الجزيرة إلا إذا تغير إطارها.
// فحص الإعدادات ياخذ عينة كل ثانيتين، والمؤقت يبقى نص ثانية.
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
let track = null;
let fade = null;
let halo = null;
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
let streakHolder = null;
let streakGradient = null;
let streakMask = null;
let streakAngle = 0;
let streakOn = false;
let ringFrame = null;
let ringRect = null;
let ringPeri = 0;
let ringCenter = null;
let ringCG = null;
let lastGeomKey = "";
let lastMotion = "";
let decorStale = false;
let lostCount = 0;
let lastBuildAt = 0;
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
function glowRadius() {
    // نصف قطر التوهج. كان ظل على الطبقة، والحين خطوط عريضة مكدسة بلا ظل.
    return 4 + strokeWidth() * 0.5 + glowPower() * 10;
}
function ringGeom(island, thick) {
    // الخط يتمركز على المسار: نصف السماكة للخارج يخلي الحافة الداخلية على حد الجزيرة.
    // 1.5.0: المسار في إحداثيات محلية، والطبقة بإطار صندوق الحلقة بس.
    // الطبقة بعرض الشاشة كانت تعيد رسم 424 ألف بكسل مع كل إطار؛ صندوق الحلقة 100 ألف.
    const out = thick / 2;
    let x = island[0] - out;
    let y = island[1] - out;
    let right = island[0] + island[2] + out;
    let bottom = island[1] + island[3] + out;
    if (x < 0.5) x = 0.5;
    if (y < 0.5) y = 0.5;
    if (right > screen().w - 0.5) right = screen().w - 0.5;
    if (bottom > hostH - 0.5) bottom = hostH - 0.5;
    const w = Math.max(2, right - x);
    const h = Math.max(2, bottom - y);
    const widest = thick + 12 + glowPower() * 14;
    let pad = widest / 2 + 3;
    if (pad < 4) pad = 4;
    if (pad > 26) pad = 26;
    const fx = Math.max(0, x - pad);
    const fy = Math.max(0, y - pad);
    const fw = Math.min(screen().w, x + w + pad) - fx;
    const fh = Math.min(hostH, y + h + pad) - fy;
    return {
        frame: [fx, fy, fw, fh],
        rect: [x - fx, y - fy, w, h],
        host: [x, y, w, h],
        center: [x - fx + w / 2, y - fy + h / 2],
        peri: stadiumLength([0, 0, w, h])
    };
}
function ringPath(g) {
    const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(g.rect, Math.max(1, g.rect[3] / 2));
    return path.CGPath();
}
function maskGeom(g, thick) {
    // القناع بحجم الحلقة نفسها. هو الطبقة الوحيدة اللي تعيد الرسم كل إطار، فمساحتها تفرق.
    const mp = thick / 2 + 2;
    const host = g.host;
    const x0 = Math.max(0, host[0] - mp);
    const y0 = Math.max(0, host[1] - mp);
    const x1 = Math.min(screen().w, host[0] + host[2] + mp);
    const y1 = Math.min(hostH, host[1] + host[3] + mp);
    const frame = [x0, y0, Math.max(2, x1 - x0), Math.max(2, y1 - y0)];
    const rect = [host[0] - x0, host[1] - y0, host[2], host[3]];
    return { frame: frame, rect: rect };
}
function rectKey(rect) {
    if (!rect) return "";
    return rect.map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
}
function geomKey(g, thick) {
    if (!g) return "";
    return rectKey(g.frame) + "|" + rectKey(g.rect) + "|" + Math.round(thick * 10) / 10;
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
    // توفير الطاقة والبطارية المنخفضة ما يستبدلون اللون. الحين يلوّنون الهالة بس.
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
    let tick = 0;
    stopPrefs = every(0.5, function () {
        if (!live() || !shape) return;
        // العينة كل ثانيتين بدل كل نص ثانية. كل قراءة إعداد نداء جسر، ونداءات كثيرة تعني تقطيع.
        tick = (tick + 1) % 4;
        if (tick !== 0) return;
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
    const all = [halo, glowLayer, glow, fade, shape, holder, gradient, track, emitter, rippleA, rippleB, streakHolder, streakGradient, streakMask, mark];
    for (let i = 0; i < all.length; i++) dropLayer(all[i]);
    halo = null;
    glowLayer = null;
    glow = null;
    fade = null;
    shape = null;
    holder = null;
    gradient = null;
    track = null;
    emitter = null;
    emitterCell = null;
    rippleA = null;
    rippleB = null;
    streakHolder = null;
    streakGradient = null;
    streakMask = null;
    mark = null;
    pressed = false;
    streakAngle = 0;
    ringFrame = null;
    ringRect = null;
    ringPeri = 0;
    ringCenter = null;
    ringCG = null;
    lastGeomKey = "";
    decorStale = false;
    lastMark = "";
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
function makeStroke(cg, frame, width, color) {
    const layer = cls("CAShapeLayer").alloc().init();
    paintLayer(layer);
    try { layer.setFrame_(frame); } catch (e) {}
    layer.setPath_(cg);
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
function streakStops(pal) {
    // شريط الاستجابة: قمة صغيرة شفافة حولها.
    return [rgba(1, 1, 1, 0).CGColor(), pal.highlight.CGColor(), pal.highlight.CGColor(), rgba(1, 1, 1, 0).CGColor(), rgba(1, 1, 1, 0).CGColor()];
}
function makeGradient(frame, center, pal) {
    const layer = cls("CAGradientLayer").alloc().init();
    paintLayer(layer);
    layer.setFrame_([0, 0, frame[2], frame[3]]);
    let conic = false;
    try {
        layer.setType_("conic");
        conic = true;
    } catch (e) { logOnce("conic", String(e)); }
    layer.setColors_(colorStops(pal));
    if (pal.stops.length === 5) layer.setLocations_([0, 0.18, 0.46, 0.74, 1]);
    else layer.setLocations_([0, 0.16, 0.34, 0.52, 0.76, 1]);
    const cx = center[0] / Math.max(1, frame[2]);
    const cy = center[1] / Math.max(1, frame[3]);
    if (conic) {
        layer.setStartPoint_([cx, cy]);
        layer.setEndPoint_([Math.min(0.98, cx + 0.28), cy]);
    } else {
        layer.setStartPoint_([0, 0.5]);
        layer.setEndPoint_([1, 0.5]);
    }
    return layer;
}
function makeStreakGradient(frame, center, pal) {
    const layer = cls("CAGradientLayer").alloc().init();
    paintLayer(layer);
    layer.setFrame_([0, 0, frame[2], frame[3]]);
    try { layer.setType_("conic"); } catch (e) {}
    layer.setColors_(streakStops(pal));
    layer.setLocations_([0, 0.02, 0.08, 0.16, 1]);
    const cx = center[0] / Math.max(1, frame[2]);
    const cy = center[1] / Math.max(1, frame[3]);
    try { layer.setStartPoint_([cx, cy]); } catch (e) {}
    try { layer.setEndPoint_([Math.min(0.98, cx + 0.28), cy]); } catch (e) {}
    return layer;
}
function addAnim(layer, keyPath, from, to, duration, key, reverse) {
    if (!layer) return;
    try {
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
    } catch (e) { logOnce("anim-" + key, "حركة " + String(e)); }
}
function orbitDuration() {
    return Math.max(0.8, 3.6 / Math.max(0.4, numPref("speed", 1)));
}
function setPercent(level) {
    if (!percentLabel) return;
    const pct = Math.round(level * 100);
    try { percentLabel.setText_(String(pct) + "%"); } catch (e) {}
}
function dashOf(layer, pattern) {
    if (!layer) return;
    try { layer.setLineDashPattern_(pattern); } catch (e) {}
}
function phaseOf(layer, from, to, duration, key) {
    if (!layer) return;
    addAnim(layer, "lineDashPhase", from, to, duration, key, false);
}
function widthOf(layer, width) {
    if (!layer) return;
    try { layer.setLineWidth_(width); } catch (e) {}
}
function opacityOf(layer, value) {
    if (!layer) return;
    try { layer.setOpacity_(value); } catch (e) {}
}
function spinGradient(layer, size, center, duration) {
    // الدوران حول مركز الجزيرة، مو مركز الشريط. القناع ما يدور مع التدرج.
    if (!layer) return;
    const w = Math.max(1, size[0]);
    const h = Math.max(1, size[1]);
    try { layer.setAnchorPoint_([center[0] / w, center[1] / h]); } catch (e) {}
    try { layer.setPosition_([center[0], center[1]]); } catch (e) {}
    addAnim(layer, "transform.rotation.z", 0, Math.PI * 2, duration, "spin", false);
}
function anchorLocal(layer, g) {
    if (!layer) return;
    try { layer.setAnchorPoint_([g.center[0] / Math.max(1, g.frame[2]), g.center[1] / Math.max(1, g.frame[3])]); } catch (e) {}
    try { layer.setPosition_([g.center[0], g.center[1]]); } catch (e) {}
}
function anchorHost(layer, g) {
    if (!layer) return;
    try { layer.setAnchorPoint_([g.center[0] / Math.max(1, g.frame[2]), g.center[1] / Math.max(1, g.frame[3])]); } catch (e) {}
    try { layer.setPosition_([g.frame[0] + g.center[0], g.frame[1] + g.center[1]]); } catch (e) {}
}
function fitHost(island, thick) {
    const next = neededHost(island, thick);
    if (next === hostH || !hostView || !passWindow) { hostH = next; return; }
    hostH = next;
    const s = screen();
    try { hostView.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
    try { passWindow.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
}
function applyRingGeometry(g, cg, thick, full) {
    // المسار محلي لكل الطبقات. طبقات النافذة بإطار الصندوق، وطبقات holder من أصلها.
    // full=false وقت تمدد الجزيرة: نحدّث الخط والذيل والقناع بس، والزينة تنزل بعد ما تسكن.
    const hostFrame = g.frame;
    const localFrame = [0, 0, g.frame[2], g.frame[3]];
    const core = [glow, fade];
    const decor = [halo, glowLayer, track, rippleA, rippleB, streakMask];
    for (let i = 0; i < core.length; i++) {
        const layer = core[i];
        if (!layer) continue;
        try { layer.setFrame_(hostFrame); } catch (e) {}
        try { layer.setPath_(cg); } catch (e) {}
    }
    if (shape) {
        const mg = maskGeom(g, thick);
        const mf = [mg.frame[0] - g.frame[0], mg.frame[1] - g.frame[1], mg.frame[2], mg.frame[3]];
        try { shape.setFrame_(mf); } catch (e) {}
        try {
            const mp = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(mg.rect, Math.max(1, mg.rect[3] / 2));
            shape.setPath_(mp.CGPath());
        } catch (e) { try { shape.setPath_(cg); } catch (e2) {} }
    }
    if (holder) { try { holder.setFrame_(hostFrame); } catch (e) {} }
    if (gradient) {
        try { gradient.setFrame_(localFrame); } catch (e) {}
        spinCenter(gradient, localFrame, g.center);
    }
    if (full) {
        for (let i = 0; i < decor.length; i++) {
            const layer = decor[i];
            if (!layer || layer === streakMask) continue;
            try { layer.setFrame_(hostFrame); } catch (e) {}
            try { layer.setPath_(cg); } catch (e) {}
        }
        if (streakMask) {
            try { streakMask.setFrame_(localFrame); } catch (e) {}
            try { streakMask.setPath_(cg); } catch (e) {}
        }
        if (emitter) { try { emitter.setFrame_(hostFrame); } catch (e) {} }
    }
    // شريط الاستجابة يتحدث وقت اللمس بس.
    if (streakHolder && (full || Date.now() - lastReactionAt < 900)) {
        try { streakHolder.setFrame_(hostFrame); } catch (e) {}
        if (streakGradient) {
            try { streakGradient.setFrame_(localFrame); } catch (e) {}
            spinCenter(streakGradient, localFrame, g.center);
        }
        if (streakMask && !full) {
            try { streakMask.setFrame_(localFrame); } catch (e) {}
            try { streakMask.setPath_(cg); } catch (e) {}
        }
    }
}
function spinCenter(layer, frame, center) {
    // يحدّث مركز التدرج والدوران بعد تغير الصندوق، بلا ما يلمس الحركة الشغالة.
    if (!layer) return;
    const w = Math.max(1, frame[2]);
    const h = Math.max(1, frame[3]);
    const cx = center[0] / w;
    const cy = center[1] / h;
    try { layer.setStartPoint_([cx, cy]); } catch (e) {}
    try { layer.setEndPoint_([Math.min(0.98, cx + 0.28), cy]); } catch (e) {}
    try { layer.setAnchorPoint_([cx, cy]); } catch (e) {}
    try { layer.setPosition_([center[0], center[1]]); } catch (e) {}
}
function applyRingDash(style, peri, snake) {
    // الشرطات على القناع وحده. كل طبقة شكل تتحرك تعني إعادة رسم كل إطار.
    const snakeLen = Math.max(12, Math.min(peri * 0.42, snake));
    if (style === "ثعبان") {
        dashOf(shape, [snakeLen, Math.max(18, peri - snakeLen)]);
    } else if (style === "نقاط") {
        dashOf(shape, [0.1, 9]);
    } else if (style === "مذنب مزدوج") {
        const half = Math.max(16, peri * 0.22);
        dashOf(shape, [half, Math.max(18, peri / 2 - half)]);
    } else if (style === "موجة") {
        dashOf(shape, [Math.max(10, peri * 0.18), Math.max(16, peri * 0.12)]);
    } else if (style === "مزدوج") {
        const twin = Math.max(14, peri * 0.2);
        dashOf(shape, [twin, Math.max(20, peri - twin)]);
    } else if (style === "لمعان") {
        dashOf(shape, [Math.max(10, peri * 0.1), Math.max(18, peri - Math.max(10, peri * 0.1))]);
    } else {
        dashOf(shape, null);
    }
}
function startMotion(style, g, peri, snake, duration) {
    const speed = Math.max(0.4, numPref("speed", 1));
    const snakeLen = Math.max(12, Math.min(peri * 0.42, snake));
    const tail = Math.min(peri * 0.62, snakeLen * 1.9);
    const size = [g.frame[2], g.frame[3]];
    if (style === "ثعبان") {
        phaseOf(shape, 0, peri, duration, "orbit");
        if (gradient) spinGradient(gradient, size, g.center, duration * 2.4);
    } else if (style === "نقاط") {
        phaseOf(shape, 0, 18, duration, "orbit");
        if (gradient) spinGradient(gradient, size, g.center, duration * 2.2);
    } else if (style === "نبض") {
        const pulse = Math.max(0.8, 2.1 / speed);
        anchorLocal(shape, g);
        addAnim(shape, "opacity", 0.42, 1, pulse, "pulse", true);
        addAnim(glow, "opacity", 0.2, 0.8, pulse, "pulseGlow", true);
        addAnim(shape, "transform.scale", 0.985, 1, pulse, "pulseScale", true);
        if (gradient) spinGradient(gradient, size, g.center, duration * 3);
    } else if (style === "تنفس") {
        const breath = Math.max(0.9, 2.4 / speed);
        // التوهج يتحرك بالشفافية. تحريك نصف قطر الظل يعيد حساب الضبابية كل إطار.
        addAnim(glowLayer, "opacity", 0.06, 0.14 + glowPower() * 0.3, breath, "breath", true);
        addAnim(glow, "opacity", 0.18, 0.62, breath, "breathOp", true);
        if (gradient) spinGradient(gradient, size, g.center, duration * 4);
    } else if (style === "مذنب مزدوج") {
        phaseOf(shape, 0, peri, duration, "twin");
        if (gradient) spinGradient(gradient, size, g.center, duration * 2);
    } else if (style === "موجة") {
        addAnim(glowLayer, "opacity", 0.08, 0.2, Math.max(0.7, 1.4 / speed), "wave", true);
        phaseOf(shape, 0, peri, duration * 1.4, "waveDash");
        if (gradient) spinGradient(gradient, size, g.center, duration * 1.6);
    } else if (style === "نبض قلب") {
        const beat = Math.max(0.7, 1.15 / speed);
        addAnim(glow, "opacity", 0.25, 0.9, beat, "heart", true);
        addAnim(shape, "opacity", 0.55, 1, beat, "heartShape", true);
        addAnim(glowLayer, "opacity", 0.06, 0.14 + glowPower() * 0.35, beat, "heartGlow", true);
    } else if (style === "شرر") {
        try {
            emitter = cls("CAEmitterLayer").alloc().init();
            paintLayer(emitter);
            emitter.setFrame_(g.frame);
            const cell = cls("CAEmitterCell").emitterCell();
            cell.setBirthRate_(6);
            cell.setLifetime_(1.2);
            cell.setVelocity_(8);
            cell.setScale_(0.04);
            cell.setColor_(activePalette().glow.CGColor());
            emitterCell = cell;
            emitter.setEmitterCells_([cell]);
            emitter.setEmitterPosition_([g.center[0], g.center[1]]);
            emitter.setEmitterShape_("rectangle");
            emitter.setEmitterSize_([g.rect[2], g.rect[3]]);
            hostView.layer().addSublayer_(emitter);
        } catch (e) { logOnce("emitter", "الشرر " + String(e)); }
        if (gradient) spinGradient(gradient, size, g.center, duration * 2.5);
    } else if (style === "قوس متحرك") {
        if (gradient) spinGradient(gradient, size, g.center, duration * 1.2);
        addAnim(glow, "opacity", 0.3, 0.8, 1.2, "rainbowHi", true);
    } else if (style === "رادار") {
        // موجة رادار: حلقة تتسع وتخفت على نفس المسار.
        const wave = Math.max(1, 1.7 / speed);
        addAnim(track, "opacity", 0.5, 0, wave, "radarOp", false);
        addAnim(track, "transform.scale", 1, 1.05, wave, "radarScale", false);
        addAnim(glowLayer, "opacity", 0.05, 0.14, Math.max(0.9, wave * 1.6), "radarGlow", true);
        if (gradient) spinGradient(gradient, size, g.center, duration * 3.2);
    } else if (style === "لمعان") {
        // شريط لمعان ضيق يلف حول الحلقة.
        const shine = Math.max(0.7, 2.2 / speed);
        phaseOf(shape, 0, peri, shine, "shine");
        addAnim(glowLayer, "opacity", 0.06, 0.2, 1.4, "shineGlow", true);
        if (gradient) spinGradient(gradient, size, g.center, duration * 1.8);
    } else if (style === "مزدوج") {
        // ثعبانان يدوران بعكس بعض.
        phaseOf(shape, 0, peri, duration, "dualA");
        if (gradient) spinGradient(gradient, size, g.center, duration * 2);
    } else {
        // شحن
        addAnim(glow, "opacity", 0.25, 0.8, 1.6, "chargeHi", true);
        if (gradient) spinGradient(gradient, size, g.center, 8);
        lastLevel = batteryLevel();
        try { shape.setStrokeEnd_(lastLevel); } catch (e) {}
        try {
            percentLabel = cls("UILabel").alloc().initWithFrame_([g.host[0] - 8, Math.min(hostH - 18, g.host[1] + g.host[3] + 6), g.host[2] + 16, 16]);
            percentLabel.setTextAlignment_(1);
            percentLabel.setTextColor_(rgba(1, 1, 1, 0.92));
            try { percentLabel.setFont_(cls("UIFont").systemFontOfSize_(11)); } catch (e) {}
            setPercent(lastLevel);
            hostView.addSubview_(percentLabel);
        } catch (e) { logOnce("percent", String(e)); }
    }
}
function haloWidth(thick) {
    // الهالة العريضة تنقص إذا ما فيه مساحة فوق الجزيرة، عشان ما تنقص عند حد الشاشة.
    const top = lastPathRect ? Number(lastPathRect[1]) : 13;
    const room = Math.max(6, (top - 1) * 2);
    const want = thick + 12 + glowPower() * 14;
    return Math.min(want, room);
}
function buildRing() {
    const rect = islandRect();
    const thick = strokeWidth();
    fitHost(rect, thick);
    const style = strPref("style", "ثعبان");
    lastStyle = style;
    lastThick = thick;
    lastPrefs = prefsSnapshot();
    const pal = activePalette();
    const g = ringGeom(rect, thick);
    const cg = ringPath(g);
    const peri = g.peri;
    const snake = numPref("snake", 36);
    const duration = orbitDuration();
    const power = glowPower();
    ringFrame = g.frame;
    ringRect = g.rect;
    ringPeri = peri;
    ringCenter = g.center;
    ringCG = cg;
    lastGeomKey = geomKey(g, thick);
    lastIslandKey = rectKey(rect);
    lastIslandRect = rect;
    lastPathRect = g.host;
    lastState = stateKey();
    lastMotion = style + "|" + numPref("speed", 1) + "|" + snake;
    decorStale = false;
    try { if (islandView) lastRawFrame = islandView.frame().map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(","); } catch (e) { lastRawFrame = ""; }

    // الهالة: خطان عريضان ثابتان. الظل انشال لأنه يعيد حساب الضبابية مع كل تغيير.
    const soft = boolPref("glow") ? 1 : 0;
    halo = makeStroke(cg, g.frame, haloWidth(thick), pal.glow);
    opacityOf(halo, soft * (0.04 + power * 0.10));
    hostView.layer().addSublayer_(halo);
    glowLayer = makeStroke(cg, g.frame, thick + 4 + power * 5, pal.glow);
    opacityOf(glowLayer, soft * (0.08 + power * 0.16));
    hostView.layer().addSublayer_(glowLayer);

    // توهج الثعبان: نفس طوله، عريض وشفاف.
    glow = makeStroke(cg, g.frame, thick + 1.5, pal.glow);
    opacityOf(glow, 0.22 + power * 0.34);
    hostView.layer().addSublayer_(glow);

    if (style === "شحن" || style === "رادار") {
        track = makeStroke(cg, g.frame, thick, rgba(1, 1, 1, 0.16));
        hostView.layer().addSublayer_(track);
    }

    // القناع: أصغر إطار ممكن، لأنه الوحيد اللي يعيد الرسم كل إطار.
    const mg = maskGeom(g, thick);
    const mf = [mg.frame[0] - g.frame[0], mg.frame[1] - g.frame[1], mg.frame[2], mg.frame[3]];
    let maskPath = cg;
    try {
        maskPath = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(mg.rect, Math.max(1, mg.rect[3] / 2)).CGPath();
    } catch (e) { maskPath = cg; }
    shape = makeStroke(maskPath, mf, thick, rgba(1, 1, 1, 1));
    try {
        // القناع على طبقة ثابتة. التدرج يدور داخلها، والمسار ما يدور معه.
        holder = cls("CALayer").alloc().init();
        paintLayer(holder);
        holder.setFrame_(g.frame);
        gradient = makeGradient(g.frame, g.center, pal);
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

    // طبقات الاستجابة. تنبني مرة واحدة وتجلس بشفافية صفر، فاللمس ما يخصص ولا يبني طبقة.
    rippleA = makeStroke(cg, g.frame, thick + 2, pal.glow);
    rippleB = makeStroke(cg, g.frame, thick + 5, pal.core);
    opacityOf(rippleA, 0);
    opacityOf(rippleB, 0);
    hostView.layer().addSublayer_(rippleA);
    hostView.layer().addSublayer_(rippleB);

    streakHolder = cls("CALayer").alloc().init();
    paintLayer(streakHolder);
    streakHolder.setFrame_(g.frame);
    streakGradient = makeStreakGradient(g.frame, g.center, pal);
    spinCenter(streakGradient, [0, 0, g.frame[2], g.frame[3]], g.center);
    streakMask = makeStroke(cg, [0, 0, g.frame[2], g.frame[3]], thick + 1, rgba(1, 1, 1, 1));
    streakHolder.addSublayer_(streakGradient);
    streakHolder.setMask_(streakMask);
    opacityOf(streakHolder, 0);
    hostView.layer().addSublayer_(streakHolder);
    streakAngle = 0;

    applyRingDash(style, peri, snake);
    startMotion(style, g, peri, snake, duration);
    placeMark();
}
function dropMark() {
    dropLayer(mark);
    mark = null;
}
function statusColor(kind) {
    // كهرماني دافئ بدل الأحمر. النقطة الحمرا كانت هي اللي ما عجبته.
    if (kind === "منخفض") return rgba(1, 0.6, 0.16, 1);
    if (kind === "توفير") return rgba(1, 0.78, 0.2, 1);
    return null;
}
function fadeAnim(layer, from, to, duration, key) {
    if (!layer) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("opacity");
        anim.setFromValue_(from);
        anim.setToValue_(to);
        anim.setDuration_(duration);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(false);
        try { anim.setTimingFunction_(cls("CAMediaTimingFunction").functionWithName_("easeOut")); } catch (e) {}
        layer.addAnimation_forKey_(anim, key);
    } catch (e) {}
}
function tintStatus(kind) {
    // الحالة تلون الهالة كلها بنفس خفيف. ما تبدل لون الحلقة، وما تحط نقطة.
    const color = statusColor(kind);
    const soft = boolPref("glow") ? 1 : 0;
    const pal = activePalette();
    const haloBase = soft * (0.04 + glowPower() * 0.10);
    const midBase = soft * (0.08 + glowPower() * 0.16);
    if (!color) {
        try { if (halo) halo.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
        try { if (glowLayer) glowLayer.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
        fadeAnim(halo, 0.3, haloBase, 0.4, "status");
        fadeAnim(glowLayer, 0.24, midBase, 0.4, "status");
        return;
    }
    try { if (halo) halo.setStrokeColor_(color.CGColor()); } catch (e) {}
    try { if (glowLayer) glowLayer.setStrokeColor_(color.CGColor()); } catch (e) {}
    try { if (halo) halo.setOpacity_(haloBase + 0.14); } catch (e) {}
    try { if (glowLayer) glowLayer.setOpacity_(midBase + 0.16); } catch (e) {}
    addAnim(halo, "opacity", Math.max(0.02, haloBase), haloBase + 0.2, 2.4, "status", true);
    addAnim(glowLayer, "opacity", Math.max(0.03, midBase), midBase + 0.24, 2.4, "status", true);
}
function placeMark() {
    const kind = markKind();
    if (kind !== lastMark) {
        const was = lastMark;
        lastMark = kind;
        tintStatus(kind);
        if (kind) log("[" + NAME + "] مؤشر خفيف: " + (kind === "منخفض" ? "بطارية منخفضة" : "توفير الطاقة"));
        else if (was) log("[" + NAME + "] مؤشر خفيف: رجع اللون");
    }
    // النقطة اختيارية ومطفية من البداية. الافتراضي تلوين الهالة بس.
    if (!boolPref("statusDot") || !kind || !hostView) {
        dropMark();
        return;
    }
    const rect = lastIslandRect || fallbackRect();
    const size = 5;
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
    const color = statusColor(kind) || rgba(1, 0.78, 0.2, 1);
    try { mark.setBackgroundColor_(color.CGColor()); } catch (e) {}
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
function rotateTo(layer, from, to, duration, key) {
    // دوران شريط الاستجابة. على كرت الشاشة، بلا إعادة رسم كل إطار.
    if (!layer) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("transform.rotation.z");
        anim.setFromValue_(from);
        anim.setToValue_(to);
        anim.setDuration_(duration);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(false);
        try { anim.setTimingFunction_(cls("CAMediaTimingFunction").functionWithName_("easeOut")); } catch (e) {}
        layer.addAnimation_forKey_(anim, key);
    } catch (e) { logOnce("touch-rot", "دوران اللمس " + String(e)); }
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
function ensureDecor() {
    // طبقات الزينة تتحدث وقت الحاجة بس، مو مع كل إطار من تمدد الجزيرة.
    if (!decorStale || !shape || !ringCG || !ringFrame) return;
    decorStale = false;
    const thick = strokeWidth();
    const g = { frame: ringFrame, rect: ringRect, host: lastPathRect, center: ringCenter, peri: ringPeri };
    applyRingGeometry(g, ringCG, thick, true);
    if (percentLabel && lastIslandRect) {
        const rect = lastIslandRect;
        try { percentLabel.setFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]); } catch (e) {}
    }
    placeMark();
}
function pressRing() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    ensureDecor();
    quickAnim(rippleA, "opacity", 0, 0.16 + 0.3 * s, 0.12, "touchPress", false);
    quickAnim(rippleA, "transform.scale", 1, 1 + 0.012 * s, 0.14, "touchPressScale", false);
}
function dragRing(dx) {
    const s = touchStrength();
    lastReactionAt = Date.now();
    ensureDecor();
    const kick = Math.max(-1.1, Math.min(1.1, dx / 110));
    const from = streakAngle;
    streakAngle = from + kick;
    if (!streakOn) {
        streakOn = true;
        opacityOf(streakHolder, 0.3 + 0.5 * s);
    }
    // ندير التدرج داخل القناع، مو الطبقة: تدوير الطبقة كان يطلّع قوس برا الحلقة.
    rotateTo(streakGradient, from, streakAngle, 0.18, "touchDrag");
    quickAnim(rippleA, "opacity", 0, 0.1 + 0.2 * s, 0.1, "touchPress", false);
}
function tapFlash() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    ensureDecor();
    quickAnim(rippleA, "opacity", 0.4 + 0.35 * s, 0, 0.3, "touchTap", false);
    quickAnim(rippleB, "opacity", 0.25 + 0.35 * s, 0, 0.42, "touchTapOut", false);
    quickAnim(rippleB, "transform.scale", 1, 1 + 0.02 * s, 0.42, "touchTapScale", false);
    quickAnim(streakHolder, "opacity", streakOn ? 0.5 : 0, 0, 0.18, "touchDragOp", false);
    opacityOf(streakHolder, 0);
    streakOn = false;
    buzzSoft();
}
function swipeKick(sign) {
    const s = touchStrength();
    lastReactionAt = Date.now();
    ensureDecor();
    const from = streakAngle;
    streakAngle = from + sign * 0.85;
    if (!streakOn) {
        streakOn = true;
        opacityOf(streakHolder, 0.35 + 0.4 * s);
    }
    rotateTo(streakGradient, from, streakAngle, 0.26, "touchSwipe");
    quickAnim(rippleA, "opacity", 0.1 + 0.25 * s, 0, 0.24, "touchPress", false);
    quickAnim(streakHolder, "opacity", 0.35 + 0.4 * s, 0, 0.3, "touchSwipeOp", false);
    opacityOf(streakHolder, 0);
    streakOn = false;
    buzzSoft();
}
function holdBloom() {
    const s = touchStrength();
    lastReactionAt = Date.now();
    ensureDecor();
    quickAnim(rippleB, "opacity", 0.1, 0.28 + 0.4 * s, 0.5, "touchHold", true);
    quickAnim(rippleA, "opacity", 0.12 + 0.28 * s, 0.06, 0.4, "touchPress", true);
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
        boolPref("glow"), boolPref("stateColors"), boolPref("lowPowerColor"), boolPref("statusDot"),
        boolPref("expandBurst"), boolPref("touchReaction"), numPref("touchStrength", 60)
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
    try { if (streakGradient) streakGradient.setColors_(streakStops(pal)); } catch (e) {}
    try { if (shape) shape.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (fade) fade.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (glow) glow.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (halo) halo.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (glowLayer) glowLayer.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (rippleA) rippleA.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (rippleB) rippleB.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (streakMask) streakMask.setStrokeColor_(rgba(1, 1, 1, 1).CGColor()); } catch (e) {}
    try { if (emitterCell) emitterCell.setColor_(pal.glow.CGColor()); } catch (e) {}
    try { if (emitter && emitterCell) emitter.setEmitterCells_([emitterCell]); } catch (e) {}
}
function applyLivePrefs() {
    const started = Date.now();
    if (!shape || !hostView) { sync(); return; }
    const style = strPref("style", "ثعبان");
    // الشكل وحده يعيد بناء الحركة. اللون والسماكة والنور يتحدثون على الطبقات الحالية.
    if (style !== lastStyle) { sync(); return; }
    const thick = strokeWidth();
    const power = glowPower();
    const soft = boolPref("glow") ? 1 : 0;
    const pal = activePalette();
    const ca = cls("CATransaction");
    try { if (ca && ca.begin) ca.begin(); } catch (e) {}
    try { if (ca) ca.setDisableActions_(true); } catch (e) {}
    try {
        if (thick !== lastThick) {
            const rect = lastIslandRect || islandRect();
            fitHost(rect, thick);
            const g = ringGeom(rect, thick);
            const cg = ringPath(g);
            applyRingGeometry(g, cg, thick, true);
            ringFrame = g.frame;
            ringRect = g.rect;
            ringPeri = g.peri;
            ringCenter = g.center;
            ringCG = cg;
            lastPathRect = g.host;
            lastGeomKey = geomKey(g, thick);
            lastThick = thick;
            decorStale = false;
        }
        widthOf(halo, haloWidth(thick));
        widthOf(glowLayer, thick + 4 + power * 5);
        widthOf(glow, thick + 1.5);
        widthOf(shape, thick);
        widthOf(fade, Math.max(1, thick * 0.8));
        widthOf(rippleA, thick + 2);
        widthOf(rippleB, thick + 5);
        widthOf(track, thick);
        opacityOf(halo, soft * (0.04 + power * 0.10));
        opacityOf(glowLayer, soft * (0.08 + power * 0.16));
        opacityOf(glow, 0.22 + power * 0.34);
        paintPalette(pal);
        if (lastMark) tintStatus(lastMark);
        // السرعة وطول الثعبان يغيرون الحركة نفسها، فتعاد مرة وحدة.
        const motion = style + "|" + numPref("speed", 1) + "|" + numPref("snake", 36);
        if (motion !== lastMotion && ringFrame && ringRect) {
            lastMotion = motion;
            const g = { frame: ringFrame, rect: ringRect, host: lastPathRect, center: ringCenter, peri: ringPeri };
            applyRingDash(style, ringPeri, numPref("snake", 36));
            startMotion(style, g, ringPeri, numPref("snake", 36), orbitDuration());
        }
        lastPrefs = prefsSnapshot();
        lastState = stateKey();
        log("[" + NAME + "] إعدادات تغيرت: لون=" + strPref("color", "أبيض") + " مصدر=" + colorSource() + " زمن=" + Math.max(0, Date.now() - started));
    } catch (e) {
        logOnce("prefs-live", "تطبيق الإعدادات " + String(e));
        sync();
    }
    try { if (ca) ca.setDisableActions_(false); } catch (e) {}
    try { if (ca && ca.commit) ca.commit(); } catch (e) {}
}
function burstGlow(reason) {
    if (!halo || !boolPref("expandBurst")) return;
    const power = glowPower();
    const soft = boolPref("glow") ? 1 : 0;
    quickAnim(halo, "opacity", 0.34, soft * (0.04 + power * 0.10), 0.42, "burst", false);
    quickAnim(glowLayer, "opacity", 0.42, soft * (0.08 + power * 0.16), 0.42, "burstGlow", false);
    logOnce("burst-log", "ومضة الجزيرة سبب=" + reason);
}
function followIsland() {
    if (!shape || !hostView) return;
    if (followBusy) { followAgain = true; return; }
    followBusy = true;
    try {
        // الخطاف ينضرب مع كل تغيير إطار في الجزيرة. القراءة الرخيصة تمنع المشي الكامل على الشجرة.
        const rawKey = islandRawKey();
        // المشي على شجرة نافذة الجزيرة غالي. ما يصير إلا إذا تغير الإطار فعلاً، أو كل 30 ثانية تأكيد.
        if (rawKey && rawKey === lastRawFrame && Date.now() - lastWalkAt < 30000) return;
        const rect = islandRectNow();
        const key = rectKey(rect);
        lastRawFrame = rawKey;
        if (key === lastIslandKey) return;
        if (boolPref("diag")) logApertureChange();
        const thick = strokeWidth();
        fitHost(rect, thick);
        const g = ringGeom(rect, thick);
        const cg = ringPath(g);
        const ca = cls("CATransaction");
        try { if (ca && ca.begin) ca.begin(); } catch (e) {}
        try { if (ca) ca.setDisableActions_(true); } catch (e) {}
        // المسار ينزل فوراً بلا حركة، فالخط يمشي مع الجزيرة بنفس الإطار وما يتأخر وراها.
        applyRingGeometry(g, cg, thick, false);
        if (Math.abs(g.peri - ringPeri) > 0.6) applyRingDash(strPref("style", "ثعبان"), g.peri, numPref("snake", 36));
        if (percentLabel) {
            try { percentLabel.setFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]); } catch (e) {}
        }
        try { if (ca) ca.setDisableActions_(false); } catch (e) {}
        try { if (ca && ca.commit) ca.commit(); } catch (e) {}
        ringFrame = g.frame;
        ringRect = g.rect;
        ringPeri = g.peri;
        ringCenter = g.center;
        ringCG = cg;
        lastGeomKey = geomKey(g, thick);
        lastPathRect = g.host;
        decorStale = true;
        placeMark();
        const area = Number(rect[2]) * Number(rect[3]);
        if (lastArea > 0 && area > lastArea * 1.18) {
            burstGlow("كبرت");
            bounceRing();
        }
        lastArea = area;
        lastIslandKey = key;
        lastIslandRect = rect;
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
    lastBuildAt = Date.now();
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
function rebuild(reason) {
    // إعادة البناء لها سقف زمني. الحلقة كانت تنطفي وتشتغل إذا السبب ظل قائم.
    const now = Date.now();
    if (now - lastBuildAt < 20000) {
        logOnce("rebuild-" + reason, "تأجيل إعادة البناء: " + reason);
        return;
    }
    lastBuildAt = now;
    log("[" + NAME + "] أعيد البناء: سبب=" + reason);
    sync();
}
function armPoll() {
    if (stopPoll) return;
    stopPoll = every(POLL, function () {
        try {
        // المؤقت يكمل حتى لو التفعيل مطفي، عشان ترجع الحلقة إذا رجع الإعداد. كان يوقف نهائي.
        if (!userOn()) { removeRing(); return; }
        const want = shouldShow();
        const lost = overlayLost(passWindow);
        lostCount = lost ? lostCount + 1 : 0;
        // NetHUD يعيد النافذة إذا انخفضت أو إذا مشهدها راح. الشكل لحاله ما يكفي.
        if (want && !shape) rebuild("ما فيه حلقة");
        else if (want && lostCount >= 2) rebuild("النافذة ضاعت");
        if (!want && shape) { fadeHost(0); removeRing(); }
        if (want && shape && stateKey() !== lastState) { schedulePrefs(); }
        if (want && shape && prefsSnapshot() !== lastPrefs) schedulePrefs();
        if (want && shape) followIsland();
        if (want && shape && decorStale) ensureDecor();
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
                addAnim(glow, "opacity", 0.28, 0.95, 1.1, "lowPulse", true);
                addAnim(glowLayer, "opacity", 0.14, 0.6, 1.1, "lowPulseGlow", true);
                addAnim(shape, "opacity", 0.4, 1, 1.1, "lowPulseShape", true);
                logOnce("low", "بطارية منخفضة، النبض اشتغل");
            }
        } else if (lowPulseOn) {
            lowPulseOn = false;
            sync();
            return;
        }
        if (shape && boolPref("fullGlow") && levelNow >= 0.995) {
            const soft = boolPref("glow") ? 1 : 0;
            opacityOf(halo, soft * 0.2);
            opacityOf(glowLayer, soft * 0.28);
            logOnce("full", "الشحن مكتمل، التوهج اشتغل");
        }
        if (shape && strPref("style", "ثعبان") === "شحن") {
            try { shape.setStrokeEnd_(levelNow); } catch (e) {}
            setPercent(levelNow);
            lastLevel = levelNow;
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
