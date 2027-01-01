// ER Power Saver · موفر الطاقة
// Turns off decorative SpringBoard work that costs GPU/CPU. Does not touch
// display refresh, ProMotion, or any system setting.
// Instant state changes only. Everything restores on disable, Panic, switch
// off, or whenGone.

const NAME = "ER Power Saver";
const POLL = 5;
const RECOMMENDED = {
    wallpaperParallax: true,
    iconParallax: true,
    wallpaperBlur: true,
    colorSampling: true,
    dockGlass: true,
    folderBlur: true,
    iconBlur: true
};

const logged = {};
const stats = {
    motionRemoved: 0,
    motionSkipped: 0,
    blurHidden: 0,
    dockCleared: 0,
    parallaxOff: 0,
    samplingOff: 0,
    blurGenOff: 0,
    animOff: 0,
    restored: 0,
    displayLinksTouched: 0
};

let switchOn = true;
let sessionArmed = false;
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
function boolPref(key) { return pref(key) === true; }
function panicOn() { return boolPref("panic"); }
function userOn() { return boolPref("enabled") && !panicOn() && switchOn; }
function live() {
    if (!userOn()) return false;
    if (boolPref("resumeAfterInject")) return true;
    return sessionArmed;
}
function want(key) {
    if (!live()) return false;
    if (boolPref(key)) return true;
    return boolPref("recommended") && RECOMMENDED[key] === true;
}
function findViews(name) {
    try { return views(name) || []; } catch (e) {
        logOnce("views-" + name, "views " + name + " " + String(e));
        return [];
    }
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
function sameView(a, b) { return a === b; }
function findSaved(list, view) {
    for (let i = 0; i < list.length; i++) if (sameView(list[i].view, view)) return list[i];
    return null;
}

function resetStats() {
    stats.motionRemoved = 0;
    stats.motionSkipped = 0;
    stats.blurHidden = 0;
    stats.dockCleared = 0;
    stats.parallaxOff = 0;
    stats.samplingOff = 0;
    stats.blurGenOff = 0;
    stats.animOff = 0;
    stats.restored = 0;
    stats.displayLinksTouched = 0;
}
function reportStats(reason) {
    logMsg(
        "avoided",
        "motion=" + stats.motionRemoved,
        "skippedMotion=" + stats.motionSkipped,
        "blur=" + stats.blurHidden,
        "dock=" + stats.dockCleared,
        "parallax=" + stats.parallaxOff,
        "sampling=" + stats.samplingOff,
        "blurGen=" + stats.blurGenOff,
        "wallpaperAnim=" + stats.animOff,
        "displayLink=" + stats.displayLinksTouched,
        reason || ""
    );
}

function stripMotion(view) {
    if (!view) return;
    let effects = null;
    try { effects = view.motionEffects(); } catch (e) {
        logOnce("motionEffects", "motionEffects " + String(e));
        return;
    }
    if (!effects || !effects.length) return;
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

function hideBlurChildren(root, hideRoot) {
    if (!root) return;
    if (hideRoot) hideView(root);
    let kids = null;
    try { kids = root.subviews(); } catch (e) {
        logOnce("subviews", "subviews " + String(e));
        return;
    }
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
        const child = kids[i];
        const name = className(child);
        if (name.indexOf("VisualEffect") !== -1 || name.indexOf("Blur") !== -1 || name.indexOf("Backdrop") !== -1) {
            hideView(child);
        }
    }
}

function applyWallpaperFlags(on) {
    const list = findViews("SBFWallpaperView");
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
    if (!on || !want("iconParallax")) return;
    const list = findViews("SBIconView");
    for (let i = 0; i < list.length; i++) stripMotion(list[i]);
}

function applyDock(on) {
    const platters = findViews("SBFloatingDockPlatterView");
    for (let i = 0; i < platters.length; i++) {
        const platter = platters[i];
        if (want("dockGlass") && on) {
            try {
                const had = !!platter.sbh_hasGlass();
                if (!findSaved(dockState, platter)) dockState.push({ view: platter, glass: had, shadows: [] });
                if (had) {
                    platter.sbh_removeGlass();
                    markGone(platter, "sbh_applyDockGlass", 0);
                    stats.dockCleared++;
                }
            } catch (e) { logOnce("dockGlass", "dock glass " + String(e)); }
        }
        if (want("dockShadow") && on) {
            let kids = null;
            try { kids = platter.subviews(); } catch (_) { kids = null; }
            if (!kids) continue;
            for (let k = 0; k < kids.length; k++) {
                if (className(kids[k]) !== "UIImageView") continue;
                hideView(kids[k]);
            }
        }
    }
    if (want("dockGlass") && on) {
        const docks = findViews("SBDockView");
        for (let i = 0; i < docks.length; i++) hideBlurChildren(docks[i], false);
    }
}
function restoreDock() {
    for (let i = 0; i < dockState.length; i++) {
        const row = dockState[i];
        try {
            if (row.glass) { row.view.sbh_applyDockGlass(); stats.restored++; }
        } catch (e) { logOnce("restoreDock", String(e)); }
    }
    dockState.length = 0;
}

function applyNamedBlur(on, key, names, hideRoot) {
    if (!on || !want(key)) return;
    for (let n = 0; n < names.length; n++) {
        const list = findViews(names[n]);
        for (let i = 0; i < list.length; i++) hideBlurChildren(list[i], hideRoot);
    }
}

function restoreAll(reason) {
    restoreWallpaperFlags();
    restoreMotion();
    restoreDock();
    restoreHidden();
    goneViews.length = 0;
    if (reason) logMsg("restored", reason, "count=" + stats.restored);
}

function applyAll(reason) {
    if (applying) return;
    applying = true;
    try {
        if (!live()) {
            restoreAll(reason || "idle");
            return;
        }
        resetStats();
        applyWallpaperFlags(true);
        applyIcons(true);
        applyDock(true);
        applyNamedBlur(true, "folderBlur", ["SBFolderBackgroundView", "SBFolderControllerBackgroundView"], true);
        applyNamedBlur(true, "iconBlur", ["SBIconBlurryBackgroundView"], true);
        applyNamedBlur(true, "iconBlur", ["SBFolderIconImageView"], false);
        applyNamedBlur(true, "ccBlur", ["SBWallpaperEffectView"], true);
        applyNamedBlur(true, "switcherBlur", ["SBSwitcherWallpaperEffectView"], true);
        applyNamedBlur(true, "notificationBlur", ["NCNotificationListView"], false);
        reportStats(reason || "apply");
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
        if (!live()) { restoreAll("timer idle"); stopTimer(); return; }
        applyAll("poll");
    });
}

