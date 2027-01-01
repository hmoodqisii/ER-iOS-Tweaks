/* ER runtime. tools/build.py prepends this to every package script.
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
    const timers = [];

    function boolPref(key) { return pref(key) === true; }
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
    function applyChrome() {
        if (!root) return;
        const opacity = Math.max(0.2, Math.min(1, numPref("opacity", 100) / 100));
        try { root.setAlpha_(opacity); } catch (_) {}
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
        v.setTextAlignment_(1);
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
                    if (spec.onGesture) spec.onGesture(name, recognizer);
                } catch (e) { logMsg("gesture", String(e)); }
                return orig();
            });
        } catch (e) { logMsg("hook", String(e)); }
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
        applyChrome();
        ensureGestureHook();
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
        gestureTarget = null;
        running = false;
        if (reason) logMsg("teardown", reason);
    }

    function show() {
        if (running && host && root) return;
        if (!host || !root) makeHost();
        host.setHidden_(false);
        root.setHidden_(false);
        running = true;
        try { if (spec.onStart) spec.onStart(api); } catch (e) { logMsg("start", String(e)); }
        if (!stopTick && spec.interval) {
            stopTick = every(spec.interval, function () {
                if (panicOn()) { fullStopNow("panic"); return; }
                if (!mayShow()) { teardown("idle"); return; }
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
