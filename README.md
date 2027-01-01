# ER iOS Tweaks

28 SpringBoard tweaks packaged as a **jinsb source**, version 1.2.0. This is JSON + JavaScript. It is not a Cydia or Sileo repo, and jinsb itself is not modified.

Preview GIFs are in `previews/`. They are drawings of the pixel frames, not recordings from a phone.

Target: jinsb on **iOS 27.0–27.2.1**. Nothing in this repo has been run on a real iPhone.

Source URL, after GitHub Pages is serving `main`:

`https://hmoodqisii.github.io/ER-iOS-Tweaks`

## Add the source

1. Open jinsb → **Sources**.
2. Add `https://hmoodqisii.github.io/ER-iOS-Tweaks`.
3. Install one package. Do not turn on several tweaks that draw on the same Dock, Island, or icons at once.
4. Tap **Inject**.
5. Open the tweak settings and turn on **Enable this tweak**.

Until **Enable** is on, the package draws nothing. After a new Inject or respring it stays hidden unless **Show again after Inject / respring** is on.

Each package also has **Overlay opacity**, **Respect Reduce Motion**, a **Preset** (Calm / Playful / TikTok), day/night colours, occasion skins, and Low Power pause. Reduce Motion follows the iPhone setting when the bridge can read it. Low Power Mode is only read. No system setting is written.

Five taps on the × chip stop that package. Panic still removes the overlay.

## Panic and recovery

1. Turn on **Panic — stop now and remove every overlay**.
2. Or turn off **Enable this tweak**.
3. Or switch the tweak off in jinsb, or uninstall it.
4. Close jinsb or respring.

Panic stops timers, stops motion updates, restores battery monitoring if this tweak turned it on, and removes the overlay. Icon Dance also puts icon transforms back when Panic, disable, or the tweak switch runs. If jinsb is killed in the middle of Icon Dance, a respring is the recovery path, because `whenGone` can only send a whole-number message.

## Packages

See [docs/PACKAGES.md](docs/PACKAGES.md). Build order starts with Charge Brew, Island Eyes, Screen Falcon, Mischief Goose, and Icon Pinball, then the other 23.

## Build and QA

```
python3 -m pip install pillow
python3 tools/generate_assets.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node --expose-gc tests/perf/run.js
```

SHA-256 in `repo.json` is the hash of the exact package bytes on disk. Those package files have no trailing newline, matching jinsb `tools/make_source.py`.

## GitHub Pages

This repo is public and Pages was **off** when the source was built. After merge, the owner should open **Settings → Pages** and set:

- Source: **Deploy from a branch**
- Branch: **main**
- Folder: **/ (root)**

Or set Source to **GitHub Actions** so `.github/workflows/pages.yml` can publish. Until that switch is on, `https://hmoodqisii.github.io/ER-iOS-Tweaks` will not serve `repo.json`.

## العربية

هذا مصدر **jinsb** فيه 28 تعديل لـ SpringBoard، الإصدار 1.2.0. مو مستودع Cydia أو Sileo. صور المعاينة في مجلد `previews/` وهي رسم للإطارات، مو تصوير من جوال.

### إضافة المصدر

1. افتح jinsb ثم **Sources**.
2. أضف `https://hmoodqisii.github.io/ER-iOS-Tweaks`.
3. ثبّت حزمة واحدة.
4. اضغط **Inject**.
5. شغّل **Enable this tweak**.

التعديل يبقى مطفي لين تشغّله. بعد Inject جديد أو respring ما يرجع يبان إلا إذا شغّلت **Show again after Inject / respring**.

كل حزمة فيها **Overlay opacity** و **Respect Reduce Motion**. خيار تقليل الحركة يتبع إعداد الآيفون إذا انقرأ، وما يغيّر إعدادات النظام.

### الإيقاف والطوارئ

1. شغّل **Panic**.
2. أو طفّ **Enable this tweak**.
3. أو طفّ التعديل من jinsb، أو احذفه.
4. سكّر jinsb أو سوِّ respring.

ما فيه جهاز آيفون في هالجولة، فالتجربة على الجهاز لسه ما صارت.

إذا الصفحة مو شغالة، صاحب المستودع يفتح Settings → Pages ويختار Deploy from a branch، الفرع main، والمجلد / root.