function installHooks() {
    if (hooksReady) return;
    hooksReady = true;
    try {
        hook("UIView", "addMotionEffect:", function (self, orig, effect) {
            try {
                if (live() && (want("wallpaperParallax") || want("iconParallax"))) {
                    const host = className(self);
                    const kind = className(effect);
                    const wallpaper = host.indexOf("Wallpaper") !== -1;
                    const icon = host.indexOf("Icon") !== -1;
                    if ((wallpaper && want("wallpaperParallax")) || (icon && want("iconParallax"))) {
                        if (kind.indexOf("MotionEffect") !== -1) {
                            stats.motionSkipped++;
                            return;
                        }
                    }
                }
            } catch (e) { logOnce("hookMotion", String(e)); }
            return orig(effect);
        });
    } catch (e) { logOnce("hook-addMotion", "hook addMotionEffect " + String(e)); }
    try {
        hook("SBFWallpaperView", "setParallaxEnabled:", function (self, orig, on) {
            if (want("wallpaperParallax")) return orig(false);
            return orig(on);
        });
    } catch (e) { logOnce("hook-parallax", "hook setParallaxEnabled " + String(e)); }
    try {
        hook("SBFWallpaperView", "setContinuousColorSamplingEnabled:", function (self, orig, on) {
            if (want("colorSampling")) return orig(false);
            return orig(on);
        });
    } catch (e) { logOnce("hook-sample", "hook colorSampling " + String(e)); }
    try {
        hook("SBFWallpaperView", "setGeneratesBlurredImages:", function (self, orig, on) {
            if (want("wallpaperBlur")) return orig(false);
            return orig(on);
        });
    } catch (e) { logOnce("hook-blurGen", "hook generatesBlurredImages " + String(e)); }
    try {
        hook("SBFWallpaperView", "setWallpaperAnimationEnabled:", function (self, orig, on) {
            if (want("wallpaperAnim")) return orig(false);
            return orig(on);
        });
    } catch (e) { logOnce("hook-wallAnim", "hook wallpaperAnimation " + String(e)); }
}

function sync(reason) {
    if (panicOn() || !boolPref("enabled") || !switchOn) {
        sessionArmed = false;
        stopTimer();
        restoreAll(reason || "stopped");
        return;
    }
    if (!live()) {
        stopTimer();
        restoreAll("waiting for enable this session");
        return;
    }
    installHooks();
    restoreAll("reapply");
    applyAll(reason || "sync");
    startTimer();
}

installHooks();
onPrefs(function () {
    if (boolPref("enabled") && !panicOn()) sessionArmed = true;
    if (!boolPref("enabled") || panicOn()) sessionArmed = false;
    sync("prefs");
});
onSwitch(function (on) {
    switchOn = !!on;
    if (!switchOn) sessionArmed = false;
    sync(switchOn ? "switch on" : "switch off");
});
if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
sync("start");
logMsg("ready", device.model, device.system, device.width + "x" + device.height);
