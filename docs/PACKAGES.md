# Packages

All 28 research ideas shipped as separate jinsb packages, version `1.0.1`. Package 29 is ER Power Saver `1.0.0`. 1.0.1 changes the shared image loader; see `docs/AUDIT.md`. None were skipped. Closest-safe notes are listed where the original idea asked for something the API cannot do cleanly.

Shared rules: Enable, resume after Inject, and Panic default off. No network. Overlays use a pass-through window. Device behaviour is untested.

| # | Id | Name | Status | Notes |
|---|---|---|---|---|
| 1 | `er-charge-brew` | Charge Brew | done | Scene plays when battery state changes to charging. Preview switch for filming. Does not change charging. |
| 2 | `er-island-eyes` | Island Eyes | done | Eyes sit under a calculated Island band. No camera. Manual vertical offset. |
| 3 | `er-screen-falcon` | Screen Falcon | done | Flies between visible `SBIconView` frames, or the Dock if none are found. Tap sends it to another perch. |
| 4 | `er-mischief-goose` | Mischief Goose | done | Starts only from **Start the goose**. Max 20 prints. Broom clears them. |
| 5 | `er-icon-pinball` | Icon Pinball | done, closest safe | Uses snapshot copies. Real icons stay in place and are not hidden. 20 second round, Stop button, Panic. |
| 6 | `er-dragon-egg` | Dragon Egg | done | Optional local stage save through `NSUserDefaults`. Clear switch included. Save is untested on device. |
| 7 | `er-dock-aquarium` | Dock Aquarium | done | Fish stay above the Dock unless **Allow fish over the Dock** is on. Default tank passes through except the fish themselves. |
| 8 | `er-mini-drummer` | Mini Drummer | done | Drum taps only. Media check uses `isPlaying` and does not read song titles. Silent switch. |
| 9 | `er-tiny-builders` | Tiny Builders | done | 3 to 5 ants, one timer. |
| 10 | `er-music-island` | Music Island Buddy | done | Polls `SBMediaController` `isPlaying`. Bars are decoration. |
| 11 | `er-island-portal` | Island Portal | done | 8 second scene. Does not move the real Island. |
| 12 | `er-desert-scene` | Desert Live Scene | done, closest safe | Drawn overlay, not a wallpaper replacement. Home/lock choice uses whether `CSCoverSheetView` is present. Clock overlap is untested. |
| 13 | `er-dock-garden` | Dock Garden | done | Plants sit above the Dock and hide if the Dock view is missing. |
| 14 | `er-lantern-lock` | Lantern Lock | done, closest safe | Shows while `CSCoverSheetView` is present. Does not touch the passcode UI. Date is local. |
| 15 | `er-magic-touch` | Magic Touch | done, closest safe | Default effects stay on this tweak's pad. Full-screen `hitTest` hook is off by default, always returns `orig()`, and skips when the cover sheet is present. |
| 16 | `er-pocket-weather` | Pocket Weather | done | 18 particles. Tilt is optional and stops with the scene. Cartoon paper, not real currency. |
| 17 | `er-focus-dallah` | Focus Dallah | done | End time uses `Date.now()`. Does not block apps. 1 minute option is for filming. |
| 18 | `er-water-buddy` | Water Buddy | done | Count stays in memory unless save is on. Hidden while the cover sheet is present. |
| 19 | `er-battery-face` | Battery Face | done | Sits beside `STUIStatusBarBatteryView` when that view exists, otherwise a top-right fallback. Does not change the battery value. |
| 20 | `er-decision-wheel` | Decision Wheel | done | Options stay in the tweak prefs. Close button. |
| 21 | `er-creator-stage` | Creator Stage | done | Countdown and optional name only. No camera, mic, or screen recording. |
| 22 | `er-icon-dance` | Icon Dance | done | Saves and restores transforms on stop. Do not run with another icon-moving tweak. Sudden jinsb close needs a respring check on device. |
| 23 | `er-shadow-thief` | Shadow Thief | done | Snapshot copy only. Real icon stays. Copy is dropped on the cover sheet or Panic. Snapshot is not saved. |
| 24 | `er-sneaky-stickers` | Sneaky Stickers | done | Joke stickers, not system alerts. Auto-clear after 30 seconds. |
| 25 | `er-date-catch` | Date Catch | done | Board appears only after the game starts. Local best can be cleared. |
| 26 | `er-bubble-pop` | Bubble Pop | done | Reuses 8 bubble views. 20 second round. |
| 27 | `er-star-memory` | Star Memory | done | `after` callbacks carry a generation token so a stopped round ignores old flashes. |
| 28 | `er-pixel-snake` | Pixel Snake | done | Board and buttons stay inside the panel. Best score save is optional. |
| 29 | `er-power-saver` | ER Power Saver · موفر الطاقة | done | Turns off decorative parallax, blur generation, Dock glass, and folder blur. Does not change refresh rate. See `docs/POWER_SAVER.md`. |

## Feasibility

No idea was dropped. The four closest-safe versions are Icon Pinball, Desert Live Scene, Lantern Lock, and Magic Touch, for the reasons in the table.
