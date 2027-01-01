// حلقة الجزيرة
// خط واحد يدور حول الجزيرة. الحركة من Core Animation، مو من نبضة جافاسكربت لكل إطار.
// الطبقة ما تستقبل لمس. التفعيل مطفي من البداية.

const NAME = "حلقة الجزيرة";
const POLL = 5;

let hostView = null;
let shape = null;
let glow = null;
let passWindow = null;
let stopPoll = null;
let sessionArmed = false;
let switchOn = true;
let batteryHeld = false;
let batteryWasOn = null;
let notifyUntil = 0;
let logged = {};

function logOnce(key, msg) {
    if (logged[key]) return;
    logged[key] = true;
    log("[" + NAME + "] " + msg);
}
function boolPref(key) { return pref(key) === true; }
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
    if (!userOn()) return false;
    if (boolPref("resumeAfterInject")) return true;
    return sessionArmed;
}
function lowPower() {
    try { return !!cls("NSProcessInfo").processInfo().isLowPowerModeEnabled(); }
    catch (e) { logOnce("power", String(e)); return false; }
}
function locked() {
    try {
        const list = views("CSCoverSheetView") || [];
        for (let i = 0; i < list.length; i++) {
            let hidden = false;
            try { hidden = !!list[i].isHidden(); } catch (e) { hidden = false; }
            if (!hidden) return true;
        }
        return false;
    } catch (e) { return false; }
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
function musicOn() {
    try { return !!cls("SBMediaController").sharedInstance().isPlaying(); }
    catch (e) { logOnce("media", String(e)); return false; }
}
function screen() {
    return { w: Number(device.width) || 390, h: Number(device.height) || 844 };
}
function islandRect() {
    const names = ["_SBSystemApertureMagiciansCurtainView", "_SBGainMapView"];
    for (let n = 0; n < names.length; n++) {
        let list = [];
        try { list = views(names[n]) || []; } catch (e) { logOnce("island-" + names[n], String(e)); }
        for (let i = 0; i < list.length; i++) {
            try {
                const f = list[i].frame();
                if (f && f[2] > 90 && f[2] < 180 && f[3] > 28 && f[3] < 52 && f[1] < 40) return f;
            } catch (e) {}
        }
    }
    const s = screen();
    if (s.w === 420 && s.h === 912) return [147.33, 20, 125.33, 36.67];
    if (s.w >= 428) return [(s.w - 126) / 2, 11, 126, 37];
    if (s.h >= 812) return [(s.w - 126) / 2, 11, 126, 37];
    return [(s.w - 126) / 2, 8, 126, 32];
}
function colorFor(name) {
    if (name === "ذهبي") return cls("UIColor").colorWithRed_green_blue_alpha_(0.95, 0.78, 0.28, 1);
    if (name === "أخضر") return cls("UIColor").colorWithRed_green_blue_alpha_(0.25, 0.82, 0.45, 1);
    if (name === "قوس") return cls("UIColor").colorWithRed_green_blue_alpha_(0.45, 0.72, 1, 1);
    return cls("UIColor").colorWithRed_green_blue_alpha_(1, 1, 1, 0.95);
}
function shouldShow() {
    if (!live()) return false;
    if (lowPower()) return false;
    if (locked()) return false;
    const when = strPref("when", "دائماً");
    if (when === "شحن") return charging();
    if (when === "موسيقى") return musicOn();
    return true;
}
function stopWatch() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
}
function removeRing() {
    if (shape) {
        try { shape.removeAllAnimations(); } catch (e) {}
        try { shape.removeFromSuperlayer(); } catch (e) {}
        shape = null;
    }
    if (glow) {
        try { glow.removeFromSuperlayer(); } catch (e) {}
        glow = null;
    }
    if (hostView) {
        try { hostView.setHidden_(true); hostView.removeFromSuperview(); } catch (e) {}
        hostView = null;
    }
    if (passWindow) {
        try { passWindow.setHidden_(true); } catch (e) {}
        passWindow = null;
    }
    releaseBattery();
}
function homeWindow() {
    const names = ["SBHomeScreenWindow", "SBCoverSheetWindow"];
    for (let i = 0; i < names.length; i++) {
        try {
            const list = views(names[i]) || [];
            if (list.length) return list[0];
        } catch (e) { logOnce("win-" + names[i], String(e)); }
    }
    return null;
}
function attachHost() {
    const s = screen();
    const home = homeWindow();
    hostView = cls("UIView").alloc().initWithFrame_([0, 0, s.w, 80]);
    hostView.setUserInteractionEnabled_(false);
    hostView.setBackgroundColor_(cls("UIColor").clearColor());
    if (home) {
        home.addSubview_(hostView);
        whenGone(hostView, "setHidden:", 1);
        return;
    }
    const Window = cls("SBFTouchPassThroughWindow") || cls("UIWindow");
    passWindow = Window.alloc().initWithFrame_([0, 0, s.w, s.h]);
    passWindow.call("setWindowLevel:", 10);
    passWindow.setBackgroundColor_(cls("UIColor").clearColor());
    passWindow.setHidden_(false);
    passWindow.addSubview_(hostView);
    whenGone(passWindow, "setHidden:", 1);
    whenGone(hostView, "setHidden:", 1);
}
function buildRing() {
    const rect = islandRect();
    const pad = 3;
    const frame = [rect[0] - pad, rect[1] - pad, rect[2] + pad * 2, rect[3] + pad * 2];
    const path = cls("UIBezierPath").bezierPathWithRoundedRect_cornerRadius_(frame, frame[3] / 2);
    shape = cls("CAShapeLayer").alloc().init();
    shape.setPath_(path.CGPath());
    shape.setFillColor_(cls("UIColor").clearColor().CGColor());
    shape.setStrokeColor_(colorFor(strPref("color", "أبيض")).CGColor());
    const thick = Math.max(1.5, Math.min(6, numPref("thickness", 2.5)));
    shape.setLineWidth_(thick);
    shape.setLineCap_("round");
    const style = strPref("style", "ثعبان");
    const snake = Math.max(12, Math.min(80, numPref("snake", 28)));
    if (style === "نقاط") shape.setLineDashPattern_([2, 8]);
    else if (style === "نبض") shape.setLineDashPattern_(null);
    else shape.setLineDashPattern_([snake, 46]);
    if (style === "شحن") {
        shape.setStrokeEnd_(batteryLevel());
        shape.setLineDashPattern_(null);
    }
    if (boolPref("glow")) {
        shape.setShadowOpacity_(0.9);
        shape.setShadowRadius_(4);
        shape.setShadowOffset_([0, 0]);
    }
    hostView.layer().addSublayer_(shape);
    if (style !== "شحن" && style !== "نبض") {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("lineDashPhase");
        anim.setFromValue_(0);
        anim.setToValue_(snake + 46);
        anim.setDuration_(Math.max(0.6, 4 / Math.max(0.4, numPref("speed", 1))));
        anim.setRepeatCount_(1e20);
        anim.setRemovedOnCompletion_(false);
        shape.addAnimation_forKey_(anim, "orbit");
    } else if (style === "نبض") {
        const anim = cls("CABasicAnimation").animationWithKeyPath_("opacity");
        anim.setFromValue_(0.35);
        anim.setToValue_(1);
        anim.setDuration_(Math.max(0.6, 2 / Math.max(0.4, numPref("speed", 1))));
        anim.setAutoreverses_(true);
        anim.setRepeatCount_(1e20);
        anim.setRemovedOnCompletion_(false);
        shape.addAnimation_forKey_(anim, "pulse");
    }
}
function sync() {
    removeRing();
    if (!shouldShow()) return;
    try {
        attachHost();
        buildRing();
    } catch (e) {
        logOnce("build", String(e));
        removeRing();
    }
}
function armPoll() {
    if (stopPoll) return;
    stopPoll = every(POLL, function () {
        if (!userOn()) { stopWatch(); removeRing(); return; }
        const want = shouldShow();
        if (want && !shape) sync();
        if (!want && shape) removeRing();
        if (shape && strPref("style", "ثعبان") === "شحن") {
            try { shape.setStrokeEnd_(batteryLevel()); } catch (e) {}
        }
        if (shape && notifyUntil && Date.now() > notifyUntil) {
            notifyUntil = 0;
            try { shape.setShadowOpacity_(boolPref("glow") ? 0.9 : 0); } catch (e) {}
        }
    });
}

try {
    hook("SBNotificationBannerDestination", "postNotificationRequest:forCoalescedNotification:", function (self, orig, request, coalesced) {
        if (shape && boolPref("notifyGlow") && live()) {
            notifyUntil = Date.now() + 1600;
            try {
                shape.setShadowOpacity_(1);
                shape.setShadowRadius_(6);
            } catch (e) { logOnce("notify", String(e)); }
        }
        return orig(request, coalesced);
    });
} catch (e) { logOnce("banner", String(e)); }

onPrefs(function () {
    const en = boolPref("enabled");
    if (en && !panicOn()) sessionArmed = true;
    if (!en || panicOn()) sessionArmed = false;
    sync();
    if (live()) armPoll();
    else { stopWatch(); removeRing(); }
});
onSwitch(function (on) {
    switchOn = !!on;
    if (!switchOn) { sessionArmed = false; stopWatch(); removeRing(); }
    else sync();
});
if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
sync();
if (live()) armPoll();
else stopWatch();
log("[" + NAME + "] جاهز");
