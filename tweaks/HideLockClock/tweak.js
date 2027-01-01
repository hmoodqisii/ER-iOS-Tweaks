// إخفاء ساعة القفل
// CleanLock على iOS 27.0.1 يخفي الوقت والتاريخ عبر SBFLockScreenDateView.setTimeAlpha:subtitleAlpha:
// النظام يرجع الشفافية عند تغيّر شاشة القفل، لذلك الخطاف يثبّت الإخفاء والتحديث كل 5 ثواني.

const NAME = "إخفاء ساعة القفل";
const POLL = 5;
const CLOCK = "SBFLockScreenDateView";

let stopPoll = null;
let switchOn = true;
let logged = false;
let alphaMiss = false;
let viewsMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function onPref(key) {
    const v = pref(key);
    if (v === undefined || v === null) return true;
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function hideTime() { return live() && onPref("hideTime"); }
function hideDate() { return live() && onPref("hideDate"); }
function listOf(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
        const n = Number(value.count());
        const out = [];
        for (let i = 0; i < n && i < 16; i++) out.push(value.objectAtIndex_(i));
        return out;
    } catch (e) { return []; }
}
function clocks() {
    try { return listOf(views(CLOCK)); } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views " + String(e));
        }
        return [];
    }
}
function apply() {
    const time = hideTime() ? 0 : 1;
    const date = hideDate() ? 0 : 1;
    const list = clocks();
    let n = 0;
    for (let i = 0; i < list.length; i++) {
        try {
            list[i].call("setTimeAlpha:subtitleAlpha:", time, date);
            list[i].call("_updateLabelAlpha");
            n++;
        } catch (e) {
            if (!alphaMiss) {
                alphaMiss = true;
                log("[" + NAME + "] setTimeAlpha غير موجود " + String(e));
            }
        }
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " ساعات=" + list.length + " محدّثة=" + n + " وقت=" + (hideTime() ? "مخفي" : "ظاهر") + " تاريخ=" + (hideDate() ? "مخفي" : "ظاهر") + " سبب=" + (live() ? "طُبّق" : "التفعيل مطفي") + (list.length ? "" : " ما لقيت SBFLockScreenDateView"));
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
    hook(CLOCK, "setTimeAlpha:subtitleAlpha:", function (self, orig, time, date) {
        if (!live()) return orig(time, date);
        return orig(hideTime() ? 0 : time, hideDate() ? 0 : date);
    });
} catch (e) { log("[" + NAME + "] hook setTimeAlpha غير موجود " + String(e)); }
try {
    hook(CLOCK, "setProminentDisplayViewController:", function (self, orig, controller) {
        orig(controller);
        if (hideTime() || hideDate()) {
            try { self.call("_updateLabelAlpha"); } catch (e) {}
        }
    });
} catch (e) { log("[" + NAME + "] hook setProminentDisplay غير موجود " + String(e)); }
try {
    hook("CSCoverSheetView", "setDateView:", function (self, orig, view) {
        orig(view);
        if (view && (hideTime() || hideDate())) {
            try { view.call("setTimeAlpha:subtitleAlpha:", hideTime() ? 0 : 1, hideDate() ? 0 : 1); } catch (e) {}
        }
    });
} catch (e) { log("[" + NAME + "] hook setDateView غير موجود " + String(e)); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
