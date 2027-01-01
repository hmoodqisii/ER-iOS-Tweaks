# Bridge audit

Date: 2027-01-01  
jinsb: `34306/jinsb` main `f1e25e5ee4fb78f3885a9bccd2a8663400762269` (2.3.2).  
Device evidence used here: the owner's ScreenCat 1.1.1 log from iPhone Air, iOS 27.0.1, jinsb 2.3.2. That log is from the sister project, not from an ER package run. ER packages themselves have **not** been run on a phone.

Status words:

- **OK**: the call matches a form jinsb's bridge or a bundled tweak uses, and the argument types can be marshalled.
- **broken**: the device log or the bridge rules show the call does not resolve.
- **risky**: the selector can be sent, but the class is private, the result is untested on device, or a failure would be harmful if it is not guarded.

## Bridge rules

| Rule | Evidence |
|---|---|
| `_` becomes `:`. A name with `:` is used as written. The bridge tries combinations the object responds to, otherwise it keeps the fallback selector. | `jinsb/Script.m` lines 175-196 |
| A missing method throws `no method <selector>`. | `jinsb/Script.m` lines 198-203 |
| The proxy looks up the method on the remote class. A class object uses its metaclass, so class methods are instance methods of that metaclass. | `jinsb/Bridge.m` lines 138-144 and 589-597 |
| Structs are flat number arrays. `CGRect` is `[x, y, width, height]`. | `source_template/README.md` lines 32-34; `jinsb/Script.m` lines 151-168 |
| Blocks cannot be passed from a script. | `source_template/README.md` lines 36-38; `jinsb/Script.m` line 160 |
| A method may use at most 8 integer and 8 floating-point registers. | `source_template/README.md` line 38; `jinsb/Bridge.m` lines 195-196 |
| `views("Name")` returns at most 512 views of that class. A missing class returns an empty list. | `jinsb/Bridge.m` lines 775-776 |
| `every` minimum is 0.02 s, rests while the display is off, and returns a stop function. `after` does not return a cancel function. | `jinsb/Script.m` lines 391-403 |
| `whenGone` stores a selector and one whole-number argument. The table holds 512 messages. The selector field is 40 bytes. | `jinsb/Script.m` line 390; `jinsb/Hook.m` line 563 |
| A hook runs on the main thread and costs about a millisecond. It must return the method result when the method has one. | `source_template/README.md` lines 24 and 36-38 |
| Package limit 2 MiB. A listed sha256 must match the downloaded bytes. | `jinsb/Sources.m` lines 11 and 181-182 |
| Pref kinds are switch, slider, text, choice, note. | `jinsb/Sources.m` lines 208-230; `source_template/README.md` |

Issue search on `34306/jinsb` found log-flood reports, including issue 59 (`nonexistent -backgroundView`, floods log and causes lag) and issue 65 (`has no method activeColor`, repeated). Those match the ScreenCat image flood: a missing method logged on every tick.

## Image loading

| Call | Status | Evidence |
|---|---|---|
| `cls("NSData").dataWithBase64EncodedString_options_(b64, 0)` | **broken** in 1.0.0 | ScreenCat log, every image line: `Error: no method dataWithBase64EncodedString_options:`. The logged selector still has an underscore before `options`, which is the fallback from `Script.m` line 196 when `respondsToSelector:` rejects the mapped name. |
| `cls("NSData").alloc().initWithBase64EncodedString_options_(b64, 0)` | **OK** as the replacement | `jinsb/KeyboardStyle.m` line 47 uses this exact form. |
| `cls("UIImage").imageWithData_(data)` | **OK** | Same KeyboardStyle line 47. |

1.0.0 called the broken class method from the shared runtime, then logged the error on every failed frame. All 28 packages embed that runtime, so all 28 were affected. 1.0.1 switches to the KeyboardStyle form, caches a failed frame, and logs the image error once.

## Shared runtime calls

Every package uses this runtime. Package scripts do not call `NSData` themselves.

