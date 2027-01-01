# ER Power Saver · موفر الطاقة

Package `er-power-saver` version `1.0.0`. Target: jinsb on iOS 27.0–27.2.1.

This tweak turns off decorative SpringBoard work. It does **not** lower the display refresh rate or ProMotion. It does **not** change Reduce Motion, Reduce Transparency, or Low Power Mode. A mock cannot measure battery. The numbers below are counts of work the mock skipped.

## What it can turn off

Each item has its own switch. All of those switches default **off**. **Recommended preset** defaults **on**, and turns on the safe set when Enable is on.

| Toggle | What it does | Recommended | Status |
|---|---|---|---|
| Wallpaper parallax | `SBFWallpaperView` `setParallaxEnabled: false` and removes motion effects | yes | done |
| Icon tilt motion | Removes `UIMotionEffect` from `SBIconView` | yes | done |
| Wallpaper blur generation | `setGeneratesBlurredImages: false` | yes | done |
| Continuous colour sampling | `setContinuousColorSamplingEnabled: false` | yes | done |
| Dock glass | Same `sbh_removeGlass` path as jinsb ClearDock | yes | done |
| Folder blur | Hides `SBFolderBackgroundView` | yes | done |
| Icon blurry backgrounds | Hides `SBIconBlurryBackgroundView` | yes | done |
| Live wallpaper animation | `setWallpaperAnimationEnabled: false` (instant freeze) | no | done, extra |
| Dock shadow | Hides the platter `UIImageView` shadow, same idea as ClearDock | no | done, extra |
| Wallpaper effect views | Hides `SBWallpaperEffectView` | no | done, extra |
| App switcher blur | Hides `SBSwitcherWallpaperEffectView` if that class exists | no | done, extra |
| Notification list blur | Hides blur children only. The list itself stays visible | no | done, extra |

Restore: disable, Panic, tweak switch off, or `whenGone`. Motion-effect objects cannot be passed through `whenGone`, so a killed jinsb process needs a respring to put parallax fully back.

## Skipped, and why

| Idea | Why it is not in the tweak |
|---|---|
| Lower refresh rate / ProMotion / `CADisplayLink` | Forbidden. Replacing an animation with a slower one is also forbidden. |
| Reduce Motion, Reduce Transparency, Low Power Mode | System settings. Documented below. The tweak does not write them. |
| Home-screen icon jiggle | Needed while editing icons. Not idle decoration. |
| App launch / close zoom | UIKit animation methods take blocks. jinsb scripts cannot pass blocks. Skipping them badly can break launches. |
| Notification banner springs | Same block limit. |
| Widget idle animations | WidgetKit content is not a SpringBoard view this script can pause safely. |
| Dynamic Island idle shimmer | The idle pill is a display gain-map fill, not a decorative loop this API can isolate without breaking Live Activities. |
| `CAEmitterLayer` particles | `views()` lists `UIView` classes. No safe SpringBoard particle view was identified. |
| Page dots | Negligible energy. Cosmetic only. |
| Always-On Display, brightness, live wallpaper files | Those are Settings choices, not SpringBoard hooks. |

## Energy, honestly

Parallax and depth redraw while the screen is on and the phone moves. Live blur is expensive: Apple’s WWDC graphics notes describe several GPU passes per `UIVisualEffectView`. Colour sampling and live wallpaper animation also keep SpringBoard busy.

None of that is a measured battery percentage. Screen brightness, radios, and the apps you use dominate a charge cycle. This tweak can only skip the decorative work listed above.

Settings that can help, and that this tweak will not change:

1. Settings → Accessibility → Motion → Reduce Motion
2. Settings → Accessibility → Display & Text Size → Reduce Transparency
3. Settings → Battery → Low Power Mode
4. Lock Screen customise → turn off Perspective Zoom / Depth Effect
5. Use a still wallpaper instead of a live or spatial one

## Device checklist

Nothing in this repo has been run on a phone. Use this list on a device.

1. Add the source, install **ER Power Saver · موفر الطاقة**, confirm no checksum error.
2. Inject with Enable off. Home Screen, Dock, folders, and lock screen should look unchanged.
3. Turn Enable on. Leave Recommended on. Tilt the phone: wallpaper and icons should stop sliding. Open a folder and look at the Dock glass.
4. Confirm app launch, unlock, notifications, and Control Center still work.
5. Frame rate: Settings → Accessibility → Motion is unchanged. If you have a frame-rate overlay, swipe the Home Screen and confirm FPS is the same as before the tweak.
6. Panic on: parallax, Dock glass, and folder blur return. Or turn Enable off.
7. Leave Enable on, Inject again with **Apply again after Inject / respring** off: effects should wait.
8. Battery, same phone, same brightness, Low Power off:
   - Day A: tweak off. Settings → Battery, note the start percent. Do a fixed 20 minute routine: lock, unlock, Home Screen tilt for 2 minutes, open and close one folder, open Control Center, sit on Home Screen.
   - Day B: Enable + Recommended, same routine, same start percent if you can.
   - Compare the Battery screen. A small difference is possible. A large claimed saving from this mock is not evidence.
9. Do not run this with another tweak that also strips Dock glass.

## Mock measurement

`node tests/power_saver/run.js` counts parallax flags cleared, motion effects removed, blur views hidden, and Dock glass removals. `displayLink` stays 0. That is avoided work in the mock, not battery life.
