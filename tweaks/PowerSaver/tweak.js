// موفر الطاقة
// يطبّق كل مفتاح على العروض الموجودة الآن، مو على الخطاف لحاله.
// الخطاف يمنع الإضافة الجاية. المشي على العروض يغيّر اللي ظاهر الحين.
// معدل التحديث ما يتغير. التفعيل مطفي من البداية.

const NAME = "موفر الطاقة";
const POLL = 8;
const RECOMMENDED = {
    wallpaperParallax: true,
    wallpaperBlur: true,
    colorSampling: true,
    dockGlass: true
};

const logged = {};
const stats = {
    motionRemoved: 0,
    blurHidden: 0,
    dockCleared: 0,
    parallaxOff: 0,
    samplingOff: 0,
    blurGenOff: 0,
    animOff: 0,
    restored: 0,
    wallpaperViews: 0,
    iconViews: 0,
    dockViews: 0,
    wallpaperFrom: "ما لقيت",
    dockFrom: "ما لقيت"
};

let switchOn = true;
let hooksReady = false;
let stopPoll = null;
let applying = false;

const savedParallax = [];
const savedAnim = [];
const savedSample = [];
const savedBlurGen = [];
const savedMotion = [];
const hiddenViews = [];
const dockState = [];
const goneViews = [];

