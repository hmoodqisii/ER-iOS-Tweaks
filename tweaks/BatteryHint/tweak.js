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
    } catch (e) { log("[" + NAME + "] بطارية " + String(e)); }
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
    try { level = Number(cls("UIDevice").currentDevice().batteryLevel()); } catch (e) {}
    try { state = Number(cls("UIDevice").currentDevice().batteryState()); } catch (e) {}
    if (level < 0) level = 0;
    return { pct: Math.round(Math.min(1, level) * 100), charging: state === 2 || state === 3 };
}
function scene() {
    try {
        const scenes = cls("UIApplication").sharedApplication().connectedScenes();
        const list = scenes && scenes.allObjects ? scenes.allObjects() : [];
        return list.length ? list[0] : null;
    } catch (e) { return null; }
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
    const Window = cls("UIWindow");
    if (!Window) { log("[" + NAME + "] ما لقيت UIWindow"); return; }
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
    win.addSubview_(label);
    win.setHidden_(false);
    whenGone(win, "setHidden:", 1);
}
function tick() {
    if (!live()) { hide(); return; }
    try { show(); } catch (e) {
        log("[" + NAME + "] نافذة " + String(e));
        hide();
        return;
    }
    if (!win || !label) return;
    const info = reading();
    const text = info.pct + "%" + (info.charging ? " +" : "");
    if (text !== lastText) {
        lastText = text;
        try { label.setText_(text); } catch (e) {}
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] نسبة=" + info.pct + " شحن=" + (info.charging ? "نعم" : "لا") + " واط=غير مقروء نافذة=UIWindow");
    }
}
function sync() {
    hide();
    logged = false;
    if (!live()) {
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    tick();
    stopPoll = every(POLL, tick);
}

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
