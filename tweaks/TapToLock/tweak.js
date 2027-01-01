// قفل بنقرتين
// Tap to Lock في مستودع jinsb المجتمعي على iOS 27.
// النقر ما يلغي اللمس. الأيقونات والدوك والأزرار ما تقفل.

const NAME = "قفل بنقرتين";
const POLL = 5;
const TARGET = "SBMenuBarManager";
const ACTION = "_handleMenuBarActivationTapGesture:";
const TAP = "er.taptolock";
const BUSY = ["SBIconView", "SBDockView", "UIControl"];

let stopPoll = null;
let switchOn = true;
let logged = false;
let target = null;
let tap = null;
let managerMiss = false;
let rootMiss = false;
let addMiss = false;
let lockMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function manager() {
    try { return cls("SBIconController").sharedInstance().iconManager(); }
    catch (e) {
        if (!managerMiss) {
            managerMiss = true;
            log("[" + NAME + "] ما لقيت SBIconController " + String(e));
        }
        return null;
    }
}
function empty(view, point) {
    let hit = null;
    try { hit = view.call("hitTest:withEvent:", point, null); } catch (e) { return false; }
    for (let i = 0; hit && i < 12; i++) {
        for (let n = 0; n < BUSY.length; n++) {
            try {
                if (cls(BUSY[n]) && hit.call("isKindOfClass:", cls(BUSY[n]))) return false;
            } catch (e) {}
        }
        try { hit = hit.superview(); } catch (e) { break; }
    }
    return true;
}
function install() {
    const icons = manager();
    if (!icons) return;
    let view = null;
    try { view = icons.rootFolderController().rootFolderView(); } catch (e) {
        if (!rootMiss) {
            rootMiss = true;
            log("[" + NAME + "] ما لقيت rootFolderView " + String(e));
        }
        return;
    }
    if (!view) return;
    if (!tap) {
        target = cls(TARGET).alloc();
        tap = cls("UITapGestureRecognizer").alloc().call("initWithTarget:action:", target, ACTION);
        tap.setName_(TAP);
        tap.setNumberOfTapsRequired_(2);
        tap.setCancelsTouchesInView_(false);
        tap.setDelaysTouchesEnded_(false);
        whenGone(tap, "setEnabled:", 0);
    }
    try { view.addGestureRecognizer_(tap); } catch (e) {
        if (!addMiss) {
            addMiss = true;
            log("[" + NAME + "] إضافة النقر " + String(e));
        }
    }
    try { tap.setEnabled_(live()); } catch (e) {}
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " نقرة=" + (tap ? "نعم" : "لا") + " عرض=SBRootFolderView سبب=" + (live() ? "طُبّق" : "التفعيل مطفي"));
    }
}
function arm() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
    stopPoll = every(POLL, function () {
        install();
        if (!live() && tap) { try { tap.setEnabled_(false); } catch (e) {} }
    });
}
function sync() {
    logged = false;
    if (!live()) {
        if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
        if (tap) { try { tap.setEnabled_(false); } catch (e) {} }
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    install();
    arm();
}

try {
    hook(TARGET, ACTION, function (self, orig, recognizer) {
        try {
            if (!recognizer || String(recognizer.name()) !== TAP) return orig(recognizer);
            if (!live()) return;
            const icons = manager();
            if (icons && icons.isEditing()) return;
            const view = recognizer.view();
            if (!empty(view, recognizer.locationInView_(view))) return;
            cls("UIApplication").sharedApplication().call("_simulateLockButtonPress");
            log("[" + NAME + "] قفل");
        } catch (e) {
            if (!lockMiss) {
                lockMiss = true;
                log("[" + NAME + "] قفل فشل " + String(e));
            }
        }
    });
} catch (e) { log("[" + NAME + "] hook غير موجود " + String(e)); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
