// إخفاء نقاط الصفحات
// SBIconListPageControl موجود في رموز SpringBoardHome على iOS 27.0.
// NoPageDots في مصدر jinsb يخفيه بـ setHidden. التحديث كل 5 ثواني.

const NAME = "إخفاء نقاط الصفحات";
const POLL = 5;

let stopPoll = null;
let switchOn = true;
let logged = false;
let viewsMiss = false;
let hideMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function dots() {
    try { return views("SBIconListPageControl") || []; } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views " + String(e));
        }
        return [];
    }
}
function apply() {
    const hide = live();
    const list = dots();
    let n = 0;
    for (let i = 0; i < list.length; i++) {
        try {
            if (!!list[i].isHidden() !== hide) list[i].setHidden_(hide);
            n++;
        } catch (e) {
            if (!hideMiss) {
                hideMiss = true;
                log("[" + NAME + "] إخفاء النقاط " + String(e));
            }
        }
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (hide ? "نعم" : "لا") + " نقاط=" + list.length + " معدّلة=" + n + " سبب=" + (hide ? "طُبّق" : "التفعيل مطفي") + (list.length ? "" : " ما لقيت SBIconListPageControl"));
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

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
