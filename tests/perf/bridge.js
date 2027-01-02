"use strict";

/** Mock of the jinsb SpringBoard JS bridge. Not an iPhone. */

function createBridge(options = {}) {
  const state = {
    now: 0,
    hour: options.hour ?? 14,
    year: options.year ?? 2027,
    month: options.month ?? 1,
    day: options.day ?? 1,
    hijriMonth: options.hijriMonth ?? 7,
    hijriDay: options.hijriDay ?? 22,
    hijriOK: options.hijriOK !== false,
    lowPower: !!options.lowPower,
    hapticCalls: 0,
    batteryLevel: options.batteryLevel ?? 0.82,
    batteryState: options.batteryState ?? 1,
    batteryMonitoring: false,
    mediaPlaying: !!options.mediaPlaying,
    hasTrack: !!options.hasTrack || !!options.mediaPlaying,
    captured: !!options.captured,
    locked: !!options.locked,
    statusHidden: false,
    thermal: options.thermal ?? 0,
    reduceMotion: !!options.reduceMotion,
    tilt: options.tilt || { x: 0, y: -0.2, z: -0.9 },
    store: {},
    prefs: Object.assign(
      { enabled: false, resumeAfterInject: false, panic: false },
      options.prefs || {}
    ),
    device: {
      model: options.model || "iPhone18,4",
      system: "27.0.1",
      width: options.width || 420,
      height: options.height || 912,
      scale: options.scale || 3,
      duo: false,
    },
    logs: [],
    hooks: [],
    timers: [],
    gone: [],
    views: [],
    recognizers: [],
    prefsFns: [],
    switchFns: [],
    bridgeCalls: 0,
    imageDecodes: 0,
    nextId: 1,
    transforms: [],
  };

  function nid() { return state.nextId++; }
  function rawOf(v) { return v && v.__raw ? v.__raw : v; }

  function makeObj(cls, extra = {}) {
    return wrap({
      __id: nid(),
      __cls: cls,
      _hidden: false,
      _frame: [0, 0, 0, 0],
      _subs: [],
      _alpha: 1,
      _name: "",
      _text: "",
      _enabled: true,
      _image: null,
      _superview: null,
      _removed: false,
      _transform: [1, 0, 0, 1, 0, 0],
      _user: true,
      _motion: [],
      _parallax: true,
      _wallAnim: true,
      _sample: true,
      _blurGen: true,
      _glass: true,
      ...extra,
    });
  }

  function wrap(obj) {
    return new Proxy(obj, {
      get(t, k) {
        if (k === "__h") return t.__cls;
        if (k === "__raw") return t;
        if (k === "call") return (sel, ...a) => send(t, String(sel), a);
        if (k === "toJSON") return undefined;
        if (typeof k !== "string") return undefined;
        return (...a) => send(t, k, a);
      },
    });
  }

  const deviceObj = makeObj("UIDevice");
  const motionData = makeObj("CMAccelerometerData");

  const ALLOWED = new Set([
    "alloc", "init", "initWithFrame:", "initWithWindowScene:", "initWithWindowScene:role:debugName:", "initWithTarget:action:",
    "initWithBase64EncodedString:options:", "imageWithData:", "dataWithBase64EncodedString:options:",
    "sharedApplication", "sharedInstance", "currentDevice", "currentCalendar", "date", "clearColor",
    "connectedScenes", "allObjects", "activationState", "session", "role", "windowLevel",
    "windowScene", "isKindOfClass:",
    "setRootViewController:", "view", "anyObject", "objectAtIndex:",
    "iconManager", "rootFolderController", "rootFolderView",
    "iconListViewCount", "leadingCustomPageCount", "currentPageIndex",
    "setCurrentPageIndex:animated:", "_updatePageControlNumberOfPages",
    "setNeedsLayout", "layoutIfNeeded",
    "refreshSupportedButtons", "quickActionsViewIfLoaded",
    "setTimeAlpha:subtitleAlpha:", "_updateLabelAlpha", "setProminentDisplayViewController:", "setDateView:",
    "isUILocked", "coverSheetContext", "statusBarController", "coverSheetView", "fakeStatusBar",
    "setStatusBarHidden:forReason:", "setStatusBarAlpha:style:legibilitySettings:",
    "updateStatusBarForLockScreenComeback", "updateStatusBarForLockScreenTeardown",
    "_setFakeStatusBarEnabled:", "_updateStatusBar", "_updateLockState", "lockState",
    "backgroundView", "_applyGlass", "coverSheetViewController", "isMainPageVisible",
    "mainPageContentViewController", "combinedListViewController", "valueForKey:",
    "hasVisibleContent", "isEditing", "hitTest:withEvent:", "locationInView:",
    "_simulateLockButtonPress", "isKindOfClass:",
    "standardUserDefaults", "processInfo", "mainScreen", "windowSceneManager", "embeddedDisplayWindowScene",
    "setFrame:", "frame", "setHidden:", "hidden", "isHidden", "setAlpha:", "alpha", "setName:", "name", "view", "state",
    "setText:", "text", "setTransform:", "transform", "setUserInteractionEnabled:", "setNumberOfTapsRequired:",
    "setCancelsTouchesInView:", "setDelaysTouchesEnded:", "setBackgroundColor:", "setWindowLevel:",
    "setTextColor:", "setTextAlignment:", "textAlignment", "setFont:", "setImage:", "synchronize", "setEnabled:", "layer",
    "setNumberOfLines:", "numberOfLines",
    "setBorderWidth:", "setCornerRadius:", "setMasksToBounds:", "superview", "addSubview:", "removeFromSuperview",
    "addGestureRecognizer:", "locationInView:", "convertRect:toView:", "snapshotViewAfterScreenUpdates:",
    "component:fromDate:", "setBatteryMonitoringEnabled:", "isBatteryMonitoringEnabled", "batteryLevel",
    "batteryState", "thermalState", "isPlaying", "hasTrack", "isCaptured", "startAccelerometerUpdates", "stopAccelerometerUpdates",
    "accelerometerData", "acceleration", "objectForKey:", "setObject:forKey:", "removeObjectForKey:",
    "colorWithRed:green:blue:alpha:", "boldSystemFontOfSize:", "systemFontOfSize:", "bounds",
    "isReduceMotionEnabled", "isLowPowerModeEnabled", "initWithCalendarIdentifier:",
    "initWithStyle:", "prepare", "impactOccurred",
    "class", "className", "subviews", "motionEffects", "addMotionEffect:", "removeMotionEffect:",
    "parallaxEnabled", "setParallaxEnabled:", "_removeParallax", "_addParallax",
    "wallpaperAnimationEnabled", "setWallpaperAnimationEnabled:",
    "continuousColorSamplingEnabled", "setContinuousColorSamplingEnabled:",
    "setGeneratesBlurredImages:", "_stopGeneratingBlurredImages", "_startGeneratingBlurredImages",
    "sbh_hasGlass", "sbh_removeGlass", "sbh_applyDockGlass",
    "setIconLabelAlpha:", "iconLabelAlpha", "accessoryView",
    "setHidden:forReason:withAnimationSettings:",
    "respondsToSelector:",
    "bezierPathWithRoundedRect:cornerRadius:", "CGPath", "CGColor",
    "setPath:", "setFillColor:", "setStrokeColor:", "setLineWidth:", "setLineCap:", "bounds", "setAnchorPoint:", "setPosition:",
    "setLineJoin:", "setLineDashPattern:", "setLineDashPhase:", "setStrokeEnd:",
    "setShadowOpacity:", "setShadowRadius:", "setShadowOffset:", "setShadowColor:",
    "setShadowPath:", "setContentsScale:", "setAllowsEdgeAntialiasing:", "setOpacity:",
    "setShouldRasterize:", "setRasterizationScale:", "begin", "commit", "setDisableActions:",
    "emitterCell", "setBirthRate:", "setLifetime:", "setVelocity:", "setScale:", "setColor:",
    "setEmitterCells:", "setEmitterPosition:", "setEmitterShape:", "setEmitterSize:",
    "setMask:", "setColors:", "setLocations:", "setStartPoint:", "setEndPoint:", "setType:",
    "setTimingFunction:", "functionWithName:", "scale",
    "addSublayer:", "removeFromSuperlayer", "removeAllAnimations",
    "animationWithKeyPath:", "setFromValue:", "setToValue:", "setDuration:",
    "setRepeatCount:", "setRemovedOnCompletion:", "setAutoreverses:", "addAnimation:forKey:",
  ]);

  function send(t, sel, a) {
    state.bridgeCalls++;
    const raw = String(sel);
    // Match jinsb Script.m selector_for: a name with ":" is used as written.
    // "_" becomes ":" only when the name ends with "_". Own underscores stay
    // (sbh_removeGlass, _removeParallax).
    let s = raw;
    if (!raw.includes(":") && raw.includes("_") && raw.endsWith("_")) {
      s = raw.replace(/_/g, ":");
    }
    if (s === "dataWithBase64EncodedString:options:") {
      throw new Error("no method dataWithBase64EncodedString_options:");
    }
    if (!ALLOWED.has(s)) throw new Error("no method " + s);
    if (s === "alloc") return makeObj(t.__cls);
    if (
      s === "sharedApplication" || s === "sharedInstance" || s === "currentDevice" ||
      s === "currentCalendar" || s === "date" || s === "clearColor" ||
      s === "standardUserDefaults" || s === "processInfo" || s === "mainScreen"
    ) return makeObj(t.__cls + "." + s);
    if (s === "windowSceneManager") return makeObj("mgr");
    if (s === "embeddedDisplayWindowScene") return makeObj("scene");
    if (s === "initWithCalendarIdentifier:") {
      if (!state.hijriOK) throw new Error("no method initWithCalendarIdentifier:");
      t._hijri = String(a[0] || "") === "islamic-umalqura";
      return wrap(t);
    }
    if (s === "initWithStyle:") {
      t._style = a[0];
      return wrap(t);
    }
    if (s.startsWith("initWithFrame") || s.startsWith("initWithWindowScene") || s === "init" || s.startsWith("initWithTarget:action")) {
      if (a[0] && Array.isArray(a[0])) t._frame = a[0].slice();
      if (s.startsWith("initWithWindowScene") && a[0]) t._scene = rawOf(a[0]);
      if (!state.views.includes(t) && (t.__cls === "UIView" || t.__cls === "UIImageView" || t.__cls === "UILabel" || t.__cls === "UIWindow" || t.__cls === "SBFTouchPassThroughWindow" || t.__cls === "UIViewController")) {
        state.views.push(t);
      }
      return wrap(t);
    }
    if (s.startsWith("setFrame") || s === "setFrame:") { t._frame = (a[0] || []).slice(); return; }
    if (s === "frame") return t._frame.slice();
    if (s.startsWith("setHidden")) { t._hidden = !!a[0]; return; }
    if (s === "hidden" || s === "isHidden") return t._hidden;
    if (s.startsWith("setAlpha")) { t._alpha = Number(a[0]); return; }
    if (s === "alpha") return t._alpha;
    if (s.startsWith("setName")) { t._name = String(a[0] || ""); return; }
    if (s === "name") return t._name;
    if (s === "view") {
      if (t._view) return wrap(t._view);
      if (t.__cls === "UIViewController") {
        const root = makeObj("UIView").__raw;
        root._frame = [0, 0, state.device.width, state.device.height];
        t._view = root;
        state.views.push(root);
        return wrap(root);
      }
      return null;
    }
    if (s === "state") return t._state || 0;
    if (s.startsWith("setText:") || s === "setText:") { t._text = String(a[0] || ""); return; }
    if (s === "setNumberOfLines:" || s.startsWith("setNumberOfLines")) { t._lines = Number(a[0]); return; }
    if (s === "numberOfLines") return t._lines || 1;
    if (s === "text") return t._text;
    if (s.startsWith("setTextAlignment") || s === "setTextAlignment:") { t._align = Number(a[0]); return; }
    if (s === "textAlignment") return t._align;
    if (s.startsWith("setTransform")) {
      t._transform = (a[0] || t._transform).slice();
      state.transforms.push({ id: t.__id, value: t._transform.slice() });
      return;
    }
    if (s === "transform") return t._transform.slice();
    if (s.startsWith("setUserInteractionEnabled")) { t._user = !!a[0]; return; }
    if (s.startsWith("setWindowLevel")) { t._level = Number(a[0]); return; }
    if (s === "windowLevel") return t._level || 0;
    if (s === "connectedScenes") {
      if (!state.scene) state.scene = makeObj("UIWindowScene").__raw;
      return makeObj("NSSet", { _scenes: [state.scene] });
    }
    if (s === "allObjects") return (t._scenes || []).map((scene) => wrap(scene));
    if (s === "activationState") return t._activation == null ? 0 : t._activation;
    if (s === "windowScene") return t._scene ? wrap(t._scene) : (state.scene ? wrap(state.scene) : null);
    if (s === "isKindOfClass:" || s.startsWith("isKindOfClass")) {
      const want = a[0] && (a[0].__cls || (a[0].__raw && a[0].__raw.__cls) || "");
      return !want || t.__cls === want || (want === "UIWindowScene" && t.__cls === "UIWindowScene");
    }
    if (s === "iconManager" || s === "rootFolderController" || s === "rootFolderView") return makeObj(t.__cls + "." + s);
    if (s === "iconListViewCount") return 3;
    if (s === "leadingCustomPageCount") return 0;
    if (s === "currentPageIndex") return state.pageIndex == null ? 3 : state.pageIndex;
    if (s === "setCurrentPageIndex:animated:" || s.startsWith("setCurrentPageIndex")) { state.pageIndex = Number(a[0]); return; }
    if (s === "_updatePageControlNumberOfPages" || s === "setNeedsLayout" || s === "layoutIfNeeded") return;
    if (s === "refreshSupportedButtons") { state.buttonRefresh = (state.buttonRefresh || 0) + 1; return; }
    if (s === "quickActionsViewIfLoaded") return makeObj("CSQuickActionsView");
    if (s === "session") return makeObj("UISceneSession");
    if (s === "role") return "UIWindowSceneSessionRoleApplication";
    if (s === "setRootViewController:" || s.startsWith("setRootViewController")) {
      t._root = rawOf(a[0]);
      return;
    }
    if (
      s.startsWith("setNumberOfTapsRequired") || s.startsWith("setCancelsTouchesInView") ||
      s.startsWith("setDelaysTouchesEnded") || s.startsWith("setTextColor") ||
      s.startsWith("setTextAlignment") || s.startsWith("setFont") ||
      s.startsWith("setImage") || s.startsWith("synchronize")
    ) {
      if (s.startsWith("setImage")) t._image = a[0];
      return;
    }
    if (s.startsWith("setBackgroundColor")) { t._bg = a[0]; return; }
    if (s.startsWith("setEnabled")) { t._enabled = !!a[0]; return; }
    if (s === "layer") return makeObj("CALayer");
    if (s.startsWith("setBorderWidth") || s.startsWith("setCornerRadius") || s.startsWith("setMasksToBounds")) return;
    if (s === "superview") return t._superview ? wrap(t._superview) : null;
    if (s === "addSubview:" || s.startsWith("addSubview")) {
      const child = rawOf(a[0]);
      if (child) {
        child._superview = t;
        t._subs.push(child);
        child._removed = false;
        if (!state.views.includes(child)) state.views.push(child);
      }
      return;
    }
    if (s === "removeFromSuperview") {
      t._removed = true;
      t._hidden = true;
      if (t._superview) t._superview._subs = t._superview._subs.filter((v) => v !== t);
      t._superview = null;
      for (const child of t._subs.slice()) {
        child._removed = true;
        child._superview = null;
      }
      t._subs = [];
      return;
    }
    if (s === "addGestureRecognizer:" || s.startsWith("addGestureRecognizer")) {
      const rec = rawOf(a[0]);
      if (rec) {
        rec._view = t;
        state.recognizers.push(rec);
      }
      return;
    }
    if (s === "anyObject") return (t._items || [])[0] ? wrap(t._items[0]) : null;
    if (s.startsWith("objectAtIndex")) return (t._items || [])[Number(a[0])] ? wrap(t._items[Number(a[0])]) : null;
    if (s.startsWith("locationInView")) {
      const point = t._point || state.touchPoint;
      return point ? point.slice() : [state.device.width * 0.4, state.device.height * 0.6];
    }
    if (s === "bounds") return [0, 0, t._frame[2], t._frame[3]];
    if (s.startsWith("convertRect:toView") || s.startsWith("convertRect")) {
      const rect = (a[0] || [0, 0, t._frame[2], t._frame[3]]).slice();
      let x = rect[0];
      let y = rect[1];
      let node = t;
      while (node) {
        x += node._frame[0];
        y += node._frame[1];
        node = node._superview;
      }
      const dest = rawOf(a[1]);
      let dx = 0;
      let dy = 0;
      node = dest;
      while (node) {
        dx += node._frame[0];
        dy += node._frame[1];
        node = node._superview;
      }
      return [x - dx, y - dy, rect[2], rect[3]];
    }
    if (s.startsWith("snapshotViewAfterScreenUpdates")) {
      const snap = makeObj("UIView");
      snap._frame = t._frame.slice();
      state.views.push(snap.__raw || snap);
      return snap;
    }
    if (s === "initWithBase64EncodedString:options:") {
      state.imageDecodes++;
      t._b64 = a[0];
      return wrap(t);
    }
    if (s.startsWith("imageWithData")) return makeObj("UIImage", { _data: a[0] });
    if (s.startsWith("component:fromDate") || s.startsWith("component")) {
      const unit = Number(a[0]);
      if (t._hijri) {
        if (unit === 8) return state.hijriMonth;
        if (unit === 16) return state.hijriDay;
        return 1448;
      }
      if (unit === 4) return state.year;
      if (unit === 8) return state.month;
      if (unit === 16) return state.day;
      if (unit === 32) return state.hour;
      return state.hour;
    }
    if (s === "isLowPowerModeEnabled") return !!state.lowPower;
    if (s === "prepare") return;
    if (s === "impactOccurred") { state.hapticCalls++; return; }
    if (s.startsWith("setBatteryMonitoringEnabled")) { state.batteryMonitoring = !!a[0]; return; }
    if (s === "isBatteryMonitoringEnabled") return state.batteryMonitoring;
    if (s === "batteryLevel") return state.batteryLevel;
    if (s === "batteryState") return state.batteryState;
    if (s === "thermalState") return state.thermal;
    if (s === "isPlaying") return state.mediaPlaying;
    if (s === "hasTrack") return !!state.hasTrack;
    if (s === "isCaptured") return !!state.captured;
    if (s === "startAccelerometerUpdates" || s === "stopAccelerometerUpdates") return;
    if (s === "accelerometerData") return motionData;
    if (s === "acceleration") return [state.tilt.x, state.tilt.y, state.tilt.z];
    if (s.startsWith("objectForKey")) return state.store[a[0]] ?? null;
    if (s.startsWith("setObject:forKey")) { state.store[a[1]] = a[0]; return; }
    if (s.startsWith("removeObjectForKey")) { delete state.store[a[0]]; return; }
    if (s.startsWith("colorWithRed:green:blue:alpha")) return makeObj("UIColor", { _rgba: [Number(a[0]), Number(a[1]), Number(a[2]), Number(a[3])] });
    if (s.startsWith("boldSystemFontOfSize") || s.startsWith("systemFontOfSize")) return makeObj("UIFont");
    if (s === "bounds") return [0, 0, state.device.width, state.device.height];
    if (s === "isReduceMotionEnabled") return !!state.reduceMotion;
    if (s === "scale") return state.device.scale;
    if (s === "class" || s === "className") return t.__cls;
    if (s === "subviews") return (t._subs || []).map(wrap);
    if (s === "motionEffects") return (t._motion || []).slice();
    if (s === "addMotionEffect:" || s.startsWith("addMotionEffect")) {
      const effect = rawOf(a[0]);
      if (effect && !(t._motion || []).includes(effect)) t._motion.push(effect);
      state.motionAdds = (state.motionAdds || 0) + 1;
      return;
    }
    if (s === "removeMotionEffect:" || s.startsWith("removeMotionEffect")) {
      const effect = rawOf(a[0]);
      t._motion = (t._motion || []).filter((item) => item !== effect);
      state.motionRemoves = (state.motionRemoves || 0) + 1;
      return;
    }
    if (s === "parallaxEnabled") return !!t._parallax;
    if (s === "setParallaxEnabled:" || s.startsWith("setParallaxEnabled")) {
      t._parallax = !!a[0];
      if (!t._parallax) state.parallaxOff = (state.parallaxOff || 0) + 1;
      return;
    }
    if (s === "_removeParallax") { t._parallax = false; return; }
    if (s === "_addParallax") { t._parallax = true; return; }
    if (s === "wallpaperAnimationEnabled") return !!t._wallAnim;
    if (s === "setWallpaperAnimationEnabled:" || s.startsWith("setWallpaperAnimationEnabled")) { t._wallAnim = !!a[0]; return; }
    if (s === "continuousColorSamplingEnabled") return !!t._sample;
    if (s === "setContinuousColorSamplingEnabled:" || s.startsWith("setContinuousColorSamplingEnabled")) {
      t._sample = !!a[0];
      if (!t._sample) state.samplingOff = (state.samplingOff || 0) + 1;
      return;
    }
    if (s === "setGeneratesBlurredImages:" || s.startsWith("setGeneratesBlurredImages")) {
      t._blurGen = !!a[0];
      if (!t._blurGen) state.blurGenOff = (state.blurGenOff || 0) + 1;
      return;
    }
    if (s === "_stopGeneratingBlurredImages") { t._blurGen = false; return; }
    if (s === "_startGeneratingBlurredImages") { t._blurGen = true; return; }
    if (s === "sbh_hasGlass") return !!t._glass;
    if (s === "sbh_removeGlass") { t._glass = false; state.dockCleared = (state.dockCleared || 0) + 1; return; }
    if (s === "sbh_applyDockGlass") { t._glass = true; return; }
    if (s === "backgroundView") return t._background ? wrap(t._background) : null;
    if (s === "_applyGlass") {
      if (t._background) t._background._glass = true;
      t._glass = true;
      return;
    }
    if (s === "coverSheetViewController" || s === "mainPageContentViewController" || s === "combinedListViewController") return makeObj(t.__cls + "." + s);
    if (s === "isMainPageVisible") return true;
    if (s === "isUILocked") return !!state.locked;
    if (s === "coverSheetContext" || s === "statusBarController" || s === "coverSheetView") return makeObj(t.__cls + "." + s);
    if (s === "fakeStatusBar") return state.fakeStatusBar ? wrap(state.fakeStatusBar) : null;
    if (s === "setTimeAlpha:subtitleAlpha:" || s.startsWith("setTimeAlpha")) {
      t._timeAlpha = Number(a[0]);
      t._subtitleAlpha = Number(a[1]);
      return;
    }
    if (s === "_updateLabelAlpha" || s === "setProminentDisplayViewController:" || s === "setDateView:" || s === "_updateStatusBar" || s === "updateStatusBarForLockScreenComeback" || s === "updateStatusBarForLockScreenTeardown" || s === "_setFakeStatusBarEnabled:" || s === "_updateLockState" || s === "setStatusBarAlpha:style:legibilitySettings:") return;
    if (s === "setStatusBarHidden:forReason:" || s.startsWith("setStatusBarHidden")) {
      state.statusHidden = !!a[0];
      return;
    }
    if (s === "lockState") return state.locked ? 1 : 0;
    if (s === "valueForKey:" || s.startsWith("valueForKey")) return makeObj("list");
    if (s === "hasVisibleContent") return !!state.lockNotifications;
    if (s === "isEditing") return false;
    if (s === "hitTest:withEvent:" || s.startsWith("hitTest")) return wrap(t);
    if (s === "_simulateLockButtonPress") { state.lockedByTap = true; return; }
    if (s === "setIconLabelAlpha:" || s.startsWith("setIconLabelAlpha")) {
      t._labelAlpha = Number(a[0]);
      state.labelAlpha = t._labelAlpha;
      return;
    }
    if (s === "iconLabelAlpha") return t._labelAlpha == null ? 1 : t._labelAlpha;
    if (s === "accessoryView") {
      if (t._badge) return wrap(t._badge);
      return null;
    }
    if (s === "respondsToSelector:") return true;
    if (s === "setHidden:forReason:withAnimationSettings:") {
      t._hidden = !!a[0];
      t._hideReason = a[1];
      if (t._hidden) state.homeBarsHidden = (state.homeBarsHidden || 0) + 1;
      return;
    }
    if (s === "bezierPathWithRoundedRect:cornerRadius:") {
      t._path = a[0];
      t._radius = a[1];
      return wrap(t);
    }
    if (s === "CGPath") {
      const path = makeObj("CGPath").__raw;
      path._path = t._path ? t._path.slice() : null;
      return wrap(path);
    }
    if (s === "CGColor") {
      const color = makeObj("CGColor").__raw;
      color._rgba = t._rgba ? t._rgba.slice() : null;
      return wrap(color);
    }
    if (s === "functionWithName:") return makeObj("CAMediaTimingFunction");
    if (s === "animationWithKeyPath:") {
      t._keyPath = a[0];
      state.animations = state.animations || [];
      return wrap(t);
    }
    if (
      s === "setPath:" || s === "setFillColor:" || s === "setStrokeColor:" || s === "setLineWidth:" ||
      s === "setLineCap:" || s === "setLineJoin:" || s === "setLineDashPattern:" ||
      s === "setLineDashPhase:" || s === "setStrokeEnd:" ||
      s === "setShadowOpacity:" || s === "setShadowRadius:" || s === "setShadowOffset:" ||
      s === "setShadowColor:" || s === "setShadowPath:" || s === "setContentsScale:" ||
      s === "setAllowsEdgeAntialiasing:" || s === "setOpacity:" || s === "setMask:" ||
      s === "setColors:" || s === "setLocations:" || s === "setStartPoint:" ||
      s === "setEndPoint:" || s === "setType:" || s === "setTimingFunction:" ||
      s === "setFromValue:" || s === "setToValue:" || s === "setDuration:" ||
      s === "setRepeatCount:" || s === "setRemovedOnCompletion:" || s === "setAutoreverses:"
    ) {
      t._last = a[0];
      if (s === "setRepeatCount:") state.repeatCount = a[0];
      if (s === "setStrokeEnd:") state.strokeEnd = a[0];
      if (s === "setContentsScale:") state.contentsScale = a[0];
      if (s === "setType:") state.gradientType = a[0];
      if (s === "setMask:") {
        state.masked = true;
        // القناع طبقة في الشجرة، والتests تحتاج تشوفها.
        const mask = rawOf(a[0]);
        state.layers = state.layers || [];
        if (mask) mask._parent = t;
        if (mask && !state.layers.includes(mask)) state.layers.push(mask);
      }
      if (s === "setColors:") t._colors = a[0];
      if (s === "setStrokeColor:") t._stroke = a[0];
      if (s === "setPath:") {
        const path = rawOf(a[0]);
        t._pathRect = path && path._path ? path._path.slice() : null;
      }
      if (s === "setLineWidth:") t._lineWidth = Number(a[0]);
      if (s === "setLineDashPattern:") t._dash = a[0] ? a[0].slice() : null;
      if (s === "setOpacity:") t._opacity = Number(a[0]);
      return;
    }
    if (s === "addSublayer:") {
      state.layers = state.layers || [];
      const layer = rawOf(a[0]);
      if (layer) {
        layer._removedLayer = false;
        layer._parent = t;
        state.layers.push(layer);
      }
      return;
    }
    if (s === "addAnimation:forKey:") {
      state.animations = state.animations || [];
      const anim = rawOf(a[0]);
      state.animations.push({ key: a[1], keyPath: anim ? anim._keyPath : null, repeat: state.repeatCount, layer: t.__id });
      return;
    }
    if (s === "begin" || s === "commit") return;
    if (s === "setDisableActions:" || s.startsWith("setDisableActions")) { state.disableActions = !!a[0]; return; }
    if (s === "removeFromSuperlayer" || s === "removeAllAnimations") {
      if (s === "removeFromSuperlayer") {
        t._removedLayer = true;
        state.layers = (state.layers || []).filter((layer) => layer !== t && !layer._removedLayer);
      }
      if (s === "removeAllAnimations") {
        state.animations = (state.animations || []).filter((anim) => anim.layer !== t.__id);
      }
      return;
    }
    throw new Error("no method " + s);
  }

  function seedHome() {
    const dock = makeObj(options.dockClass || "SBFloatingDockPlatterView");
    const dockRaw = dock.__raw || dock;
    dockRaw._frame = [18, state.device.height - 92, state.device.width - 36, 78];
    if ((options.dockClass || "") === "SBDockView") {
      const glass = makeObj("UIView").__raw;
      glass._glass = true;
      glass._frame = dockRaw._frame.slice();
      dockRaw._background = glass;
      state.views.push(glass);
    }
    state.views.push(dockRaw);
    for (let i = 0; i < 8; i++) {
      const icon = makeObj("SBIconView");
      const col = i % 4;
      const row = Math.floor(i / 4);
      icon._frame = [28 + col * 90, 180 + row * 110, 64, 64];
      icon._labelAlpha = 1;
      if (i < 2) {
        const badge = makeObj("SBIconBadgeView").__raw;
        badge._frame = [48, -4, 18, 18];
        badge._hidden = false;
        badge._alpha = 1;
        icon._badge = badge;
        state.views.push(badge);
      }
      state.views.push(icon);
    }
    const clock = makeObj("STUIStatusBarStringView");
    clock._frame = [180, 16, 60, 18];
    clock._text = "9:41";
    state.views.push(clock);
    const battery = makeObj("STUIStatusBarBatteryView");
    battery._frame = [state.device.width - 54, 18, 28, 14];
    state.views.push(battery);
    const cover = makeObj("CSCoverSheetView");
    cover._frame = [0, 0, state.device.width, state.device.height];
    cover._hidden = !options.locked;
    state.views.push(cover);
    const lockClock = makeObj("SBFLockScreenDateView");
    lockClock._frame = [40, 80, state.device.width - 80, 120];
    lockClock._timeAlpha = 1;
    lockClock._subtitleAlpha = 1;
    state.views.push(lockClock);
    const fakeBar = makeObj("CSCoverSheetFakeStatusBar");
    fakeBar._frame = [0, 0, state.device.width, 54];
    fakeBar._hidden = false;
    state.fakeStatusBar = fakeBar.__raw || fakeBar;
    state.views.push(fakeBar);
    const home = makeObj("SBHomeScreenWindow");
    home._frame = [0, 0, state.device.width, state.device.height];
    state.views.push(home);
    state.homeWindow = home.__raw || home;
    const dots = makeObj("SBIconListPageControl");
    dots._frame = [160, 780, 100, 20];
    dots._hidden = false;
    state.views.push(dots);
    const grabber = makeObj("SBHomeGrabberView");
    grabber._frame = [(state.device.width - 140) / 2, state.device.height - 18, 140, 5];
    state.views.push(grabber);
    const lockButtons = makeObj("CSQuickActionsView");
    lockButtons._frame = [24, state.device.height - 120, state.device.width - 48, 64];
    state.views.push(lockButtons);
    const lockBar = makeObj("CSHomeAffordanceView");
    lockBar._frame = [(state.device.width - 140) / 2, state.device.height - 18, 140, 5];
    state.views.push(lockBar);
    const islandWin = makeObj("SBSystemApertureWindow").__raw;
    islandWin._frame = [0, 0, state.device.width, state.device.height];
    state.views.push(islandWin);
    const island = makeObj("SBSystemApertureContainerView").__raw;
    const islandW = options.islandWidth || 125.33;
    const islandH = options.islandHeight || 36.67;
    const islandY = options.islandY == null ? 20 : options.islandY;
    island._frame = [options.islandX == null ? (state.device.width - islandW) / 2 : options.islandX, islandY, islandW, islandH];
    island._superview = islandWin;
    islandWin._subs.push(island);
    state.views.push(island);
    state.island = island;
    const curtain = makeObj("_SBSystemApertureMagiciansCurtainView").__raw;
    curtain._frame = island._frame.slice();
    curtain._superview = islandWin;
    islandWin._subs.push(curtain);
    state.views.push(curtain);
    const gain = makeObj("_SBGainMapView").__raw;
    gain._frame = [0, 0, island._frame[2], island._frame[3]];
    gain._superview = curtain;
    curtain._subs.push(gain);
    state.views.push(gain);
    state.curtain = curtain;
    state.gain = gain;
    if (options.powerSaver) seedPowerSaver();
  }
  function seedPowerSaver() {
    const wallRaw = makeObj(options.wallpaperClass || "SBFWallpaperView").__raw;
    wallRaw._frame = [0, 0, state.device.width, state.device.height];
    wallRaw._parallax = true;
    wallRaw._wallAnim = true;
    wallRaw._sample = true;
    wallRaw._blurGen = true;
    wallRaw._motion = [makeObj("UIInterpolatingMotionEffect").__raw];
    if (state.homeWindow) {
      wallRaw._superview = state.homeWindow;
      state.homeWindow._subs.push(wallRaw);
    }
    state.views.push(wallRaw);
    for (const view of state.views) {
      const raw = view.__raw || view;
      if (raw.__cls === "SBIconView") {
        raw._motion = [makeObj("UIInterpolatingMotionEffect").__raw];
      }
      if (raw.__cls === "SBFloatingDockPlatterView") {
        raw._glass = true;
        if (state.homeWindow && !raw._superview) {
          raw._superview = state.homeWindow;
          state.homeWindow._subs.push(raw);
        }
        const shadow = makeObj("UIImageView").__raw;
        shadow._superview = raw;
        raw._subs.push(shadow);
        state.views.push(shadow);
      }
    }
    const folder = makeObj("SBFolderBackgroundView").__raw;
    folder._frame = [20, 160, state.device.width - 40, 280];
    const folderBlur = makeObj("UIVisualEffectView").__raw;
    folderBlur._superview = folder;
    folder._subs.push(folderBlur);
    state.views.push(folder);
    state.views.push(folderBlur);
    const iconBlur = makeObj("SBIconBlurryBackgroundView").__raw;
    iconBlur._frame = [28, 180, 64, 64];
    state.views.push(iconBlur);
    const effect = makeObj("SBWallpaperEffectView").__raw;
    effect._frame = [0, 0, state.device.width, state.device.height];
    state.views.push(effect);
    const notes = makeObj("NCNotificationListView").__raw;
    notes._frame = [0, 80, state.device.width, 400];
    const noteBlur = makeObj("UIVisualEffectView").__raw;
    noteBlur._superview = notes;
    notes._subs.push(noteBlur);
    state.views.push(notes);
    state.views.push(noteBlur);
    state.displayLinkTouched = 0;
  }
  if (options.home !== false) seedHome();

  function liveViews() {
    return state.views.filter((v) => !v._removed && (v._superview || v.__cls === "SBFTouchPassThroughWindow" || v.__cls === "UIWindow") && !v._hidden);
  }
  function attachedOverlay() {
    return state.views.filter((v) => !v._removed && v._superview);
  }
  function liveTimers() {
    return state.timers.filter((t) => !t.cancelled);
  }

  const api = {
    state,
    liveViews,
    attachedOverlay,
    liveTimers,
    setPref(key, value) {
      state.prefs[key] = value;
      for (const fn of state.prefsFns) fn();
    },
    setSwitch(on) {
      for (const fn of state.switchFns) fn(!!on);
    },
    fireTouch(phase, x, y) {
      const sel = "touches" + phase.charAt(0).toUpperCase() + phase.slice(1) + ":withEvent:";
      const hooks = state.hooks.filter((h) => h.sel === sel);
      if (!hooks.length) throw new Error("no touch hook " + sel);
      state.touchPoint = [x, y];
      const touch = makeObj("UITouch").__raw;
      touch._point = [x, y];
      const set = makeObj("NSSet", { _items: [touch] });
      for (const h of hooks) h.fn(null, () => {}, set, null);
      return hooks.length;
    },
    fireGesture(name, extra = {}) {
      const rec = state.recognizers.find((r) => r._name === name && !r._removed);
      if (!rec) throw new Error("missing recognizer " + name);
      rec._state = extra.state ?? 3;
      const hook = state.hooks.find((h) => h.sel.indexOf("captureButton") !== -1) || state.hooks[0];
      if (!hook) throw new Error("no hook");
      hook.fn(null, () => {}, wrap(rec));
    },
    advance(ms, onTick) {
      const end = state.now + ms;
      let guard = 0;
      while (state.now < end && guard++ < 200000) {
        let next = end;
        for (const t of state.timers) {
          if (!t.cancelled && t.next <= next) next = t.next;
        }
        state.now = next;
        for (const t of state.timers) {
          if (t.cancelled || t.next > state.now) continue;
          const t0 = process.hrtime.bigint();
          t.fn();
          const dt = Number(process.hrtime.bigint() - t0) / 1e6;
          if (onTick) onTick(dt, t);
          if (t.repeat) t.next += t.interval;
          else t.cancelled = true;
        }
      }
    },
    contextExtras() {
      return {
        device: state.device,
        log: (...a) => state.logs.push(a.map(String).join(" ")),
        pref: (k) => state.prefs[k],
        onPrefs: (fn) => state.prefsFns.push(fn),
        onSwitch: (fn) => state.switchFns.push(fn),
        after: (sec, fn) => {
          const interval = Math.max(20, sec * 1000);
          state.timers.push({ fn, interval, next: state.now + interval, repeat: false, cancelled: false });
        },
        every: (sec, fn) => {
          const interval = Math.max(20, sec * 1000);
          const timer = { fn, interval, next: state.now + interval, repeat: true, cancelled: false };
          state.timers.push(timer);
          return () => { timer.cancelled = true; };
        },
        whenGone: (obj, sel, arg) => { state.gone.push({ obj, sel, arg }); },
        views: (name) => state.views.filter((v) => {
          const raw = v.__raw || v;
          if (raw._removed) return false;
          if (name === "UIWindow") return /Window$/.test(raw.__cls);
          return raw.__cls === name;
        }).map((v) => wrap(v.__raw || v)),
        traffic: () => {
          state.trafficGot = (state.trafficGot || 1000) + 4096;
          state.trafficSent = (state.trafficSent || 500) + 1024;
          return [state.trafficGot, state.trafficSent];
        },
        hook: (c, sel, fn) => { state.hooks.push({ c, sel, fn }); return true; },
        always: (c, sel, val) => {
          state.always = state.always || [];
          const row = { c, sel, val, on: true };
          state.always.push(row);
          return (on) => { row.on = !!on; };
        },
        cls: (name) => makeObj(name, { __isClass: true }),
      };
    },
  };
  return api;
}

module.exports = { createBridge };
