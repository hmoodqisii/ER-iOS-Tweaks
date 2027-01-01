// منع سحب الكاميرا
// CSCoverSheetView.cameraSwipeBlocked موجود في رموز CoverSheet على iOS 27.0.
// الخطاف يرجع نعم إذا التفعيل شغال. زر الكاميرا ما يمر على هذا الفحص.

const NAME = "منع سحب الكاميرا";

let switchOn = true;
let logged = false;

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function sync() {
    if (!logged) {
        logged = true;
        const present = !!cls("CSCoverSheetView");
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " CSCoverSheetView=" + (present ? "نعم" : "لا") + " منع=" + (live() ? "نعم" : "لا") + " سبب=" + (live() ? (present ? "طُبّق" : "ما لقيت العرض") : "التفعيل مطفي"));
    }
    if (!live()) log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
}

try {
    hook("CSCoverSheetView", "cameraSwipeBlocked", function (self, orig) {
        if (live()) return true;
        return orig();
    });
} catch (e) { log("[" + NAME + "] hook cameraSwipeBlocked غير موجود " + String(e)); }

onPrefs(function () { logged = false; sync(); });
onSwitch(function (on) { switchOn = !!on; logged = false; sync(); });
sync();
log("[" + NAME + "] جاهز");
