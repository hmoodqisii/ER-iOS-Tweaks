// إخفاء شريط حالة القفل
// CleanLock على iOS 27.0.1 يخفي شريط شاشة القفل عبر SBDashBoardStatusBarController.
// الشريط يرجع عند الفتح. التحديث كل 5 ثواني لأن النظام ينسى الشفافية بين النوم والصحوة.

const NAME = "إخفاء شريط حالة القفل";
const POLL = 5;
const REASON = "ERHideLockStatus";

let stopPoll = null;
let switchOn = true;
let logged = false;
let held = false;
let managerMiss = false;
let barMiss = false;
let hideMiss = false;
let hookMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function manager() {
    try { return cls("SBLockScreenManager").sharedInstance(); } catch (e) {
        if (!managerMiss) {
            managerMiss = true;
            log("[" + NAME + "] SBLockScreenManager " + String(e));
        }
        return null;
    }
}
function lockedNow() {
    const lock = manager();
    if (!lock) return false;
    try { return !!lock.isUILocked(); } catch (e) { return false; }
}
function sheetOf(lock) {
    try { return lock.coverSheetViewController(); } catch (e) { return null; }
}
function standIn(sheet, hide) {
    try {
        const view = sheet.coverSheetView();
        const bar = view && view.fakeStatusBar();
        if (bar) bar.setHidden_(!!hide);
    } catch (e) {
        if (!barMiss) {
            barMiss = true;
            log("[" + NAME + "] fakeStatusBar " + String(e));
        }
    }
}
function hold(sheet, wanted) {
    if (!sheet) return;
    // النظام يرجع الشريط بعد النوم. إذا الإخفاء مطلوب نعيد السبب حتى لو held صحيح.
    if (wanted === held && !wanted) {
        standIn(sheet, false);
        return;
    }
    try {
        sheet.coverSheetContext().statusBarController().call("setStatusBarHidden:forReason:", !!wanted, REASON);
        held = !!wanted;
    } catch (e) {
        if (!hideMiss) {
            hideMiss = true;
            log("[" + NAME + "] setStatusBarHidden غير موجود " + String(e));
        }
    }
    standIn(sheet, wanted);
}
function apply() {
    const lock = manager();
    const sheet = lock && sheetOf(lock);
    const hide = live() && lockedNow();
    if (sheet) {
        hold(sheet, hide);
        if (hide) {
            try { sheet.call("_updateStatusBar"); } catch (e) {}
        }
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " شريط=" + (hide ? "مخفي" : "ظاهر") + " قفل=" + (lockedNow() ? "نعم" : "لا") + " ورقة=" + (sheet ? "نعم" : "لا") + " سبب=" + (hide ? "طُبّق" : (live() ? "الجهاز مو مقفل" : "التفعيل مطفي")) + (cls("SBDashBoardStatusBarController") ? "" : " ما لقيت SBDashBoardStatusBarController"));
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
    hook("SBDashBoardStatusBarController", "setStatusBarAlpha:style:legibilitySettings:", function (self, orig, alpha, style, settings) {
        if (live() && lockedNow()) return orig(0, style, settings);
        return orig(alpha, style, settings);
    });
} catch (e) { log("[" + NAME + "] hook setStatusBarAlpha غير موجود " + String(e)); }
try {
    hook("CSCoverSheetViewController", "updateStatusBarForLockScreenComeback", function (self, orig) {
        try { if (live() && lockedNow()) hold(self, true); } catch (e) {
            if (!hookMiss) {
                hookMiss = true;
                log("[" + NAME + "] comeback " + String(e));
            }
        }
        orig();
    });
} catch (e) { log("[" + NAME + "] hook comeback غير موجود " + String(e)); }
try {
    hook("CSCoverSheetViewController", "updateStatusBarForLockScreenTeardown", function (self, orig) {
        try { hold(self, false); } catch (e) {
            if (!hookMiss) {
                hookMiss = true;
                log("[" + NAME + "] teardown " + String(e));
            }
        }
        orig();
    });
} catch (e) { log("[" + NAME + "] hook teardown غير موجود " + String(e)); }
try {
    hook("CSCoverSheetViewController", "_setFakeStatusBarEnabled:", function (self, orig, on) {
        orig(on);
        try { standIn(self, live() && lockedNow()); } catch (e) {
            if (!hookMiss) {
                hookMiss = true;
                log("[" + NAME + "] fakeStatusBar " + String(e));
            }
        }
    });
} catch (e) { log("[" + NAME + "] hook fakeStatusBar غير موجود " + String(e)); }
try {
    hook("SBLockStateAggregator", "_updateLockState", function (self, orig) {
        orig();
        try {
            const lock = manager();
            const sheet = lock && sheetOf(lock);
            const state = Number(self.lockState());
            hold(sheet, live() && state !== 0);
        } catch (e) {
            if (!hookMiss) {
                hookMiss = true;
                log("[" + NAME + "] lockState " + String(e));
            }
        }
    });
} catch (e) { log("[" + NAME + "] hook lockState غير موجود " + String(e)); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