function logMsg() {
    const args = ["[" + NAME + "]"];
    for (let i = 0; i < arguments.length; i++) args.push(arguments[i]);
    log.apply(null, args);
}
function logOnce(key, msg) {
    if (logged[key]) return;
    logged[key] = true;
    logMsg(msg);
}
function boolPref(key) {
    const v = pref(key);
    return v === true || v === 1 || v === "1";
}
function panicOn() { return boolPref("panic"); }
function userOn() { return boolPref("enabled") && !panicOn() && switchOn; }
function live() { return userOn(); }
function want(key) {
    if (!live()) return false;
    if (boolPref(key)) return true;
    return boolPref("recommended") && RECOMMENDED[key] === true;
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
function findViews(name) {
    try { return listOf(views(name)); } catch (e) {
        logOnce("views-" + name, "views " + name + " " + String(e));
        return [];
    }
}
function windowList() {
    const out = [];
    const names = ["UIWindow", "SBHomeScreenWindow", "SBCoverSheetWindow"];
    for (let n = 0; n < names.length; n++) {
        const list = findViews(names[n]);
        for (let i = 0; i < list.length; i++) if (out.indexOf(list[i]) === -1) out.push(list[i]);
    }
    return out;
}
function walkMatch(test) {
    const found = [];
    const seen = [];
    function walk(view, depth) {
        if (!view || depth > 12 || found.length >= 64) return;
        if (seen.indexOf(view) !== -1) return;
        seen.push(view);
        const name = className(view);
        if (name && test(name, view)) found.push(view);
        const kids = listOf((function () { try { return view.subviews(); } catch (e) { return []; } })());
        for (let i = 0; i < kids.length; i++) walk(kids[i], depth + 1);
    }
    const wins = windowList();
    for (let i = 0; i < wins.length; i++) walk(wins[i], 0);
    return found;
}
function dumpHierarchy() {
    if (logged.hierarchy) return;
    logged.hierarchy = true;
    const names = [];
    function walk(view, depth) {
        if (!view || depth > 5 || names.length >= 100) return;
        const name = className(view);
        if (name && names.indexOf(name) === -1) names.push(name);
        const kids = listOf((function () { try { return view.subviews(); } catch (e) { return []; } })());
        for (let i = 0; i < kids.length; i++) walk(kids[i], depth + 1);
    }
    const wins = windowList();
    for (let i = 0; i < wins.length; i++) walk(wins[i], 0);
    const interesting = names.filter(function (n) { return /Wallpaper|Dock|Platter|Glass|IconView/i.test(n); });
    logMsg("أصناف", interesting.join(",") || "لا شيء", "نوافذ=" + wins.length);
    if (boolPref("diag")) logMsg("تشخيص", names.join(","));
}
function className(obj) {
    if (!obj) return "";
    try { return String(obj.class()); } catch (_) {}
    try { return String(obj.className()); } catch (__) {}
    return "";
}
function alreadyGone(view) {
    for (let i = 0; i < goneViews.length; i++) if (goneViews[i] === view) return true;
    return false;
}
function markGone(view, sel, arg) {
    if (!view || alreadyGone(view)) return;
    if (goneViews.length >= 500) return;
    try { whenGone(view, sel, arg); goneViews.push(view); } catch (e) {
        logOnce("gone-" + sel, "whenGone " + sel + " " + String(e));
    }
}
function findSaved(list, view) {
    for (let i = 0; i < list.length; i++) if (list[i].view === view) return list[i];
    return null;
}
function resetStats() {
    stats.motionRemoved = 0;
    stats.blurHidden = 0;
    stats.dockCleared = 0;
    stats.parallaxOff = 0;
    stats.samplingOff = 0;
    stats.blurGenOff = 0;
    stats.animOff = 0;
    stats.restored = 0;
    stats.wallpaperViews = 0;
    stats.iconViews = 0;
    stats.dockViews = 0;
    stats.wallpaperFrom = "ما لقيت";
    stats.dockFrom = "ما لقيت";
}
function reportStats(reason) {
    logMsg(
        "تطبيق",
        "خلفيات=" + stats.wallpaperViews,
        "أيقونات=" + stats.iconViews,
        "دوك=" + stats.dockViews,
        "حركة=" + stats.motionRemoved,
        "ضباب=" + stats.blurHidden,
        "زجاج=" + stats.dockCleared,
        "ميل=" + stats.parallaxOff,
        "ألوان=" + stats.samplingOff,
        "توليد=" + stats.blurGenOff,
        "حية=" + stats.animOff,
        "خلفية=" + stats.wallpaperFrom,
        "دوك صنف=" + stats.dockFrom,
        "تفعيل=" + (live() ? "نعم" : "لا"),
        reason || ""
    );
}

function stripMotion(view) {
    if (!view) return;
    let effects = null;
    try { effects = listOf(view.motionEffects()); } catch (e) {
        logOnce("motionEffects", "motionEffects " + String(e));
        return;
    }
    if (!effects.length) return;
    const saved = [];
    for (let i = 0; i < effects.length; i++) {
        const effect = effects[i];
        try {
            view.removeMotionEffect_(effect);
            saved.push(effect);
            stats.motionRemoved++;
        } catch (e) {
            logOnce("removeMotion", "removeMotionEffect " + String(e));
        }
    }
    if (saved.length && !findSaved(savedMotion, view)) savedMotion.push({ view: view, effects: saved });
}
function restoreMotion() {
    for (let i = 0; i < savedMotion.length; i++) {
        const row = savedMotion[i];
        for (let j = 0; j < row.effects.length; j++) {
            try { row.view.addMotionEffect_(row.effects[j]); stats.restored++; } catch (e) {
                logOnce("addMotion", "addMotionEffect " + String(e));
            }
        }
    }
    savedMotion.length = 0;
}

function hideView(view) {
    if (!view) return;
    let hidden = false;
    try { hidden = !!view.isHidden(); } catch (_) {
        try { hidden = !!view.hidden(); } catch (__) { hidden = false; }
    }
    if (hidden) return;
    try {
        view.setHidden_(true);
        hiddenViews.push({ view: view, hidden: hidden });
        markGone(view, "setHidden:", 0);
        stats.blurHidden++;
    } catch (e) {
        logOnce("hide", "setHidden " + String(e));
    }
}
function restoreHidden() {
    for (let i = 0; i < hiddenViews.length; i++) {
        const row = hiddenViews[i];
        try { row.view.setHidden_(row.hidden); stats.restored++; } catch (e) {
            logOnce("unhide", "restore hidden " + String(e));
        }
    }
    hiddenViews.length = 0;
}

function applyWallpaperFlags(on) {
    let list = findViews("SBFWallpaperView");
    // الدوال على PBUIWallpaperView. views() يستخدم isKindOfClass، فبحث الصنف الأب يلقى الابن بعد.
    // سجل الجهاز لقى SBFWallpaperView = 0، والبحث كان يسأل عن الابن فقط.
    if (list.length) stats.wallpaperFrom = "SBFWallpaperView";
    if (!list.length) {
        list = findViews("PBUIWallpaperView");
        if (list.length) stats.wallpaperFrom = "PBUIWallpaperView";
    }
    if (!list.length) {
        list = walkMatch(function (name) { return name.indexOf("Wallpaper") !== -1 && name.indexOf("Effect") === -1; });
        if (list.length) stats.wallpaperFrom = "مشي الشجرة";
    }
    stats.wallpaperViews = list.length;
    if (list.length && !logged.wallSel) {
        logged.wallSel = true;
        const sels = ["setParallaxEnabled:", "setContinuousColorSamplingEnabled:", "setGeneratesBlurredImages:", "setWallpaperAnimationEnabled:"];
        const found = [];
        for (let s = 0; s < sels.length; s++) {
            let ok = "غير معروف";
            try { ok = list[0].call("respondsToSelector:", sels[s]) ? "نعم" : "لا"; } catch (e) {}
            found.push(sels[s] + "=" + ok);
        }
        logMsg("خلفية selectors", found.join(" "));
    }
    for (let i = 0; i < list.length; i++) {
        const view = list[i];
        if (want("wallpaperParallax") && on) {
            try {
                const was = !!view.parallaxEnabled();
                if (!findSaved(savedParallax, view)) savedParallax.push({ view: view, was: was });
                if (was) {
                    view.setParallaxEnabled_(false);
                    try { view._removeParallax(); } catch (_) {}
                    markGone(view, "setParallaxEnabled:", 1);
                    stats.parallaxOff++;
                }
            } catch (e) { logOnce("parallax", "parallax " + String(e)); }
            stripMotion(view);
        }
        if (want("wallpaperAnim") && on) {
            try {
                const was = !!view.wallpaperAnimationEnabled();
                if (!findSaved(savedAnim, view)) savedAnim.push({ view: view, was: was });
                if (was) {
                    view.setWallpaperAnimationEnabled_(false);
                    markGone(view, "setWallpaperAnimationEnabled:", 1);
                    stats.animOff++;
                }
            } catch (e) { logOnce("wallAnim", "wallpaperAnimation " + String(e)); }
        }
        if (want("colorSampling") && on) {
            try {
                const was = !!view.continuousColorSamplingEnabled();
                if (!findSaved(savedSample, view)) savedSample.push({ view: view, was: was });
                if (was) {
                    view.setContinuousColorSamplingEnabled_(false);
                    markGone(view, "setContinuousColorSamplingEnabled:", 1);
                    stats.samplingOff++;
                }
            } catch (e) { logOnce("sample", "colorSampling " + String(e)); }
        }
        if (want("wallpaperBlur") && on) {
            try {
                if (!findSaved(savedBlurGen, view)) savedBlurGen.push({ view: view, was: true });
                view.setGeneratesBlurredImages_(false);
                try { view._stopGeneratingBlurredImages(); } catch (_) {}
                markGone(view, "setGeneratesBlurredImages:", 1);
                stats.blurGenOff++;
            } catch (e) { logOnce("blurGen", "generatesBlurredImages " + String(e)); }
        }
    }
}
function restoreWallpaperFlags() {
    for (let i = 0; i < savedParallax.length; i++) {
        const row = savedParallax[i];
        try {
            row.view.setParallaxEnabled_(row.was);
            if (row.was) { try { row.view._addParallax(); } catch (_) {} }
            stats.restored++;
        } catch (e) { logOnce("restoreParallax", String(e)); }
    }
    savedParallax.length = 0;
    for (let i = 0; i < savedAnim.length; i++) {
        const row = savedAnim[i];
        try { row.view.setWallpaperAnimationEnabled_(row.was); stats.restored++; } catch (e) {
            logOnce("restoreAnim", String(e));
        }
    }
    savedAnim.length = 0;
    for (let i = 0; i < savedSample.length; i++) {
        const row = savedSample[i];
        try { row.view.setContinuousColorSamplingEnabled_(row.was); stats.restored++; } catch (e) {
            logOnce("restoreSample", String(e));
        }
    }
    savedSample.length = 0;
    for (let i = 0; i < savedBlurGen.length; i++) {
        const row = savedBlurGen[i];
        try {
            row.view.setGeneratesBlurredImages_(row.was);
            if (row.was) { try { row.view._startGeneratingBlurredImages(); } catch (_) {} }
            stats.restored++;
        } catch (e) { logOnce("restoreBlurGen", String(e)); }
    }
    savedBlurGen.length = 0;
}

function applyIcons(on) {
    const list = findViews("SBIconView");
    stats.iconViews = list.length;
}

function glassView(dock) {
    // No Dock Background على iOS 27: الزجاج على backgroundView حق SBDockView، مو على الدوك نفسه.
    try {
        const bg = dock.backgroundView();
        if (bg) return bg;
    } catch (e) {}
    return dock;
}
function dockTargets() {
    const out = [];
    const platters = findViews("SBFloatingDockPlatterView");
    for (let i = 0; i < platters.length; i++) out.push({ dock: platters[i], glass: platters[i], kind: "platter" });
    const docks = findViews("SBDockView");
    for (let i = 0; i < docks.length; i++) out.push({ dock: docks[i], glass: glassView(docks[i]), kind: "dock" });
    if (!out.length) {
        const walked = walkMatch(function (name) { return name === "SBDockView" || name === "SBFloatingDockPlatterView" || name.indexOf("Platter") !== -1; });
        for (let i = 0; i < walked.length; i++) {
            const view = walked[i];
            const dockKind = className(view) === "SBDockView";
            out.push({ dock: view, glass: dockKind ? glassView(view) : view, kind: dockKind ? "dock" : "platter" });
        }
    }
    return out;
}
function applyDock(on) {
    const targets = dockTargets();
    stats.dockViews = targets.length;
    if (targets.length) {
        let dock = false;
        let platter = false;
        for (let i = 0; i < targets.length; i++) {
            if (targets[i].kind === "dock") dock = true;
            else platter = true;
        }
        stats.dockFrom = (dock ? "SBDockView" : "") + (dock && platter ? "+" : "") + (platter ? "SBFloatingDockPlatterView" : "");
    }
    for (let i = 0; i < targets.length; i++) {
        const row = targets[i];
        const glass = row.glass;
        if (want("dockGlass") && on) {
            try {
                const had = !!glass.sbh_hasGlass();
                if (!findSaved(dockState, row.dock)) dockState.push({ view: row.dock, glassView: glass, glass: had, kind: row.kind });
                if (had) {
                    glass.sbh_removeGlass();
                    markGone(glass, row.kind === "dock" ? "_applyGlass" : "sbh_applyDockGlass", 0);
                    stats.dockCleared++;
                }
            } catch (e) { logOnce("dockGlass", "dock glass " + String(e)); }
        }
        if (want("dockShadow") && on) {
            const kids = listOf((function () { try { return row.dock.subviews(); } catch (e) { return []; } })());
            for (let k = 0; k < kids.length; k++) {
                if (className(kids[k]) !== "UIImageView") continue;
                hideView(kids[k]);
            }
        }
    }
}
function restoreDock() {
    for (let i = 0; i < dockState.length; i++) {
        const row = dockState[i];
        try {
            if (!row.glass) continue;
            if (row.kind === "dock") { row.view.call("_applyGlass"); stats.restored++; }
            else { row.glassView.sbh_applyDockGlass(); stats.restored++; }
        } catch (e) { logOnce("restoreDock", String(e)); }
    }
    dockState.length = 0;
}

function restoreAll(reason) {
    restoreWallpaperFlags();
    restoreMotion();
    restoreDock();
    restoreHidden();
    goneViews.length = 0;
    if (reason) logMsg("رجوع", reason, "عدد=" + stats.restored, "تفعيل=" + (live() ? "نعم" : "لا"));
}

function applyAll(reason) {
    if (applying) return;
    applying = true;
    try {
        if (!live()) {
            restoreAll(reason || "خامل");
            return;
        }
        dumpHierarchy();
        resetStats();
        applyWallpaperFlags(true);
        applyIcons(true);
        applyDock(true);
        if (reason !== "poll") reportStats(reason || "apply");
    } catch (e) {
        logOnce("apply", "apply " + String(e));
    }
    applying = false;
}

function stopTimer() {
    if (!stopPoll) return;
    try { stopPoll(); } catch (_) {}
    stopPoll = null;
}
function startTimer() {
    if (stopPoll) return;
    stopPoll = every(POLL, function () {
        if (!live()) { restoreAll("المؤقت مطفي"); stopTimer(); return; }
        applyAll("poll");
    });
}

function installHooks() {
    if (hooksReady) return;
    hooksReady = true;
    // خطاف UIView.addMotionEffect انشال: يمر على كل عرض في SpringBoard ويكلف الخيط الرئيسي.
    const walls = ["PBUIWallpaperView", "SBFWallpaperView"];
    for (let i = 0; i < walls.length; i++) {
        const wall = walls[i];
        try {
            hook(wall, "setParallaxEnabled:", function (self, orig, on) {
                if (want("wallpaperParallax")) return orig(false);
                return orig(on);
            });
        } catch (e) { logOnce("hook-parallax-" + wall, "hook setParallaxEnabled " + wall + " " + String(e)); }
        try {
            hook(wall, "setContinuousColorSamplingEnabled:", function (self, orig, on) {
                if (want("colorSampling")) return orig(false);
                return orig(on);
            });
        } catch (e) { logOnce("hook-sample-" + wall, "hook colorSampling " + wall + " " + String(e)); }
        try {
            hook(wall, "setGeneratesBlurredImages:", function (self, orig, on) {
                if (want("wallpaperBlur")) return orig(false);
                return orig(on);
            });
        } catch (e) { logOnce("hook-blurGen-" + wall, "hook generatesBlurredImages " + wall + " " + String(e)); }
        try {
            hook(wall, "setWallpaperAnimationEnabled:", function (self, orig, on) {
                if (want("wallpaperAnim")) return orig(false);
                return orig(on);
            });
        } catch (e) { logOnce("hook-wallAnim-" + wall, "hook wallpaperAnimation " + wall + " " + String(e)); }
    }
    try {
        hook("SBDockView", "_applyGlass", function (self, orig) {
            orig();
            if (!want("dockGlass")) return;
            try {
                const glass = glassView(self);
                if (glass && glass.sbh_hasGlass()) glass.sbh_removeGlass();
            } catch (e) { logOnce("dockGlass-hook", "dock glass hook " + String(e)); }
        });
    } catch (e) { logOnce("hook-dock", "hook SBDockView _applyGlass " + String(e)); }
}

function sync(reason) {
    if (panicOn() || !boolPref("enabled") || !switchOn) {
        stopTimer();
        restoreAll(reason || "توقف");
        return;
    }
    installHooks();
    restoreAll("إعادة");
    applyAll(reason || "مزامنة");
    startTimer();
}

installHooks();
onPrefs(function () { sync("إعدادات"); });
onSwitch(function (on) {
    switchOn = !!on;
    sync(switchOn ? "مفتاح شغال" : "مفتاح مطفي");
});
sync("بداية");
logMsg("جاهز", device.model, device.system, device.width + "x" + device.height);