| Call | Kind | Status | Evidence / note |
|---|---|---|---|
| `cls("NSData")`, `alloc`, `initWithBase64EncodedString_options_` | class + instance | OK in 1.0.1 | KeyboardStyle.m line 47. `init` family is handled in `Bridge.m` lines 208-211. |
| `cls("UIImage").imageWithData_` | class | OK | KeyboardStyle.m line 47. |
| `cls("UIColor").colorWithRed_green_blue_alpha_` | class | OK | KeyboardStyle.m line 45. Four floating arguments, under the register limit. |
| `cls("UIColor").clearColor` | class | OK | No-argument class method. Used as the fallback if the colour call throws. |
| `cls("UIFont").boldSystemFontOfSize_` | class | risky | Public UIKit method, not used by the bundled JS tweaks read here. The runtime catches a failure and leaves the default font. |
| `cls("UIView")`, `UIImageView`, `UILabel` `alloc().initWithFrame_` | instance init | OK | KeyboardStyle.m line 57 uses `initWithFrame_([0, 0, w, h])`. `CGRect` marshalling is documented. |
| `setFrame_`, `frame`, `setHidden_`, `setAlpha_`, `setBackgroundColor_`, `setUserInteractionEnabled_`, `addSubview_`, `removeFromSuperview`, `setImage_`, `setText_`, `setTextAlignment_`, `setTextColor_`, `setFont_` | instance | OK | Public UIView/UILabel/UIImageView methods. Struct args are arrays. |
| `layer().setCornerRadius_` | instance | OK | Public CALayer method. Used by Island Portal and Bubble Pop. |
| `setTransform_` | instance | OK for marshalling, risky for Icon Dance | `CGAffineTransform` flattens to 6 numbers (`Script.m` lines 167-168). Icon Dance writes transforms onto SpringBoard icons. `whenGone` cannot restore a struct, so a killed jinsb process needs a respring check. |
| `convertRect_toView_` | instance | risky | Public UIView method. Depends on `superview()` and a live host window. Failure falls back to the raw frame. |
| `snapshotViewAfterScreenUpdates_` | instance | risky | Public UIView method. Used by Icon Pinball and Shadow Thief. Untested on device. A nil snapshot falls back to a plain view. |
| `cls("UIApplication").sharedApplication` | class | OK | Standard singleton. |
| `windowSceneManager().embeddedDisplayWindowScene` | instance | risky | Private SpringBoard selectors. The runtime catches failure and falls back to `initWithFrame_`. |
| `SBFTouchPassThroughWindow` `initWithWindowScene:role:debugName:` | class + init | risky | Private class. ScreenCat used the same window. If the class is missing, the runtime uses `UIWindow`. Not re-tested on the ER packages. |
| `setWindowLevel:`, `setFrame:` via `call` | instance | OK | Names already contain `:`, so `Script.m` line 189 uses them as written. |
| `UITapGestureRecognizer` / `UIPanGestureRecognizer` `initWithTarget:action:` | init | OK | Target is an allocated object. The action is a selector string, which `from_js` accepts for type `:`. `Script.m` line 164. |
| `setName_`, `name`, `setNumberOfTapsRequired_`, `setCancelsTouchesInView_`, `setDelaysTouchesEnded_`, `addGestureRecognizer_`, `locationInView_`, `state`, `view` | instance | OK | Public gesture methods. `locationInView:` returns `CGPoint`. |
| hook `SBCaptureHardwareButton` `_captureButtonGestureRecognizerAction:` | hook | risky | The ScreenCat device log shows this hook installed on the owner's phone. The handler returns `orig()` for names that are not ours. Other packages that hook the same method must ignore foreign gesture names. |
| `cls("UIDevice").currentDevice`, `batteryLevel`, `batteryState`, `setBatteryMonitoringEnabled_`, `isBatteryMonitoringEnabled` | class + instance | risky | Public UIDevice API. The runtime saves the previous monitoring flag when it can read it, and turns monitoring back off only if it was off. Untested on device. |
| `NSCalendar.currentCalendar().component_fromDate_(32, NSDate.date())` | class + instance | OK | `32` is `NSCalendarUnitHour`. The result is a number. |
| `NSProcessInfo.processInfo().thermalState` | class + instance | risky | Public API. Failure returns "not hot". |
| `CMMotionManager` `alloc().init`, `startAccelerometerUpdates`, `stopAccelerometerUpdates`, `accelerometerData().acceleration` | instance | risky | Polling avoids a block callback, which scripts cannot pass. `CMAcceleration` is a struct and should come back as three numbers. Untested. Used by Icon Pinball, Pocket Weather, and Date Catch. |
| `SBMediaController.sharedInstance().isPlaying` | class + instance | risky | Private class. Mini Drummer and Music Island Buddy catch failure and treat media as stopped. They do not read song titles. |
| `NSUserDefaults.standardUserDefaults`, `objectForKey_`, `setObject_forKey_`, `removeObjectForKey_`, `synchronize` | class + instance | risky | Local only, and only when a save switch is on. Untested. Used by Dragon Egg, Water Buddy, Date Catch, Pixel Snake. |
| `views("SBIconView")`, `views("SBFloatingDockPlatterView")` | views | OK | LabelFade and the Hello example use `SBIconView`. ClearDock uses `SBFloatingDockPlatterView`. A missing class yields `[]` (`Bridge.m` line 776). |
| `views("CSCoverSheetView")`, `views("STUIStatusBarBatteryView")` | views | risky | Private class names. Empty list means "not found", and the package uses a fallback or hides itself. Untested. |
| `every` / `after` / `pref` / `onPrefs` / `onSwitch` / `whenGone` / `log` / `device` | JS API | OK | Documented in `source_template/README.md`. All package timers are at least 0.05 s. |
| `whenGone(host, "setHidden:", 1)`, `whenGone(root, "removeFromSuperview", 0)`, `whenGone(recognizer, "setEnabled:", 0)` | cleanup | OK | Whole-number arguments. One host and one root, plus a small number of recognizers, under the 512 cap. |

