# Development mode 1.2.0

Round 2 on branch `cursor/er-dev-polish-646d`. Device behaviour is untested.

## jinsb checks

- Image load stays on `NSData.alloc().initWithBase64EncodedString:options:` plus `UIImage.imageWithData:`.
- `NSCalendar` is a local class in `RLLocalClasses.h`. The script creates it with `alloc().initWithCalendarIdentifier_("islamic-umalqura")` and reads month/day with `component:fromDate:`. If that init fails, a fixed table for 2027–2030 is used.
- Low Power Mode is read only: `NSProcessInfo.processInfo().isLowPowerModeEnabled`.
- Bridge calls that are not inside a hook run on SpringBoard's main queue (`Bridge.m`). `UIImpactFeedbackGenerator` `initWithStyle:`, `prepare`, and `impactOccurred` take an integer or no arguments, and no blocks. The haptic pref is off by default. It has not been tried on a phone.

## Fallback occasion dates

These are published Umm al-Qura expectations, not moon sighting:

| Year | Ramadan | Eid al-Fitr | Eid al-Adha |
|---|---|---|---|
| 2027 | 2027-02-08 to 2027-03-08 | 2027-03-09 to 2027-03-11 | 2027-05-16 to 2027-05-19 |
| 2028 | 2028-01-28 to 2028-02-25 | 2028-02-26 to 2028-02-28 | 2028-05-05 to 2028-05-08 |
| 2029 | 2029-01-16 to 2029-02-13 | 2029-02-14 to 2029-02-16 | 2029-04-24 to 2029-04-27 |
| 2030 | 2030-01-05 to 2030-02-03 | 2030-02-04 to 2030-02-06 | 2030-04-13 to 2030-04-16 |

Saudi Founding Day is 22 February. Saudi National Day is 23 September. Both use the Gregorian calendar.

## Applied

- Top 5 sprites redrawn at a larger pixel grid, with more frames.
- Preset Calm / Playful / TikTok changes size, speed, and intensity.
- Day/night wash follows the local hour. Pref on by default.
- Occasion badge and wash. Pref on by default.
- Tap and double-tap on pet views. The root view stays non-interactive, so touches outside those views pass through.
- Low Power Mode hides the overlay and the timer stays up so it can resume.
- Five taps on the × chip stop the package. Enable and Show again stay off, so a reboot does not start an overlay.
- Pref titles and descriptions are English and Arabic.
