# ER iOS Tweaks QA report

Date: 2027-01-01  
Environment: Linux cloud agent, no iPhone attached.  
PASS means the listed command succeeded here. Device behaviour is **UNTESTED**.

jinsb checked: `34306/jinsb` main `f1e25e5ee4fb78f3885a9bccd2a8663400762269`.  
Package limit in `Sources.m`: 2 MiB. Index limit: 8 MiB. Checksum is SHA-256 of the downloaded package bytes.

## Commands

```
python3 tools/generate_assets.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node --expose-gc tests/perf/run.js
```

## Results

| Test | Result | Evidence |
|---|---|---|
| 28 packages in `repo.json` | PASS | `tools/qa.py` 713 passed, 0 failed |
| PNG frames exist for every package | PASS | 176 PNG frames under `assets/sprites/` |
| SHA-256 matches exact package bytes | PASS | package files have no trailing newline |
| Each package under 1 MB | PASS | largest `er-charge-brew` 27654 bytes |
| Enable / resume / Panic default off | PASS | `tools/qa.py` |
| JS syntax, source and built script | PASS | `node --check` |
| Image loader uses `initWithBase64EncodedString:options:` | PASS | `tools/qa.py`; device result still UNTESTED |
| Mock bridge rejects `dataWithBase64EncodedString:options:` | PASS | `tools/mock_runtime.js` |
| Mock idle, Inject wait, Panic, switch off | PASS | `tools/mock_runtime.js` 196 passed, 0 failed |
| Perf and teardown budgets | PASS | 140 passed, 0 failed; worst tick p95 0.416 ms |
| Overlay, charging, Island, Dock, lock, tilt, media | UNTESTED | needs iPhone + jinsb |
| Live Pages download | blocked | Pages was off; see README |
| `er-power-saver` QA, strict mock, 4 sizes, isolation | PASS | `tools/qa.py` 819 passed; `tests/power_saver/run.js` 63 passed; mock 236 passed; perf 145 passed |
| Power Saver battery percent | UNTESTED | mock counts avoided work only; see `docs/POWER_SAVER.md` |

## On-device checklist

1. Enable Pages, add the source, install one package, confirm no checksum error.
2. Inject with Enable off: nothing should appear.
3. Enable the tweak. Confirm it draws. Turn Panic on: overlay and timers gone.
4. Leave Enable on, Inject again with resume off: it should wait.
5. Charge Brew: unplug and plug the charger. Confirm charging settings did not change.
6. Island Eyes: check the gap under the Island on iPhone Air, including when the Island expands.
7. Screen Falcon: Dock perch, icon pages, tap to fly, charging burqa.
8. Mischief Goose: start, wait for the broom, confirm prints are gone. Panic mid-walk.
9. Icon Pinball: original icons stay, copies disappear after 20 s, Stop, lock, Panic.
10. Icon Dance: transforms return after 5 s, disable, and Panic. Kill jinsb mid-dance and respring.
11. Magic Touch full-screen hook stays off unless enabled; lock screen should not keep effects.
12. Lantern Lock and Desert Scene: clock and passcode stay usable.
13. Run one overlay for 15–30 minutes and watch heat.
14. Do not enable two tweaks that both move icons or cover the Dock.

## SHA-256

Hashes are in `repo.json` and `dist/SHA256SUMS`. They must be checked again against the live Pages file after Pages is serving the merged `main`.
