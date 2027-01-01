// سرعة الشبكة
// traffic() في jinsb 2.4.0 يرجع البايتات المستلمة والمرسلة. الفرق كل 3 ثواني يعطي السرعة.
// النافذة مثل NetHUD: مشهد الواجهة، جذر نافذة، مستوى عال، اللمس مطفي.
// بعد القفل النافذة تقدر تفقد مشهدها. الفحص يعيد البناء مثل نسبة البطارية.

const NAME = "سرعة الشبكة";
const POLL = 3;

let win = null;
let label = null;
let stopPoll = null;
let switchOn = true;
let last = null;
let logged = false;
let rooted = false;
let sceneFound = false;
let windowMiss = false;
let missingWindow = false;
let rootMiss = false;
let rebuildMiss = false;
let pairMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function fmt(bps) {
    if (bps < 1024) return Math.round(bps) + " بايت/ث";
    if (bps < 1048576) return (bps / 1024).toFixed(1) + " ك.ب/ث";
    return (bps / 1048576).toFixed(2) + " م.ب/ث";
}
function scene() {
    try {
        const scenes = cls("UIApplication").sharedApplication().connectedScenes();
        const list = scenes && scenes.allObjects ? scenes.allObjects() : [];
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
    } catch (e) { return null; }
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
    last = null;
    rooted = false;
    sceneFound = false;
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
    win = host ? Window.alloc().initWithWindowScene_(host) : Window.alloc().initWithFrame_([0, 0, w, 80]);
    win.setFrame_([0, 0, w, 78]);
    win.call("setWindowLevel:", 100000000);
    win.setUserInteractionEnabled_(false);
    win.setBackgroundColor_(cls("UIColor").clearColor());
    label = cls("UILabel").alloc().initWithFrame_([0, 58, w, 16]);
    label.setTextAlignment_(1);
    label.setTextColor_(cls("UIColor").colorWithRed_green_blue_alpha_(1, 1, 1, 0.92));
    try { label.setFont_(cls("UIFont").systemFontOfSize_(11)); } catch (e) {}
    label.setUserInteractionEnabled_(false);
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
    let pair = null;
    try { pair = traffic(); } catch (e) {
        if (!logged) {
            logged = true;
            log("[" + NAME + "] تفعيل=نعم traffic غير موجودة مشهد=" + (sceneFound ? "نعم" : "لا") + " سبب=" + String(e));
        }
        try { label.setText_("traffic غير متاحة"); } catch (e2) {}
        return;
    }
    if (!pair || pair.length < 2) {
        if (!pairMiss) {
            pairMiss = true;
            log("[" + NAME + "] traffic رجع قيمة ناقصة سبب=ما قدرت أحسب السرعة");
        }
        return;
    }
    const now = Date.now();
    const got = Number(pair[0]) || 0;
    const sent = Number(pair[1]) || 0;
    let down = 0;
    let up = 0;
    if (last) {
        const dt = Math.max(0.5, (now - last.t) / 1000);
        down = Math.max(0, got - last.got) / dt;
        up = Math.max(0, sent - last.sent) / dt;
    }
    last = { t: now, got: got, sent: sent };
    const text = "↓ " + fmt(down) + "   ↑ " + fmt(up);
    try { label.setText_(text); } catch (e) {}
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=نعم traffic=نعم مشهد=" + (sceneFound ? "نعم" : "لا") + " جذر=" + (rooted ? "نعم" : "لا") + " نافذة=UIWindow مستوى=100000000 سبب=ظاهرة نص=" + text);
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
