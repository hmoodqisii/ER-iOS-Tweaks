// نسبة البطارية
// UIDevice.batteryLevel و batteryState مقروءان. الواط ووقت الامتلاء ليسا في جسر jinsb.

const NAME = "نسبة البطارية";
const POLL = 5;

let win = null;
let label = null;
let stopPoll = null;
let switchOn = true;
let batteryHeld = false;
let batteryWasOn = null;
let logged = false;
let lastText = "";
let rooted = false;
let sceneFound = false;
let batteryMiss = false;
let windowMiss = false;
let missingWindow = false;
let rootMiss = false;
let rebuildMiss = false;
let levelMiss = false;
let stateMiss = false;
let textMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function holdBattery() {
    if (batteryHeld) return;
    try {
        const dev = cls("UIDevice").currentDevice();
        try { batteryWasOn = !!dev.isBatteryMonitoringEnabled(); } catch (e) { batteryWasOn = null; }
        dev.setBatteryMonitoringEnabled_(true);
        batteryHeld = true;
    } catch (e) {
        if (!batteryMiss) {
            batteryMiss = true;
            log("[" + NAME + "] بطارية " + String(e));
        }
    }
}
function releaseBattery() {
    if (!batteryHeld) return;
    try {
        if (batteryWasOn === false) cls("UIDevice").currentDevice().setBatteryMonitoringEnabled_(false);
    } catch (e) {}
    batteryHeld = false;
    batteryWasOn = null;
}
function reading() {
    holdBattery();
    let level = 0;
    let state = 0;
    try { level = Number(cls("UIDevice").currentDevice().batteryLevel()); } catch (e) {
        if (!levelMiss) {
            levelMiss = true;
            log("[" + NAME + "] قراءة النسبة " + String(e));
        }
    }
    try { state = Number(cls("UIDevice").currentDevice().batteryState()); } catch (e) {
        if (!stateMiss) {
            stateMiss = true;
            log("[" + NAME + "] قراءة الشحن " + String(e));
        }
    }
    if (level < 0) level = 0;
    return { pct: Math.round(Math.min(1, level) * 100), charging: state === 2 || state === 3 };
}
function sceneList() {
    try {
        const scenes = cls("UIApplication").sharedApplication().connectedScenes();
        if (!scenes) return [];
        if (typeof scenes.allObjects === "function") return scenes.allObjects() || [];
        if (scenes.length) return scenes;
    } catch (e) {}
    return [];
}
function scene() {
    const list = sceneList();
    let best = null;
    let score = -1;
    for (let i = 0; i < list.length; i++) {
        let n = 0;
        try { if (Number(list[i].activationState()) === 0) n += 1; } catch (e) {}
        try { if (String(list[i].session().role() || "").indexOf("Application") !== -1) n += 2; } catch (e) {}
        try {
            if (!list[i].call("isKindOfClass:", cls("UIWindowScene"))) continue;
        } catch (e) {}
        if (n > score) { score = n; best = list[i]; }
    }
    return best;
}
function overlayLost(window) {
    if (!window) return true;
    try { if (window.isHidden()) return true; } catch (e) { return true; }
    try {
        const host = window.windowScene();
        if (!host) return true;
        if (Number(host.activationState()) === -1) return true;
    } catch (e) {}
    return false;
}
function hide() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
    if (win) { try { win.setHidden_(true); } catch (e) {} }
    win = null;
    label = null;
    lastText = "";
    releaseBattery();
}
function show() {
    if (win) return;
    const w = Number(device.width) || 420;
    const host = scene();
    sceneFound = !!host;
    const Window = cls("UIWindow");
    if (!Window) {
        if (!missingWindow) {
            missingWindow = true;
            log("[" + NAME + "] ما لقيت UIWindow سبب=النافذة ما انبنت");
        }
        return;
    }
    win = host ? Window.alloc().initWithWindowScene_(host) : Window.alloc().initWithFrame_([0, 0, w, 40]);
    win.setFrame_([w - 78, 16, 70, 18]);
    win.call("setWindowLevel:", 100000000);
    win.setUserInteractionEnabled_(false);
    win.setBackgroundColor_(cls("UIColor").clearColor());
    label = cls("UILabel").alloc().initWithFrame_([0, 0, 70, 18]);
    label.setTextAlignment_(2);
    label.setTextColor_(cls("UIColor").colorWithRed_green_blue_alpha_(1, 1, 1, 0.95));
    try { label.setFont_(cls("UIFont").systemFontOfSize_(12)); } catch (e) {}
    label.setUserInteractionEnabled_(false);
    // NetHUD يحط النص داخل rootViewController. النافذة بلا جذر ما تعرض على iOS الحديث.
    try {
        const controller = cls("UIViewController").alloc().init();
        controller.view().setBackgroundColor_(cls("UIColor").clearColor());
        controller.view().setUserInteractionEnabled_(false);
        win.setRootViewController_(controller);
        controller.view().addSubview_(label);
        rooted = true;
    } catch (e) {
        rooted = false;
        if (!rootMiss) {
            rootMiss = true;
            log("[" + NAME + "] جذر النافذة " + String(e));
        }
        win.addSubview_(label);
    }
    win.setHidden_(false);
    whenGone(win, "setHidden:", 1);
}
function tick() {
    if (!live()) { hide(); return; }
    try { show(); } catch (e) {
        if (!windowMiss) {
            windowMiss = true;
            log("[" + NAME + "] نافذة " + String(e));
        }
        // الخطأ المؤقت ما يوقف المؤقت. النبضة الجاية تعيد المحاولة.
        if (win) { try { win.setHidden_(true); } catch (e2) {} }
        win = null;
        label = null;
        return;
    }
    try {
        if (overlayLost(win)) {
            if (win) { try { win.setHidden_(true); } catch (e) {} }
            win = null;
            label = null;
            show();
        }
    } catch (e) {
        if (!rebuildMiss) {
            rebuildMiss = true;
            log("[" + NAME + "] إعادة النافذة " + String(e));
        }
    }
    if (!win || !label) return;
    const info = reading();
    const text = info.pct + "%" + (info.charging ? " +" : "");
    if (text !== lastText) {
        try {
            label.setText_(text);
            lastText = text;
        } catch (e) {
            if (!textMiss) {
                textMiss = true;
                log("[" + NAME + "] كتابة النسبة " + String(e));
            }
        }
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=نعم نسبة=" + info.pct + " شحن=" + (info.charging ? "نعم" : "لا") + " واط=غير مقروء مشهد=" + (sceneFound ? "نعم" : "لا") + " جذر=" + (rooted ? "نعم" : "لا") + " نافذة=UIWindow سبب=ظاهرة");
    }
}
function sync() {
    hide();
    logged = false;
    if (!live()) {
        log("[" + NAME + "] تفعيل=لا ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    tick();
    stopPoll = every(POLL, tick);
}

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
