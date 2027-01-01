// إخفاء شريط الهوم
// SBHomeGrabberView.setHidden:forReason:withAnimationSettings: و CSHomeAffordanceView
// مجرّبان في تعديل No Home Bar على آيفون 17e مع iOS 27.0.1 و jinsb.
// السحب للأعلى مو جزء من الشريط ويبقى شغال.

const NAME = "إخفاء شريط الهوم";
const POLL = 5;
const REASON = "er.nohomebar";

let stopPoll = null;
let switchOn = true;
let logged = false;
let reasonMiss = false;
let viewsMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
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
function find(name) {
    try { return listOf(views(name)); } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views " + name + " " + String(e));
        }
        return [];
    }
}
function hideGrabber(bar, hide) {
    try {
        bar.call("setHidden:forReason:withAnimationSettings:", hide, REASON, null);
        return true;
    } catch (e) {
        if (!reasonMiss) {
            reasonMiss = true;
            log("[" + NAME + "] setHidden:forReason غير موجود " + String(e));
        }
        try { bar.setHidden_(hide); return true; } catch (e2) { return false; }
    }
}
function apply() {
    const hide = live();
    const bars = find("SBHomeGrabberView");
    // الشريط المخفي لازم يرجع إذا انطفي إخفاء القفل والحزمة بعدها شغالة.
    const locks = find("CSHomeAffordanceView");
    let hiddenBars = 0;
    let hiddenLocks = 0;
    for (let i = 0; i < bars.length; i++) {
        try { if (hideGrabber(bars[i], hide)) hiddenBars++; } catch (e) {}
    }
    for (let i = 0; i < locks.length; i++) {
        try { locks[i].setHidden_(hide && boolPref("hideLock")); hiddenLocks++; } catch (e) {}
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (hide ? "نعم" : "لا") + " أشرطة=" + bars.length + " مخفية=" + hiddenBars + " قفل=" + locks.length + " مخفي=" + hiddenLocks + " سبب=" + (hide ? "طُبّق" : "التفعيل مطفي") + (bars.length || locks.length ? "" : " ما لقيت SBHomeGrabberView"));
    }
}
function arm() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
    if (!live()) return;
    stopPoll = every(POLL, apply);
}
function sync() {
    logged = false;
    if (!live()) {
        if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
        apply();
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    apply();
    arm();
}

try {
    hook("SBHomeGrabberView", "didMoveToWindow", function (self, orig) {
        orig();
        try { if (live()) hideGrabber(self, true); } catch (e) {}
    });
} catch (e) { log("[" + NAME + "] hook didMoveToWindow غير موجود"); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
