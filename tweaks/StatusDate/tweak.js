// تاريخ الساعة
// نفس عرض الساعة الذي يعدّله 2nd: STUIStatusBarStringView.
// الخطاف يلتقط setText و setAttributedText. التحديث كل 5 ثواني، أو كل ثانية إذا الثواني شغالة.

const NAME = "تاريخ الساعة";

let stopPoll = null;
let switchOn = true;
let logged = false;
let painting = false;
let lastStamp = "";
let viewsMiss = false;
let textMiss = false;
const saved = [];

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function isClock(text) {
    return /^[\u0600-\u06FFa-zA-Z.\s]{0,8}\d{1,2}[:.]\d{2}([:.]\d{2})?([\u0600-\u06FFa-zA-Z.\s]{0,8})$/.test(String(text || ""));
}
function stamp() {
    const d = new Date();
    let time = pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (boolPref("seconds")) time += ":" + pad(d.getSeconds());
    const date = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    return time + "\n" + date;
}
function remember(view, text) {
    for (let i = 0; i < saved.length; i++) if (saved[i].view === view) return;
    if (saved.length >= 12) saved.shift();
    saved.push({ view: view, text: text });
}
function paint(view, original) {
    if (!view) return false;
    remember(view, original);
    const next = stamp();
    painting = true;
    try { view.setNumberOfLines_(2); } catch (e) {}
    try { view.setTextAlignment_(1); } catch (e) {}
    let wrote = false;
    try {
        view.setText_(next);
        wrote = true;
    } catch (e) {
        if (!textMiss) {
            textMiss = true;
            log("[" + NAME + "] كتابة التاريخ " + String(e));
        }
    }
    painting = false;
    // الوقت ينحفظ في refresh بعد ما كل الساعات تعرض النص. ساعة وحدة ناجحة ما تكفي.
    return wrote;
}
function clocks() {
    try { return views("STUIStatusBarStringView") || []; } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views " + String(e));
        }
        return [];
    }
}
function refresh() {
    const next = stamp();
    if (next === lastStamp && logged) return;
    const list = clocks();
    let n = 0;
    let ready = true;
    let seen = 0;
    for (let i = 0; i < list.length; i++) {
        let text = "";
        try { text = String(list[i].text() || ""); } catch (e) {}
        if (text === next) { n++; seen++; continue; }
        if (!isClock(text.split("\n")[0]) && text.indexOf("\n") === -1) continue;
        seen++;
        if (paint(list[i], text.split("\n")[0])) n++;
        else ready = false;
    }
    // إذا ساعة فشلت، أو الخطاف رجّع النص الأصلي، الفحص الجاي يعيد الكتابة.
    lastStamp = (seen && ready) ? next : "";
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=نعم ساعات=" + list.length + " معدّلة=" + n + " سبب=" + (n ? "طُبّق" : "ما لقيت ساعة") + (list.length ? "" : " ما لقيت STUIStatusBarStringView"));
    }
}
function restore() {
    for (let i = 0; i < saved.length; i++) {
        try {
            saved[i].view.setNumberOfLines_(1);
            saved[i].view.setText_(saved[i].text);
        } catch (e) {}
    }
    saved.length = 0;
}
function arm() {
    if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
    if (!live()) return;
    const sec = boolPref("seconds") ? 1 : 5;
    stopPoll = every(sec, refresh);
}
function sync() {
    logged = false;
    if (!live()) {
        if (stopPoll) { try { stopPoll(); } catch (e) {} stopPoll = null; }
        restore();
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    refresh();
    arm();
}

try {
    hook("STUIStatusBarStringView", "setText:", function (self, orig, text) {
        try {
            if (!painting && live() && isClock(text)) {
                remember(self, String(text));
                try { self.setNumberOfLines_(2); } catch (e) {}
                return orig(stamp());
            }
        } catch (e) {
            lastStamp = "";
        }
        return orig(text);
    });
} catch (e) { log("[" + NAME + "] hook setText " + String(e)); }
try {
    hook("STUIStatusBarStringView", "setAttributedText:", function (self, orig, text) {
        let plain = "";
        try { plain = String(text.string() || ""); } catch (e) { plain = ""; }
        try {
            if (!painting && live() && isClock(plain)) {
                remember(self, plain);
                painting = true;
                try { self.setNumberOfLines_(2); } catch (e) {}
                let wrote = false;
                try {
                    self.setText_(stamp());
                    wrote = true;
                } catch (e) {
                    if (!textMiss) {
                        textMiss = true;
                        log("[" + NAME + "] كتابة التاريخ " + String(e));
                    }
                }
                painting = false;
                if (wrote) return;
                lastStamp = "";
            }
        } catch (e) { painting = false; lastStamp = ""; }
        return orig(text);
    });
} catch (e) { log("[" + NAME + "] hook setAttributedText غير موجود"); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