## Package scripts

No package script calls `NSData` or `UIImage` directly. Each one uses `ER.start` and the helpers above. Extra calls are ordinary view updates listed in the table.

| Package | Extra calls beyond the runtime | Status |
|---|---|---|
| Charge Brew | `setFrame_`, `setHidden_` | OK. Image load was broken in 1.0.0 through the runtime. |
| Island Eyes | `setFrame_`, `setHidden_`, `setBackgroundColor_` | OK. Island position is calculated, not read from a private Island class. |
| Screen Falcon | `setFrame_`, `setHidden_` | risky only because icon and Dock frames are device layout. |
| Mischief Goose | `setFrame_`, `setHidden_` | OK. |
| Icon Pinball | snapshot, `CMMotionManager`, `setFrame_` | risky. Snapshots and tilt are untested. Real icons are not moved. |
| Dragon Egg | `NSUserDefaults` through the runtime | risky save path, off by default. |
| Dock Aquarium | `setAlpha_`, `setFrame_` | OK. |
| Mini Drummer | `SBMediaController.isPlaying` through the runtime | risky private media check. |
| Tiny Builders | `setAlpha_`, `setFrame_` | OK. |
| Music Island Buddy | `SBMediaController.isPlaying` | risky private media check. |
| Island Portal | `layer().setCornerRadius_` | OK. |
| Desert Live Scene | `views("CSCoverSheetView")` | risky lock detection. |
| Dock Garden | `views("SBFloatingDockPlatterView")` | OK. |
| Lantern Lock | `views("CSCoverSheetView")` | risky lock detection. |
| Magic Touch | optional hook `UIWindow` `hitTest:withEvent:` | risky. Off by default. The hook returns `orig()`'s result. `hitTest` is frequent, which the README warns about. |
| Pocket Weather | `CMMotionManager` | risky tilt path, optional. |
| Focus Dallah | `setText_` | OK. |
| Water Buddy | `views("CSCoverSheetView")`, optional defaults | risky. |
| Battery Face | `views("STUIStatusBarBatteryView")` | risky. Falls back to a top-right position. |
| Decision Wheel | `setTransform_` | OK for marshalling. |
| Creator Stage | `setText_`, `setHidden_` | OK. |
| Icon Dance | `transform`, `setTransform_` on `SBIconView` | risky. Restores saved transforms on stop. Sudden jinsb close is untested. |
| Shadow Thief | snapshot, `views("CSCoverSheetView")` | risky. |
| Sneaky Stickers | `setUserInteractionEnabled_` | OK. |
| Date Catch | pan `locationInView_`, optional motion | risky tilt path. |
| Bubble Pop | `layer().setCornerRadius_` | OK. |
| Star Memory | `setAlpha_` | OK. `after` callbacks use a generation token because `after` cannot be cancelled. |
| Pixel Snake | `setText_`, optional defaults | OK. |

## repo.json and prefs

`repo.json` lists 28 packages with `id`, `version`, `file`, and `sha256`. That is the shape `jinsb/Sources.m` reads (`Sources.h` comment, and install at lines 160-182).

Every package pref list uses only the five kinds in `Sources.m` lines 208-230. `enabled`, `resumeAfterInject`, and `panic` default to false on all 28. Slider min/max and choice defaults match their options.

## What 1.0.1 changes

- Shared runtime image load: broken class method replaced with KeyboardStyle's `alloc` / `initWithBase64EncodedString:options:` / `imageWithData:`.
- Failed image loads are cached and logged once.
- Mock bridge rejects `dataWithBase64EncodedString:options:` and any selector it does not implement.
- All 28 packages rebuilt as 1.0.1 because every package embeds the runtime.

No other call was proven broken by the device log. The risky calls above stay guarded and marked untested.
