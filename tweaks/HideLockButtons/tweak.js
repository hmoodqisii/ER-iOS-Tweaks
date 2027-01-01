// إخفاء أزرار القفل
// CleanLock على iOS 27.0.1 يخفي الأزرار عبر CSQuickActionsView._hidesButtonsForWidgetControls
// ثم refreshSupportedButtons. الساعة والتاريخ وشريط الحالة ما نلمسهم هنا.

const NAME = "إخفاء أزرار القفل";
const POLL = 5;
const BUTTONS = "CSQuickActionsView";

let stopPoll = null;
let switchOn = true;
let logged = false;
let turn = null;
let refreshMiss = false;
let viewsMiss = false;
let alwaysMiss = false;
let appearMiss = false;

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
        for (let i = 0; i < n && i < 32; i++) out.push(value.objectAtIndex_(i));
        return out;
    } catch (e) { return []; }
}
function buttons() {
    try { return listOf(views(BUTTONS)); } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views " + String(e));
        }
        return [];
    }
}
function apply() {
    const hide = live();
    if (turn) {
        try { turn(hide); } catch (e) {
            if (!alwaysMiss) {
                alwaysMiss = true;
                log("[" + NAME + "] always " + String(e));
            }
        }
    }
    const list = buttons();
    let n = 0;
    for (let i = 0; i < list.length; i++) {
        try { list[i].refreshSupportedButtons(); n++; } catch (e) {
            if (!refreshMiss) {
                refreshMiss = true;
                log("[" + NAME + "] refreshSupportedButtons غير موجود " + String(e));
            }
        }
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (hide ? "نعم" : "لا") + " أزرار=" + list.length + " محدّثة=" + n + " إخفاء=" + (hide ? "نعم" : "لا") + " سبب=" + (hide ? "طُبّق" : "التفعيل مطفي") + (list.length ? "" : " ما لقيت CSQuickActionsView"));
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
    turn = always(BUTTONS, "_hidesButtonsForWidgetControls", 1);
} catch (e) { log("[" + NAME + "] always غير موجود " + String(e)); }
try {
    hook("CSQuickActionsViewController", "viewWillAppear:", function (self, orig) {
        orig();
        try {
            const view = self.quickActionsViewIfLoaded();
            if (view) view.refreshSupportedButtons();
        } catch (e) {
            if (!appearMiss) {
                appearMiss = true;
                log("[" + NAME + "] viewWillAppear " + String(e));
            }
        }
    });
} catch (e) { log("[" + NAME + "] hook viewWillAppear غير موجود " + String(e)); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
