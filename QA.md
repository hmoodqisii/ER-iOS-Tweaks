# ER iOS Tweaks QA report

Date: 2027-01-01  
Environment: Linux cloud agent, no iPhone attached.  
PASS means the listed command succeeded here. Device behaviour is **UNTESTED**.

Version: 1.2.0 on branch `cursor/er-dev-polish-646d`.

## Commands

```
python3 tools/generate_assets.py
python3 tools/make_previews.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node --expose-gc tests/perf/run.js
```

## Results

| Test | Result | Evidence |
|---|---|---|
| 28 packages in `repo.json` at 1.2.0 | PASS | `tools/qa.py` 1652 passed, 0 failed |
| Bilingual prefs, preset, day/night, occasions, low power, haptic default off | PASS | `tools/qa.py` |
| SHA-256 matches exact package bytes | PASS | package files have no trailing newline |
| Package size | PASS | smallest 30955 bytes, largest `er-charge-brew` 52711 bytes |
| Mock idle, Inject wait, Panic, switch off | PASS | `tools/mock_runtime.js` |
| Mock Low Power pause and resume | PASS | overlay hides, timer stays, overlay returns |
| Mock five-tap stop | PASS | × chip, 5 taps, timers and overlay gone |
| Mock Ramadan label and Founding Day fallback | PASS | Hijri month 9, and calendar init failure on 2027-02-22 |
| Mock haptic off by default, on when pref is on | PASS | mock only |
| Perf, heap, isolation, SE / standard / Pro Max / Air | PASS | 253 passed, 0 failed; worst tick p95 0.490 ms |
| Overlay, charging, Hijri, Low Power, haptics on a phone | UNTESTED | needs iPhone + jinsb |
| Live Pages download | blocked | Pages was off |

## On-device checklist

1. Enable Pages, add the source, install one package, confirm no checksum error.
2. Inject with Enable off: nothing should appear.
3. Enable the tweak. Five taps on × should stop it. Panic should also stop it.
4. Turn on Low Power Mode: overlay should hide. Turn it off: overlay should return.
5. On a Ramadan date, the badge should say رمضان unless Occasion skins is off.
6. Island Eyes should look toward a tap. Goose should flee on tap.
7. Haptic stays off unless the pref is on. Confirm SpringBoard does not log a haptic error.
8. Do not enable two tweaks that both move icons or cover the Dock.

## SHA-256

Hashes are in `repo.json` and `dist/SHA256SUMS`. Pages is still off, so live Pages files cannot be checked. Raw branch files can be checked after push.
