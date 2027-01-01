/* وقت تشغيل ER. ملف tools/build.py يضيف هذا النص قبل سكربت كل حزمة.
 * الأرقام على الشاشة غربية (0-9) عشان القراءة. محاذاة النص طبيعية للعربية.
 * Uses only the jinsb JS API: cls, views, hook, after, every, pref, onPrefs,
 * onSwitch, whenGone, log, device.
 * SPRITES is filled by the build from the package PNG frames.
 */
const ER = (function () {
    const GESTURE_CLASS = "SBCaptureHardwareButton";
    const GESTURE_SEL = "_captureButtonGestureRecognizerAction:";

    let spec = null;
    let host = null;
    let root = null;
    let stopTick = null;
    let gestureTarget = null;
    let hooked = false;
    let sessionArmed = false;
    let fullStop = false;
    let batteryHeld = false;
    let batteryWasOn = null;
    let motion = null;
    let imageCache = {};
    let imageErrorLogged = false;
    let lastEnabled = false;
    let lastPanic = false;
    let running = false;
    let gen = 0;
    let pausedPower = false;
    let wash = null;
    let badge = null;
    let stopChip = null;
    let ornaments = [];
    let haptic = null;
    let hapticFailed = false;
    let tapBurst = 0;
    let tapBurstAt = 0;
    let bannerHooked = false;
    let bannerErrorLogged = false;
    let captureErrorLogged = false;
    let capturedNow = false;
    let capturedWas = false;
    let fading = false;
    const moodLast = {};
    const timers = [];

    // Fallback Hijri windows if NSCalendar islamic-umalqura cannot be created.
    // Dates are the commonly published Umm al-Qura expectations, not moon sighting.
    const HIJRI_FALLBACK = {
        2027: { ramadan: ["2027-02-08", "2027-03-08"], fitr: ["2027-03-09", "2027-03-11"], adha: ["2027-05-16", "2027-05-19"] },
        2028: { ramadan: ["2028-01-28", "2028-02-25"], fitr: ["2028-02-26", "2028-02-28"], adha: ["2028-05-05", "2028-05-08"] },
        2029: { ramadan: ["2029-01-16", "2029-02-13"], fitr: ["2029-02-14", "2029-02-16"], adha: ["2029-04-24", "2029-04-27"] },
        2030: { ramadan: ["2030-01-05", "2030-02-03"], fitr: ["2030-02-04", "2030-02-06"], adha: ["2030-04-13", "2030-04-16"] }
    };

    function boolPref(key) { return pref(key) === true; }
    function onPref(key) { return pref(key) !== false; }
    function numPref(key, fallback) {
        const v = Number(pref(key));
        return Number.isFinite(v) ? v : fallback;
    }
    function strPref(key, fallback) {
        const v = pref(key);
        return v === undefined || v === null || v === "" ? fallback : String(v);
    }
    function panicOn() { return boolPref("panic"); }
    function userOn() { return boolPref("enabled") && !panicOn() && !fullStop; }
    function mayShow() {
        if (!userOn()) return false;
        if (boolPref("resumeAfterInject")) return true;
        return sessionArmed;
    }
    function screen() {
        return {
            w: Number(device.width) || 390,
            h: Number(device.height) || 844,
            scale: Number(device.scale) || 3
        };
    }
    function islandBand() {
        const s = screen();
        const tall = s.h >= 812;
        // iPhone Air portrait island is about 125 x 37 pt, 20 pt from the top.
        // Shorter phones without an island still get a top-center band that stays clear of the clock.
        const w = tall ? 126 : 160;
        const h = tall ? 37 : 28;
        const y = tall ? 20 : 8;
        return { x: s.w * 0.5 - w / 2, y: y, w: w, h: h, tall: tall, safeTop: tall ? 68 : 28 };
    }
    function systemReduceMotion() {
        try { return !!cls("UIAccessibility").isReduceMotionEnabled(); }
        catch (e) { return false; }
    }
    function reduceMotion() {
        if (pref("reduceMotion") === false) return false;
        return systemReduceMotion();
    }
    function motionScale() { return reduceMotion() ? 0.25 : 1; }
    function easeOut(t) {
        const x = Math.max(0, Math.min(1, t));
        return 1 - (1 - x) * (1 - x);
    }
    function preset() {
        const name = strPref("preset", "playful");
        let out = { name: "playful", size: 1, speed: 1, intensity: 1 };
        if (name === "calm") out = { name: "calm", size: 0.86, speed: 0.7, intensity: 0.55 };
        if (name === "tiktok") out = { name: "tiktok", size: 1.18, speed: 1.35, intensity: 1.4 };
        if (capturedNow) {
            out = { name: out.name, size: out.size, speed: out.speed * 1.15, intensity: out.intensity * 1.35 };
        }
        return out;
    }
    function screenCaptured() {
        try {
            capturedNow = !!cls("UIScreen").mainScreen().isCaptured();
            return capturedNow;
        } catch (e) {
            if (!captureErrorLogged) {
                captureErrorLogged = true;
                logMsg("capture", String(e));
            }
            capturedNow = false;
            return false;
        }
    }
    function pickMood(key, choices) {
        const list = choices && choices.length ? choices : ["idle"];
        if (list.length === 1) return list[0];
        let choice = list[Math.floor(Math.random() * list.length)];
        if (choice === moodLast[key]) choice = list[(list.indexOf(choice) + 1) % list.length];
        moodLast[key] = choice;
        return choice;
    }
    function ymdNow() {
        try {
            const cal = cls("NSCalendar").currentCalendar();
            const date = cls("NSDate").date();
            return {
                y: Number(cal.component_fromDate_(4, date)),
                m: Number(cal.component_fromDate_(8, date)),
                d: Number(cal.component_fromDate_(16, date))
            };
        } catch (e) {
            const now = new Date();
            return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
        }
    }
    function stamp(parts) {
        const m = parts.m < 10 ? "0" + parts.m : String(parts.m);
        const d = parts.d < 10 ? "0" + parts.d : String(parts.d);
        return parts.y + "-" + m + "-" + d;
    }
    function inRange(day, span) { return day >= span[0] && day <= span[1]; }
    function hijriNow() {
        try {
            const cal = cls("NSCalendar").alloc().initWithCalendarIdentifier_("islamic-umalqura");
            if (!cal) return null;
            const date = cls("NSDate").date();
            return {
                m: Number(cal.component_fromDate_(8, date)),
                d: Number(cal.component_fromDate_(16, date))
            };
        } catch (e) { return null; }
    }
    function occasionName() {
        if (!onPref("occasions")) return "";
        const g = ymdNow();
        if (g.m === 2 && g.d === 22) return "founding";
        if (g.m === 9 && g.d === 23) return "national";
        const h = hijriNow();
        if (h && h.m) {
            if (h.m === 9) return "ramadan";
            if (h.m === 10 && h.d >= 1 && h.d <= 3) return "fitr";
            if (h.m === 12 && h.d >= 10 && h.d <= 13) return "adha";
            return "";
        }
        const table = HIJRI_FALLBACK[g.y];
        if (!table) return "";
        const day = stamp(g);
        if (inRange(day, table.ramadan)) return "ramadan";
        if (inRange(day, table.fitr)) return "fitr";
        if (inRange(day, table.adha)) return "adha";
        return "";
    }
    function nightNow() {
        if (!onPref("dayNight")) return false;
        const hour = hourNow();
        return hour >= 19 || hour < 6;
    }
    function lowPowerOn() {
        try { return !!cls("NSProcessInfo").processInfo().isLowPowerModeEnabled(); }
        catch (e) { return false; }
    }
    function buzz() {
        if (!boolPref("haptic") || hapticFailed) return;
        try {
            if (!haptic) {
                haptic = cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(0);
                if (haptic) haptic.prepare();
            }
            if (haptic) haptic.impactOccurred();
        } catch (e) {
            hapticFailed = true;
            haptic = null;
            logMsg("haptic", String(e));
        }
    }
    function skinLabel(name) {
        if (name === "ramadan") return "رمضان";
        if (name === "fitr") return "عيد الفطر";
        if (name === "adha") return "عيد الأضحى";
        if (name === "founding") return "يوم التأسيس";
        if (name === "national") return "اليوم الوطني";
        return nightNow() ? "ليل" : "";
    }
    function applySkin() {
        if (!wash || !badge) return;
        const occ = occasionName();
        const night = nightNow();
        let rgba = [1, 0.92, 0.75, onPref("dayNight") && !night ? 0.04 : 0];
        if (night) rgba = [0.05, 0.08, 0.18, 0.1];
        if (occ === "ramadan") rgba = [0.05, 0.28, 0.16, night ? 0.14 : 0.08];
        else if (occ === "fitr" || occ === "adha") rgba = [0.72, 0.55, 0.12, night ? 0.12 : 0.08];
        else if (occ === "founding") rgba = [0.55, 0.38, 0.16, 0.08];
        else if (occ === "national") rgba = [0.02, 0.42, 0.18, 0.1];
        try { wash.setBackgroundColor_(color(rgba[0], rgba[1], rgba[2], rgba[3])); } catch (_) {}
        const text = skinLabel(occ);
        try {
            badge.setText_(text);
            badge.setHidden_(!text || capturedNow);
        } catch (_) {}
        if (stopChip) {
            try { stopChip.setHidden_(!!capturedNow); } catch (_) {}
        }
        const showGulf = !!occ && !capturedNow;
        for (let i = 0; i < ornaments.length; i++) {
            try { ornaments[i].setHidden_(!showGulf); } catch (_) {}
        }
    }
    function applyChrome() {
        if (!root) return;
        const opacity = Math.max(0.2, Math.min(1, numPref("opacity", 100) / 100));
        try { root.setAlpha_(opacity); } catch (_) {}
        applySkin();
    }
    function logMsg() {
        const args = ["[" + (spec && spec.name ? spec.name : "ER") + "]"];
        for (let i = 0; i < arguments.length; i++) args.push(arguments[i]);
        log.apply(null, args);
    }

    function imageFromBase64(b64) {
        if (!b64) return null;
        try {
            // jinsb 2.3.2 KeyboardStyle loads pictures this way. The class method
            // +[NSData dataWithBase64EncodedString:options:] is not resolved on device
            // (iPhone Air, iOS 27.0.1: "no method dataWithBase64EncodedString_options:").
            const data = cls("NSData").alloc().initWithBase64EncodedString_options_(b64, 0);
            return data ? cls("UIImage").imageWithData_(data) : null;
        } catch (e) {
            if (!imageErrorLogged) {
                imageErrorLogged = true;
                logMsg("image", String(e));
            }
            return null;
        }
    }
    function sprite(name, frame) {
        const pack = SPRITES[name];
        if (!pack || !pack.length) return null;
        const i = ((frame || 0) % pack.length + pack.length) % pack.length;
        const key = name + ":" + i;
        if (Object.prototype.hasOwnProperty.call(imageCache, key)) return imageCache[key];
        const img = imageFromBase64(pack[i]);
        imageCache[key] = img;
        return img;
    }

    function color(r, g, b, a) {
        try {
            return cls("UIColor").colorWithRed_green_blue_alpha_(r, g, b, a === undefined ? 1 : a);
        } catch (e) {
            return cls("UIColor").clearColor();
        }
    }

    function trackTimer(stop) {
        if (typeof stop === "function") timers.push(stop);
        return stop;
    }
    function later(seconds, fn) {
        const token = gen;
        after(seconds, function () {
            if (token !== gen || !mayShow()) return;
            try { fn(); } catch (e) { logMsg("after", String(e)); }
        });
    }
    function loop(seconds, fn) {
        return trackTimer(every(seconds, function () {
            if (!mayShow()) return;
            try { fn(); } catch (e) { logMsg("every", String(e)); }
        }));
    }

    function holdBattery() {
        if (batteryHeld) return;
        try {
            const dev = cls("UIDevice").currentDevice();
            try { batteryWasOn = !!dev.isBatteryMonitoringEnabled(); } catch (_) { batteryWasOn = null; }
            dev.setBatteryMonitoringEnabled_(true);
            batteryHeld = true;
        } catch (e) { logMsg("battery", String(e)); }
    }
    function releaseBattery() {
        if (!batteryHeld) return;
        try {
            if (batteryWasOn === false) cls("UIDevice").currentDevice().setBatteryMonitoringEnabled_(false);
        } catch (_) {}
        batteryHeld = false;
        batteryWasOn = null;
    }
    function battery() {
        holdBattery();
        try {
            const dev = cls("UIDevice").currentDevice();
            return { level: Number(dev.batteryLevel()), state: Number(dev.batteryState()) };
        } catch (e) {
            return { level: -1, state: 0 };
        }
    }
    function charging(state) { return state === 2 || state === 3; }

    function hourNow() {
        try { return Number(cls("NSCalendar").currentCalendar().component_fromDate_(32, cls("NSDate").date())); }
        catch (e) { return 12; }
    }
    function thermalHot() {
        try { return Number(cls("NSProcessInfo").processInfo().thermalState()) >= 2; }
        catch (e) { return false; }
    }

    function startMotion() {
        if (motion) return motion;
        try {
            const M = cls("CMMotionManager");
            if (!M) return null;
            motion = M.alloc().init();
            motion.startAccelerometerUpdates();
        } catch (e) {
            motion = null;
            logMsg("motion", String(e));
        }
        return motion;
    }
    function stopMotion() {
        if (!motion) return;
        try { motion.stopAccelerometerUpdates(); } catch (_) {}
        motion = null;
    }
    function tilt() {
        if (!motion) return { x: 0, y: 0, z: 0 };
        try {
            const data = motion.accelerometerData();
            if (!data) return { x: 0, y: 0, z: 0 };
            const a = data.acceleration();
            return { x: Number(a[0]) || 0, y: Number(a[1]) || 0, z: Number(a[2]) || 0 };
        } catch (e) {
            return { x: 0, y: 0, z: 0 };
        }
    }

    function mediaPlaying() {
        try {
            const C = cls("SBMediaController");
            if (!C) return false;
            return !!C.sharedInstance().isPlaying();
        } catch (e) { return false; }
    }
    function mediaState() {
        try {
            const C = cls("SBMediaController");
            if (!C) return "idle";
            const media = C.sharedInstance();
            if (media.isPlaying()) return "playing";
            try { if (media.hasTrack()) return "paused"; } catch (_) {}
            return "idle";
        } catch (e) { return "idle"; }
    }
    function ensureBannerHook() {
        if (bannerHooked) return;
        bannerHooked = true;
        try {
            hook("SBNotificationBannerDestination", "postNotificationRequest:forCoalescedNotification:", function (self, orig, request, coalesced) {
                try {
                    if (mayShow() && spec && spec.onBanner) spec.onBanner(api);
                } catch (e) {
                    if (!bannerErrorLogged) {
                        bannerErrorLogged = true;
                        logMsg("banner", String(e));
                    }
                }
                return orig(request, coalesced);
            });
        } catch (e) {
            if (!bannerErrorLogged) {
                bannerErrorLogged = true;
                logMsg("banner hook", String(e));
            }
        }
    }

    function defaults() {
        try { return cls("NSUserDefaults").standardUserDefaults(); }
        catch (e) { return null; }
    }
    function storeGet(key) {
        const d = defaults();
        if (!d) return null;
        try { return d.objectForKey_(key); } catch (e) { return null; }
    }
    function storeSet(key, value) {
        const d = defaults();
        if (!d) return;
        try { d.setObject_forKey_(value, key); d.synchronize(); } catch (e) { logMsg("store", String(e)); }
    }
    function storeDel(key) {
        const d = defaults();
        if (!d) return;
        try { d.removeObjectForKey_(key); d.synchronize(); } catch (_) {}
    }

    function viewFrame(v) {
        try { return v.frame(); } catch (e) { return [0, 0, 0, 0]; }
    }
    function convertToHost(v) {
        if (!host || !v) return null;
        try {
            const f = v.frame();
            const parent = v.superview();
            if (parent) return parent.convertRect_toView_(f, host);
            return f;
        } catch (e) {
            try { return v.frame(); } catch (_) { return null; }
        }
    }
    function findViews(name) {
        try { return views(name) || []; } catch (e) { return []; }
    }
    function dockRect() {
        const docks = findViews("SBFloatingDockPlatterView");
        if (docks.length) {
            const r = convertToHost(docks[0]);
            if (r) return r;
        }
        const s = screen();
        return [16, s.h - 96, s.w - 32, 80];
    }
    function iconRects() {
        const list = findViews("SBIconView");
        const out = [];
        for (let i = 0; i < list.length && out.length < 24; i++) {
            const r = convertToHost(list[i]);
            if (r && r[2] > 8 && r[3] > 8) out.push({ view: list[i], rect: r });
        }
        return out;
    }
    function snapshot(view) {
        try { return view.snapshotViewAfterScreenUpdates_(false); }
        catch (e) { return null; }
    }

    function makeView(frame, interactive) {
        const v = cls("UIView").alloc().initWithFrame_(frame);
        v.setUserInteractionEnabled_(!!interactive);
        v.setBackgroundColor_(cls("UIColor").clearColor());
        return v;
    }
    function makeImage(frame, name, interactive) {
        const v = cls("UIImageView").alloc().initWithFrame_(frame);
        v.setUserInteractionEnabled_(!!interactive);
        v.setBackgroundColor_(cls("UIColor").clearColor());
        const img = sprite(name, 0);
        if (img) v.setImage_(img);
        return v;
    }
    function makeLabel(frame, text, size) {
        const v = cls("UILabel").alloc().initWithFrame_(frame);
        v.setUserInteractionEnabled_(false);
        v.setText_(String(text || ""));
        v.setTextAlignment_(4);
        try { v.setTextColor_(color(1, 1, 1, 1)); } catch (_) {}
        try { v.setFont_(cls("UIFont").boldSystemFontOfSize_(size || 14)); } catch (_) {}
        try { v.setBackgroundColor_(color(0, 0, 0, 0.35)); } catch (_) {}
        return v;
    }
    function setSprite(view, name, frame) {
        const img = sprite(name, frame);
        if (img && view) view.setImage_(img);
    }
    function add(parent, child) {
        parent.addSubview_(child);
        return child;
    }

    function ensureGestureHook() {
        if (hooked) return;
        hooked = true;
        try {
            hook(GESTURE_CLASS, GESTURE_SEL, function (self, orig, recognizer) {
                if (!recognizer || !spec) return orig();
                let name = "";
                try { name = String(recognizer.name() || ""); } catch (_) { return orig(); }
                if (name.indexOf(spec.prefix) !== 0) return orig();
                try {
                    noteTap(name);
                    if (fullStop) return orig();
                    buzz();
                    if (name.length > 2 && name.slice(-2) === "-2") {
                        if (spec.onDoubleTap) spec.onDoubleTap(name.slice(0, -2), recognizer);
                        else if (spec.onGesture) spec.onGesture(name.slice(0, -2), recognizer);
                    } else if (spec.onGesture) spec.onGesture(name, recognizer);
                } catch (e) { logMsg("gesture", String(e)); }
                return orig();
            });
        } catch (e) { logMsg("hook", String(e)); }
    }

    function noteTap(name) {
        if (!name || (name.length > 2 && name.slice(-2) === "-2")) return;
        const now = Date.now();
        if (now - tapBurstAt > 2000) tapBurst = 0;
        tapBurstAt = now;
        tapBurst++;
        if (tapBurst >= 5) fullStopNow("5 taps");
    }
    function addTap(view, name) {
        if (!gestureTarget) gestureTarget = cls(GESTURE_CLASS).alloc();
        const rec = cls("UITapGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, GESTURE_SEL);
        rec.setName_(name);
        rec.setNumberOfTapsRequired_(1);
        rec.setCancelsTouchesInView_(true);
        rec.setDelaysTouchesEnded_(false);
        view.addGestureRecognizer_(rec);
        whenGone(rec, "setEnabled:", 0);
        const dbl = cls("UITapGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, GESTURE_SEL);
        dbl.setName_(name + "-2");
        dbl.setNumberOfTapsRequired_(2);
        dbl.setCancelsTouchesInView_(true);
        dbl.setDelaysTouchesEnded_(false);
        view.addGestureRecognizer_(dbl);
        whenGone(dbl, "setEnabled:", 0);
        return rec;
    }
    function addPan(view, name) {
        if (!gestureTarget) gestureTarget = cls(GESTURE_CLASS).alloc();
        const rec = cls("UIPanGestureRecognizer").alloc().call("initWithTarget:action:", gestureTarget, GESTURE_SEL);
        rec.setName_(name);
        rec.setCancelsTouchesInView_(true);
        view.addGestureRecognizer_(rec);
        whenGone(rec, "setEnabled:", 0);
        return rec;
    }

    function makeHost() {
        const s = screen();
        const app = cls("UIApplication").sharedApplication();
        let scene = null;
        try { scene = app.windowSceneManager().embeddedDisplayWindowScene(); } catch (_) {}
        const Window = cls("SBFTouchPassThroughWindow") || cls("UIWindow");
        host = (scene && cls("SBFTouchPassThroughWindow"))
            ? Window.alloc().call("initWithWindowScene:role:debugName:", scene, null, spec.name)
            : Window.alloc().initWithFrame_([0, 0, s.w, s.h]);
        host.call("setFrame:", [0, 0, s.w, s.h]);
        host.call("setWindowLevel:", 100000000);
        host.setBackgroundColor_(cls("UIColor").clearColor());
        host.setHidden_(false);
        whenGone(host, "setHidden:", 1);

        root = makeView([0, 0, s.w, s.h], false);
        host.addSubview_(root);
        whenGone(root, "setHidden:", 1);
        wash = makeView([0, 0, s.w, s.h], false);
        badge = makeLabel([s.w - 118, islandBand().safeTop, 108, 22], "", 11);
        stopChip = makeLabel([8, s.h - 46, 36, 28], "×", 16);
        stopChip.setUserInteractionEnabled_(true);
        root.addSubview_(wash);
        root.addSubview_(badge);
        root.addSubview_(stopChip);
        ornaments = [];
        const gulfColors = [[0.55, 0.18, 0.16], [0.86, 0.72, 0.32], [0.12, 0.38, 0.28], [0.55, 0.18, 0.16]];
        for (let i = 0; i < 4; i++) {
            const piece = makeView([10 + i * 14, s.h - 78, 10, 10], false);
            piece.setBackgroundColor_(color(gulfColors[i][0], gulfColors[i][1], gulfColors[i][2], 0.85));
            piece.setHidden_(true);
            root.addSubview_(piece);
            ornaments.push(piece);
        }
        addTap(stopChip, spec.prefix + "haltchip");
        applyChrome();
        ensureGestureHook();
        ensureBannerHook();
    }

    function clearTimers() {
        while (timers.length) {
            const stop = timers.pop();
            try { stop(); } catch (_) {}
        }
        if (stopTick) {
            try { stopTick(); } catch (_) {}
            stopTick = null;
        }
    }

    function teardown(reason) {
        gen++;
        clearTimers();
        stopMotion();
        releaseBattery();
        imageCache = {};
        try { if (spec && spec.onStop) spec.onStop(); } catch (e) { logMsg("stop", String(e)); }
        if (root) { try { root.setHidden_(true); root.removeFromSuperview(); } catch (_) {} root = null; }
        if (host) { try { host.setHidden_(true); host.removeFromSuperview(); } catch (_) {} host = null; }
        wash = badge = stopChip = null;
        ornaments = [];
        haptic = null;
        pausedPower = false;
        tapBurst = 0;
        gestureTarget = null;
        running = false;
        fading = false;
        capturedNow = false;
        if (reason) logMsg("teardown", reason);
    }

    function show() {
        if (running && host && root) return;
        if (!host || !root) makeHost();
        host.setHidden_(false);
        root.setHidden_(false);
        running = true;
        screenCaptured();
        if (!reduceMotion()) {
            try { root.setAlpha_(0.15); } catch (_) {}
            fading = true;
        }
        try { if (spec.onStart) spec.onStart(api); } catch (e) { logMsg("start", String(e)); }
        if (!stopTick && spec.interval) {
            stopTick = every(spec.interval, function () {
                if (panicOn()) { fullStopNow("panic"); return; }
                if (!mayShow()) { teardown("idle"); return; }
                if (onPref("pauseOnLowPower") && lowPowerOn()) {
                    if (root) { try { root.setHidden_(true); } catch (_) {} }
                    pausedPower = true;
                    return;
                }
                if (pausedPower) {
                    pausedPower = false;
                    if (root) { try { root.setHidden_(false); } catch (_) {} }
                    applyChrome();
                }
                screenCaptured();
                if (capturedNow !== capturedWas) {
                    capturedWas = capturedNow;
                    applySkin();
                }
                if (fading && root) {
                    fading = false;
                    applyChrome();
                }
                if (thermalHot() && spec.onHot) {
                    try { spec.onHot(api); } catch (e) { logMsg("hot", String(e)); }
                    return;
                }
                try { if (spec.onTick) spec.onTick(api); } catch (e) { logMsg("tick", String(e)); }
            });
        }
    }

    function fullStopNow(reason) {
        fullStop = true;
        sessionArmed = false;
        teardown(reason || "full stop");
        logMsg("full stop", reason || "");
    }

    function sync() {
        if (panicOn()) { fullStopNow("panic"); return; }
        if (!boolPref("enabled")) {
            fullStop = false;
            sessionArmed = false;
            teardown("disabled");
            return;
        }
        if (fullStop) { teardown("stopped"); return; }
        if (!mayShow()) {
            teardown("waiting for enable this session");
            return;
        }
        show();
    }

    const api = {
        screen: screen,
        island: islandBand,
        reduceMotion: reduceMotion,
        motionScale: motionScale,
        easeOut: easeOut,
        safeTop: function () { return islandBand().safeTop; },
        color: color,
        sprite: sprite,
        setSprite: setSprite,
        view: makeView,
        image: makeImage,
        label: makeLabel,
        add: add,
        tap: addTap,
        pan: addPan,
        later: later,
        loop: loop,
        battery: battery,
        charging: charging,
        hour: hourNow,
        hot: thermalHot,
        startMotion: startMotion,
        stopMotion: stopMotion,
        tilt: tilt,
        mediaPlaying: mediaPlaying,
        mediaState: mediaState,
        captured: screenCaptured,
        mood: pickMood,
        storeGet: storeGet,
        storeSet: storeSet,
        storeDel: storeDel,
        dock: dockRect,
        icons: iconRects,
        snapshot: snapshot,
        views: findViews,
        frame: viewFrame,
        convert: convertToHost,
        prefBool: boolPref,
        prefNum: numPref,
        prefStr: strPref,
        preset: preset,
        scaleSize: function (n) { return n * preset().size; },
        scaleSpeed: function (n) { return n * preset().speed; },
        occasion: occasionName,
        night: nightNow,
        lowPower: lowPowerOn,
        root: function () { return root; },
        host: function () { return host; },
        log: logMsg,
        stop: fullStopNow
    };

    function start(options) {
        spec = options;
        lastEnabled = boolPref("enabled");
        lastPanic = panicOn();
        onPrefs(function () {
            const en = boolPref("enabled");
            const pan = panicOn();
            if ((!lastEnabled && en && !pan) || (lastPanic && !pan && en)) {
                fullStop = false;
                sessionArmed = true;
            }
            lastEnabled = en;
            lastPanic = pan;
            if (running && mayShow() && !pan && en) {
                applyChrome();
                if (spec.onPrefs) {
                    try { spec.onPrefs(api); } catch (e) { logMsg("prefs", String(e)); }
                }
                return;
            }
            sync();
        });
        onSwitch(function (on) {
            if (!on) {
                sessionArmed = false;
                teardown("switch off");
            } else sync();
        });
        if (boolPref("resumeAfterInject") && boolPref("enabled") && !panicOn()) sessionArmed = true;
        sync();
        logMsg("ready", device.model, device.system, screen().w + "x" + screen().h);
    }

    return { start: start, api: api };
})();
