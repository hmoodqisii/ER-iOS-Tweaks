// فتح الوجه بدون سحب
// FaceSkip في مستودع jinsb المجتمعي، مجرب على آيفون 17e مع iOS 27.0.1.
// الخطاف: SBLockScreenManager biometricAuthenticationCoordinator:requestsUnlockWithIntent:
// 2 يعني افتح فقط، 3 يعني اطلع من شاشة القفل. ما فيه مؤقت.

const NAME = "فتح الوجه بدون سحب";
const AUTHENTICATE = 2;
const DISMISS = 3;

let switchOn = true;
let logged = false;
let stayMiss = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function stayReason(manager) {
    try {
        const screen = manager.coverSheetViewController();
        if (!screen || !screen.isMainPageVisible()) return "مو الصفحة الرئيسية";
        if (boolPref("stayForNotifications")) {
            const page = screen.mainPageContentViewController();
            const combined = page && page.combinedListViewController();
            const list = combined && combined.call("valueForKey:", "_structuredListViewController");
            if (list && list.hasVisibleContent()) return "إشعارات";
        }
    } catch (e) {
        if (!stayMiss) {
            stayMiss = true;
            log("[" + NAME + "] فحص البقاء " + String(e));
        }
        return "فحص فشل";
    }
    return "";
}
function sync() {
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " SBLockScreenManager=" + (cls("SBLockScreenManager") ? "نعم" : "لا") + " سبب=" + (live() ? "الخطاف جاهز" : "التفعيل مطفي"));
    }
    if (!live()) log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
}

try {
    hook("SBLockScreenManager", "biometricAuthenticationCoordinator:requestsUnlockWithIntent:", function (self, orig, coordinator, intent) {
        if (!live() || Number(intent) !== AUTHENTICATE) return orig(coordinator, intent);
        const stay = stayReason(self);
        if (stay) {
            log("[" + NAME + "] يبقى سبب=" + stay);
            return orig(coordinator, intent);
        }
        log("[" + NAME + "] فتح بدون سحب");
        return orig(coordinator, DISMISS);
    });
} catch (e) { log("[" + NAME + "] hook غير موجود " + String(e)); }

onPrefs(function () { logged = false; sync(); });
onSwitch(function (on) { switchOn = !!on; logged = false; sync(); });
sync();
log("[" + NAME + "] جاهز");
