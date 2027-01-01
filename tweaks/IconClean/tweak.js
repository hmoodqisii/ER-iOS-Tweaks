// تنظيف الأيقونات
// الأسماء: SBIconView.setIconLabelAlpha: كما في LabelFade داخل مصدر jinsb.
// الشارات: SBIconView.accessoryView كما في dotto+ المجرب على iOS 27.0.1.
// الخطاف يلتقط التغيير الجاي. التطبيق المباشر يغيّر الأيقونات الظاهرة الآن.

const NAME = "تنظيف الأيقونات";
const POLL = 5;

let stopPoll = null;
let switchOn = true;
let applying = false;
let logged = false;
let badgeMiss = false;
let viewsMiss = false;
let labelMiss = false;
const savedBadges = [];

function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function numPref(key, fallback) {
    const v = Number(pref(key));
    return Number.isFinite(v) ? v : fallback;
}
function live() { return boolPref("enabled") && !boolPref("panic") && switchOn; }
function labelScale() {
    if (!live() || boolPref("hideLabels")) return live() ? 0 : 1;
    return Math.max(0, Math.min(100, numPref("labelOpacity", 40))) / 100;
}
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
function icons() {
    try { return listOf(views("SBIconView")); } catch (e) {
        if (!viewsMiss) {
            viewsMiss = true;
            log("[" + NAME + "] views SBIconView " + String(e));
        }
        return [];
    }
}
function rememberBadge(badge) {
    for (let i = 0; i < savedBadges.length; i++) if (savedBadges[i].badge === badge) return savedBadges[i];
    if (savedBadges.length >= 256) savedBadges.shift();
    let hidden = false;
    let alpha = 1;
    try { hidden = !!badge.isHidden(); } catch (e) {}
    try { alpha = Number(badge.alpha()); } catch (e) {}
    const row = { badge: badge, hidden: hidden, alpha: alpha };
    savedBadges.push(row);
    return row;
}
function setLabel(icon, value) {
    applying = true;
    try { icon.setIconLabelAlpha_(value); } catch (e) {
        if (!labelMiss) {
            labelMiss = true;
            log("[" + NAME + "] setIconLabelAlpha غير موجود " + String(e));
        }
    }
    applying = false;
}
function apply() {
    const list = icons();
    const scale = labelScale();
    const hideBadges = live() && boolPref("hideBadges");
    let labels = 0;
    let badges = 0;
    for (let i = 0; i < list.length; i++) {
        const icon = list[i];
        let current = null;
        try { current = Number(icon.iconLabelAlpha()); } catch (e) { current = null; }
        if (current === null || Math.abs(current - (live() ? scale : 1)) > 0.01) setLabel(icon, live() ? scale : 1);
        labels++;
        let badge = null;
        try { badge = icon.accessoryView(); } catch (e) {
            badge = null;
            if (!badgeMiss) {
                badgeMiss = true;
                log("[" + NAME + "] accessoryView غير موجود " + String(e));
            }
        }
        if (!badge) continue;
        rememberBadge(badge);
        try {
            if (hideBadges) {
                let hidden = false;
                try { hidden = !!badge.isHidden(); } catch (e) {}
                if (!hidden) {
                    badge.setHidden_(true);
                    badge.setAlpha_(0);
                }
            } else {
                const row = rememberBadge(badge);
                badge.setHidden_(row.hidden);
                badge.setAlpha_(row.alpha);
            }
            badges++;
        } catch (e) {}
    }
    if (!logged) {
        logged = true;
        log("[" + NAME + "] تفعيل=" + (live() ? "نعم" : "لا") + " أيقونات=" + list.length + " أسماء=" + labels + " شارات=" + badges + " شفافية=" + Math.round(scale * 100) + " سبب=" + (live() ? "طُبّق" : "التفعيل مطفي") + (list.length ? "" : " ما لقيت SBIconView"));
    }
}
function restore() {
    const list = icons();
    for (let i = 0; i < list.length; i++) setLabel(list[i], 1);
    for (let i = 0; i < savedBadges.length; i++) {
        const row = savedBadges[i];
        try {
            row.badge.setHidden_(row.hidden);
            row.badge.setAlpha_(row.alpha);
        } catch (e) {}
    }
    savedBadges.length = 0;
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
        restore();
        log("[" + NAME + "] ظاهرة=لا سبب=التفعيل مطفي");
        return;
    }
    apply();
    arm();
}

try {
    hook("SBIconView", "setIconLabelAlpha:", function (self, orig, alpha) {
        if (applying || !live()) return orig(alpha);
        try { return orig(Number(alpha) * labelScale()); } catch (e) { return orig(alpha); }
    });
} catch (e) { log("[" + NAME + "] hook setIconLabelAlpha غير موجود"); }

onPrefs(sync);
onSwitch(function (on) { switchOn = !!on; sync(); });
sync();
log("[" + NAME + "] جاهز");
