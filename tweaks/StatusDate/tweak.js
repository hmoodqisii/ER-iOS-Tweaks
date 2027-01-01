// تاريخ الساعة
// نفس عرض الساعة الذي يعدّله 2nd: STUIStatusBarStringView.
// الخطاف يلتقط setText و setAttributedText. التحديث كل 5 ثواني، أو كل ثانية إذا الثواني شغالة.

const NAME = "تاريخ الساعة";

let stopPoll = null;
let switchOn = true;
let logged = false;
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
    saved.push({ view: view, text: text });
}
function paint(view, original) {
    if (!view) return;
    remember(view, original);
    try { view.setNumberOfLines_(2); } catch (e) {}
    try { view.setTextAlignment_(1); } catch (e) {}
    try { view.setText_(stamp()); } catch (e) {}
}
function clocks() {
    try { return views("STUIStatusBarStringView") || []; } catch (e) {
        log("[" + NAME + "] views " + String(e));
        return [];
    }
}
function refresh() {
    const list = clocks();
    let n = 0;
    for (let i = 0; i < list.length; i++) {
        let text = "";
        try { text = String(list[i].text() || ""); } catch (e) {}
        if (!isClock(text.split("\n")[0]) && text.indexOf("\n") === -1) continue;
        paint(list[i], text.split("\n")[0]);
        n++;
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] ساعات=" + list.length + " معدّلة=" + n + (list.length ? "" : " ما لقيت STUIStatusBarStringView"));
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
        if (live() && isClock(text)) {
            remember(self, String(text));
            try { self.setNumberOfLines_(2); } catch (e) {}
            return orig(stamp());
        }
        return orig(text);
    });
} catch (e) { log("[" + NAME + "] hook setText " + String(e)); }
try {
    hook("STUIStatusBarStringView", "setAttributedText:", function (self, orig, text) {
        let plain = "";
        try { plain = String(text.string() || ""); } catch (e) { plain = ""; }
        if (live() && isClock(plain)) {
            remember(self, plain);
            try { self.setNumberOfLines_(2); } catch (e) {}
            try { self.setText_(stamp()); } catch (e) {}
            return;
        }
        return orig(text);
    });
} catch (e) { log("[" + NAME + "] hook setAttributedText غير موجود"); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
