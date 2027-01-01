// حلقة الجزيرة
// خط حول الجزيرة. الرسم من Core Animation. حركة واحدة فقط.
// ما فيه نبضة جافاسكربت لكل إطار. الطبقة ما تستقبل لمس.

const NAME = "حلقة الجزيرة";
const POLL = 2;
const HOST_H = 120;
const HOST_MAX = 280;
const GLOW_CAP = 3.5;

let hostView = null;
let shape = null;
let glow = null;
let track = null;
let percentLabel = null;
let passWindow = null;
let stopPoll = null;
let switchOn = true;
let batteryHeld = false;
let batteryWasOn = null;
let lastLevel = -1;
let logged = {};
let islandFrom = "";
let lastReport = "";
let islandView = null;
let lastIslandKey = "";
let hostH = HOST_H;
let islandHooks = false;
let followBusy = false;
let lastState = "";
let lastIslandRect = null;
let lastPathRect = null;
let lastArea = 0;
let wasCharging = false;
let lastPrefs = "";
let lastStyle = "";
let lastThick = 0;
let prefGen = 0;
let motionOn = false;

function logOnce(key, msg) {
    if (logged[key]) return;
    logged[key] = true;
    log("[" + NAME + "] " + msg);
}
function boolPref(key) {
    const v = pref(key);
    if (key === "expandBurst" && (v === undefined || v === null)) return true;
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
function live() { return userOn(); }
function lowPower() {
    try { return !!cls("NSProcessInfo").processInfo().isLowPowerModeEnabled(); }
    catch (e) { logOnce("power", String(e)); return false; }
}
function screenOff() {
    try {
        const back = cls("SBBacklightController");
        if (!back) return false;
        const inst = back.sharedInstance();
        if (inst && inst.call("respondsToSelector:", "screenIsOn")) return !inst.screenIsOn();
    } catch (e) { logOnce("screen", String(e)); }
    return false;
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
function charging() {
    holdBattery();
    try {
        const state = Number(cls("UIDevice").currentDevice().batteryState());
        return state === 2 || state === 3;
    } catch (e) { return false; }
}
function batteryLevel() {
    holdBattery();
    try {
        const level = Number(cls("UIDevice").currentDevice().batteryLevel());
        return level < 0 ? 0 : Math.min(1, level);
    } catch (e) { return 0; }
}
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
function findIslandView() {
    // نظام 1.2.0: الحاوية أولاً. ما نمشي على كل نافذة الجزيرة ولا نقدّم خريطة الكسب.
    const names = ["SBSystemApertureContainerView", "_SBSystemApertureMagiciansCurtainView", "_SBGainMapView"];
    for (let n = 0; n < names.length; n++) {
        let list = [];
        try { list = views(names[n]) || []; } catch (e) { logOnce("island-" + names[n], String(e)); }
        let best = null;
        let bestArea = 0;
        for (let i = 0; i < list.length; i++) {
            try {
                if (list[i].isHidden && list[i].isHidden()) continue;
                const f = list[i].frame();
                if (!usableIsland(f)) continue;
                const area = Number(f[2]) * Number(f[3]);
                if (area > bestArea) { bestArea = area; best = list[i]; islandFrom = names[n]; }
            } catch (e) {}
        }
        if (best) {
            logOnce("island-found", "لقيت الجزيرة من " + names[n]);
            return best;
        }
    }
    return null;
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
    islandView = findIslandView();
    if (islandView) return rectInHost(islandView);
    islandFrom = "مقاس الشاشة";
    logOnce("island-fallback", "ما لقيت عرض الجزيرة، استخدمت مقاس الشاشة");
    return fallbackRect();
}
function strokeWidth() {
    return Math.max(1.5, Math.min(14, numPref("thickness", 2.5)));
}
function glowPower() {
    return Math.max(0, Math.min(100, numPref("glowPower", 70))) / 100;
}
function glowWidth() {
    if (!boolPref("glow") || glowPower() <= 0) return 0;
    return Math.min(GLOW_CAP, 1.2 + glowPower() * 2.2);
}
function ringPathRect(island, thick) {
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
    const bottom = island[1] + island[3] + thick + GLOW_CAP + 10;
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
    if (boolPref("stateColors")) {
        if (inCall()) return palette("مكالمة");
        if (charging()) return chargePalette();
        if (musicOn()) return palette("موسيقى");
    }
    return palette(strPref("color", "أبيض"));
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
    if (!win) return true;
    try { if (win.isHidden()) return true; } catch (e) { return true; }
    try {
        const scene = win.windowScene();
        if (!scene) return true;
        if (Number(scene.activationState()) === -1) return true;
    } catch (e) {}
    return false;
}
function islandHidden() {
    if (!islandView) return false;
    try { return !!islandView.isHidden(); } catch (e) { return false; }
}
function motionAllowed() {
    return !!(shape && shouldShow() && !lowPower() && !screenOff() && !islandHidden() && passWindow && !overlayLost(passWindow));
}
function stopWatch() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
}
function schedulePrefs() {
    const gen = ++prefGen;
    after(0.05, function () {
        if (gen !== prefGen) return;
        if (!live()) { stopWatch(); removeRing(); reportVisible("التفعيل مطفي"); return; }
        armPoll();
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
    try { hostView.setAlpha_(to); } catch (e) {}
}
function removeRing() {
    pauseMotion();
    dropLayer(shape);
    dropLayer(glow);
    dropLayer(track);
    shape = null;
    glow = null;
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
    lastIslandKey = "";
    lastIslandRect = null;
    lastPathRect = null;
    lastState = "";
    lastArea = 0;
    wasCharging = false;
    hostH = HOST_H;
    motionOn = false;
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
    const scene = foregroundScene();
    const Window = cls("UIWindow");
    passWindow = scene ? Window.alloc().initWithWindowScene_(scene) : Window.alloc().initWithFrame_([0, 0, s.w, hostH]);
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
function paintLayer(layer, raster) {
    try { layer.setContentsScale_(screenScale()); } catch (e) {}
    try { layer.setRasterizationScale_(screenScale()); } catch (e) {}
    try { layer.setShouldRasterize_(!!raster); } catch (e) {}
    try { layer.setAllowsEdgeAntialiasing_(true); } catch (e) {}
}
function stadiumLength(frame) {
    return 2 * Math.max(0, frame[2] - frame[3]) + Math.PI * frame[3];
}
function makeStroke(path, width, color, raster) {
    const layer = cls("CAShapeLayer").alloc().init();
    paintLayer(layer, raster);
    try { layer.setFrame_([0, 0, screen().w, hostH]); } catch (e) {}
    layer.setPath_(path.CGPath());
    layer.setFillColor_(clearColor().CGColor());
    layer.setStrokeColor_(color.CGColor());
    layer.setLineWidth_(width);
    layer.setLineCap_("round");
    try { layer.setLineJoin_("round"); } catch (e) {}
    try { layer.setShadowPath_(path.CGPath()); } catch (e) {}
    try { layer.setShadowOpacity_(0); } catch (e) {}
    try { layer.setShadowRadius_(0); } catch (e) {}
    try { layer.setShadowOffset_([0, 0]); } catch (e) {}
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
function setPercent(level) {
    if (!percentLabel) return;
    try { percentLabel.setText_(String(Math.round(level * 100)) + "%"); } catch (e) {}
}
function fitHost(island, thick) {
    const next = neededHost(island, thick);
    if (next === hostH || !hostView || !passWindow) { hostH = next; return; }
    hostH = next;
    const s = screen();
    try { hostView.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
    try { passWindow.setFrame_([0, 0, s.w, hostH]); } catch (e) {}
}
function pauseMotion() {
    if (shape) {
        try { shape.removeAllAnimations(); } catch (e) {}
    }
    motionOn = false;
}
function startMotion() {
    if (!shape || motionOn || !motionAllowed()) return;
    const style = strPref("style", "ثعبان");
    const frame = lastPathRect || [0, 0, 126, 37];
    const peri = stadiumLength(frame);
    const duration = orbitDuration();
    try {
        if (style === "نبض" || style === "تنفس" || style === "نبض قلب" || style === "موجة" || style === "قوس متحرك") {
            addAnim(shape, "opacity", 0.45, 1, Math.max(0.8, 2.1 / Math.max(0.4, numPref("speed", 1))), "pulse", true);
        } else if (style === "شحن") {
            return;
        } else {
            addAnim(shape, "lineDashPhase", 0, peri, duration, "orbit", false);
        }
        motionOn = true;
    } catch (e) { logOnce("motion", String(e)); }
}
function syncMotion() {
    if (motionAllowed()) startMotion();
    else pauseMotion();
}
function applyDash(style, frame) {
    const peri = stadiumLength(frame);
    const snake = Math.max(12, Math.min(peri * 0.42, numPref("snake", 36)));
    try {
        if (style === "نقاط") shape.setLineDashPattern_([0.1, 9]);
        else if (style === "نبض" || style === "شحن" || style === "تنفس" || style === "نبض قلب" || style === "قوس متحرك") shape.setLineDashPattern_(null);
        else if (style === "مذنب مزدوج") shape.setLineDashPattern_([Math.max(16, peri * 0.22), Math.max(18, peri / 2 - peri * 0.22)]);
        else if (style === "موجة") shape.setLineDashPattern_([Math.max(10, peri * 0.18), Math.max(16, peri * 0.12)]);
        else shape.setLineDashPattern_([snake, Math.max(24, peri - snake)]);
    } catch (e) {}
}
function buildRing() {
    const rect = islandRect();
    const thick = strokeWidth();
    fitHost(rect, thick);
    const frame = ringPathRect(rect, thick);
    const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, Math.max(1, frame[3] / 2));
    const style = strPref("style", "ثعبان");
    const pal = activePalette();
    lastStyle = style;
    lastThick = thick;
    lastPrefs = prefsSnapshot();
    lastIslandKey = rect.map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
    lastIslandRect = rect;
    lastPathRect = frame;
    lastState = stateKey();
    lastArea = Number(rect[2]) * Number(rect[3]);

    const halo = glowWidth();
    if (halo > 0) {
        glow = makeStroke(path, thick + halo, pal.glow, true);
        try { glow.setOpacity_(0.28 + glowPower() * 0.22); } catch (e) {}
        hostView.layer().addSublayer_(glow);
    }

    if (style === "شحن") {
        track = makeStroke(path, thick, rgba(1, 1, 1, 0.16), true);
        hostView.layer().addSublayer_(track);
    }

    shape = makeStroke(path, thick, pal.core, false);
    applyDash(style, frame);
    if (style === "شحن") {
        lastLevel = batteryLevel();
        shape.setStrokeEnd_(lastLevel);
        try {
            percentLabel = cls("UILabel").alloc().initWithFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]);
            percentLabel.setTextAlignment_(1);
            percentLabel.setTextColor_(rgba(1, 1, 1, 0.92));
            try { percentLabel.setFont_(cls("UIFont").systemFontOfSize_(11)); } catch (e) {}
            setPercent(lastLevel);
            hostView.addSubview_(percentLabel);
        } catch (e) { logOnce("percent", String(e)); }
    }
    hostView.layer().addSublayer_(shape);
    motionOn = false;
    syncMotion();
}
function prefsSnapshot() {
    return [
        strPref("color", "أبيض"), strPref("style", "ثعبان"), strPref("when", "دائماً"),
        strokeWidth(), numPref("speed", 1), numPref("snake", 36), glowPower(),
        boolPref("glow"), boolPref("stateColors"), boolPref("expandBurst")
    ].join("|");
}
function paintPalette(pal) {
    try { if (shape) shape.setStrokeColor_(pal.core.CGColor()); } catch (e) {}
    try { if (glow) glow.setStrokeColor_(pal.glow.CGColor()); } catch (e) {}
}
function applyLivePrefs() {
    const started = Date.now();
    if (!shape || !hostView) { sync(); return; }
    const style = strPref("style", "ثعبان");
    if (style !== lastStyle) { sync(); return; }
    const ca = cls("CATransaction");
    try { if (ca && ca.begin) ca.begin(); } catch (e) {}
    try { if (ca) ca.setDisableActions_(true); } catch (e) {}
    try {
        const thick = strokeWidth();
        const pal = activePalette();
        if (thick !== lastThick) {
            const rect = lastIslandRect || islandRect();
            fitHost(rect, thick);
            const frame = ringPathRect(rect, thick);
            const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, Math.max(1, frame[3] / 2));
            const cg = path.CGPath();
            const layers = [shape, glow, track];
            for (let i = 0; i < layers.length; i++) {
                if (!layers[i]) continue;
                try { layers[i].setPath_(cg); } catch (e) {}
                try { layers[i].setShadowPath_(cg); } catch (e) {}
            }
            lastPathRect = frame;
            lastThick = thick;
            applyDash(style, frame);
        }
        try { shape.setLineWidth_(thick); } catch (e) {}
        const halo = glowWidth();
        if (glow) {
            try { glow.setLineWidth_(thick + halo); } catch (e) {}
            try { glow.setOpacity_(halo > 0 ? 0.28 + glowPower() * 0.22 : 0); } catch (e) {}
            try { glow.setHidden_(halo <= 0); } catch (e) {}
        }
        paintPalette(pal);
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
    if (!glow || !boolPref("expandBurst") || !motionAllowed()) return;
    try {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("opacity");
        anim.setFromValue_(0.7);
        anim.setToValue_(0.28 + glowPower() * 0.22);
        anim.setDuration_(0.28);
        anim.setRepeatCount_(1);
        anim.setRemovedOnCompletion_(true);
        glow.addAnimation_forKey_(anim, "burst");
    } catch (e) { logOnce("burst", "الومضة " + String(e)); }
    logOnce("burst-log", "ومضة الجزيرة سبب=" + reason);
}
function followIsland() {
    if (followBusy || !shape || !hostView) return;
    followBusy = true;
    try {
        const rect = islandRect();
        const key = rect.map(function (n) { return Math.round(Number(n) * 2) / 2; }).join(",");
        if (key === lastIslandKey) { followBusy = false; syncMotion(); return; }
        log("[" + NAME + "] جزيرة تغيرت " + (islandFrom || "") + "=" + JSON.stringify(rect));
        const thick = strokeWidth();
        fitHost(rect, thick);
        const frame = ringPathRect(rect, thick);
        const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, Math.max(1, frame[3] / 2));
        const cg = path.CGPath();
        const layers = [shape, glow, track];
        const hostFrame = [0, 0, screen().w, hostH];
        for (let i = 0; i < layers.length; i++) {
            if (!layers[i]) continue;
            try { layers[i].setFrame_(hostFrame); } catch (e) {}
            try { layers[i].setPath_(cg); } catch (e) {}
            try { layers[i].setShadowPath_(cg); } catch (e) {}
        }
        applyDash(strPref("style", "ثعبان"), frame);
        if (percentLabel) {
            try { percentLabel.setFrame_([rect[0] - 8, Math.min(hostH - 18, rect[1] + rect[3] + 6), rect[2] + 16, 16]); } catch (e) {}
        }
        const area = Number(rect[2]) * Number(rect[3]);
        if (lastArea > 0 && area > lastArea * 1.18) burstGlow("كبرت");
        lastArea = area;
        lastIslandKey = key;
        lastIslandRect = rect;
        lastPathRect = frame;
        motionOn = false;
        syncMotion();
        logOnce("follow", "الحلقة تبعت إطار الجزيرة");
    } catch (e) { logOnce("follow-miss", "متابعة الجزيرة " + String(e)); }
    followBusy = false;
}
function installIslandHooks() {
    if (islandHooks) return;
    islandHooks = true;
    const names = ["SBSystemApertureContainerView", "_SBSystemApertureMagiciansCurtainView"];
    const sels = ["setFrame:", "layoutSubviews"];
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
            if (!userOn()) { stopWatch(); removeRing(); return; }
            if (!shape) { stopWatch(); return; }
            const want = shouldShow();
            const lost = overlayLost(passWindow);
            if (want && (!shape || lost)) sync();
            if (!want && shape) { fadeHost(0); removeRing(); return; }
            if (want && !shape) { sync(); return; }
            if (want && shape && stateKey() !== lastState) applyLivePrefs();
            if (want && shape && prefsSnapshot() !== lastPrefs) applyLivePrefs();
            if (want && shape) followIsland();
            syncMotion();
            const levelNow = batteryLevel();
            const chargingNow = charging();
            if (shape && chargingNow && !wasCharging) burstGlow("شحن");
            wasCharging = chargingNow;
            if (shape && boolPref("lowPulse") && !chargingNow && levelNow > 0 && levelNow < 0.2) {
                logOnce("low", "بطارية منخفضة، النبض اشتغل");
            }
            if (shape && boolPref("fullGlow") && levelNow >= 0.995 && glow) {
                try { glow.setOpacity_(0.62); } catch (e) {}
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

log("[" + NAME + "] توهج الإشعار مطفي: طريقة البنر غير موجودة في iOS 27");

onPrefs(function () {
    if (!live()) { prefGen++; stopWatch(); removeRing(); reportVisible("التفعيل مطفي"); return; }
    schedulePrefs();
});
onSwitch(function (on) {
    switchOn = !!on;
    if (!switchOn) { prefGen++; stopWatch(); removeRing(); reportVisible("مفتاح الحزمة مطفي"); }
    else { sync(); if (live()) armPoll(); }
});
installIslandHooks();
sync();
if (live()) armPoll();
else stopWatch();
probeMedia();
log("[" + NAME + "] جاهز");
