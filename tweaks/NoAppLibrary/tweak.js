// إخفاء مكتبة التطبيقات
// No App Library في مستودع jinsb المجتمعي، مجرب على iOS 27:
// always SBRootFolderView trailingCustomPageCount = 0 ثم تحديث الصفحة.

const NAME = "إخفاء مكتبة التطبيقات";
const POLL = 5;

let stopPoll = null;
let switchOn = true;
let logged = false;
let none = null;
let rootMiss = false;
let pageMiss = false;
let lastHide = null;
let lastCount = -1;
let alwaysMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function root() {
    try {
        return cls("SBIconController").sharedInstance().iconManager().rootFolderController();
    } catch (e) {
        if (!rootMiss) {
            rootMiss = true;
            log("[" + NAME + "] ما لقيت SBIconController " + String(e));
        }
        return null;
    }
}
function refresh() {
    const hide = live();
    if (none) {
        try { none(hide); } catch (e) {
            if (!alwaysMiss) {
                alwaysMiss = true;
                log("[" + NAME + "] always " + String(e));
            }
        }
    }
    const controller = root();
    if (!controller) {
        if (!logged) {
            logged = true;
            log("[" + NAME + "] مكتبة=لا");
        }
        return;
    }
    try {
        const view = controller.rootFolderView();
        const count = Number(view.iconListViewCount());
        const last = count + Number(view.leadingCustomPageCount()) - 1;
        if (hide && Number(view.currentPageIndex()) > last) controller.call("setCurrentPageIndex:animated:", last, false);
        // التخطيط الكامل كل 5 ثواني يكلف الشاشة الرئيسية. يكفي إذا تغيّر الإخفاء أو عدد الصفحات.
        if (lastHide !== hide || lastCount !== count) {
            view.call("_updatePageControlNumberOfPages");
            view.setNeedsLayout();
            view.layoutIfNeeded();
            lastHide = hide;
            lastCount = count;
        }
        if (!logged) {
            logged = true;
            log("[" + NAME + "] تفعيل=" + (hide ? "نعم" : "لا") + " مكتبة=" + (hide ? "مخفية" : "ظاهرة") + " آخر صفحة=" + last + " سبب=" + (hide ? "طُبّق" : "التفعيل مطفي"));
        }
    } catch (e) {
        if (!pageMiss) {
            pageMiss = true;
            log("[" + NAME + "] تحديث الصفحة " + String(e));
        }
    }
}
function arm() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
    if (!live()) return;
    stopPoll = every(POLL, refresh);
}
function sync() {
    logged = false;
    if (!live()) {
        if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
        refresh();
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    refresh();
    arm();
}

try {
    none = always("SBRootFolderView", "trailingCustomPageCount", 0);
} catch (e) { log("[" + NAME + "] always غير موجود " + String(e)); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
