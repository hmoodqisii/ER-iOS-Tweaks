# تعديلات ER للآيفون

مصدر **jinsb** فيه:
- `er-power-saver` موفر الطاقة، إصدار 1.0.7
- `er-island-ring` حلقة الجزيرة، إصدار 1.5.1
- `er-net-speed` سرعة الشبكة، إصدار 1.0.5
- `er-status-date` تاريخ الساعة، إصدار 1.0.7
- `er-battery-hint` نسبة البطارية، إصدار 1.0.8
- `er-icon-clean` تنظيف الأيقونات، إصدار 1.0.5
- `er-no-home-bar` إخفاء شريط الهوم، إصدار 1.0.4
- `er-no-page-dots` إخفاء نقاط الصفحات، إصدار 1.0.3
- `er-no-camera-swipe` منع سحب الكاميرا، إصدار 1.0.1
- `er-hide-lock-buttons` إخفاء أزرار القفل، إصدار 1.0.3
- `er-no-app-library` إخفاء مكتبة التطبيقات، إصدار 1.0.2
- `er-face-skip` فتح الوجه بدون سحب، إصدار 1.0.2
- `er-tap-to-lock` قفل بنقرتين، إصدار 1.0.3
- `er-hide-lock-clock` إخفاء ساعة القفل، إصدار 1.0.2
- `er-hide-lock-status` إخفاء شريط حالة القفل، إصدار 1.0.2

حزم الحيوانات والزخرفة القديمة انشالت من المصدر. حذفها من المصدر **ما يحذفها من الجوال**. طفّها أو احذفها من jinsb، بعدين Inject أو respring.

المعرّفات وأسماء الملفات واسم المصدر والرابط تبقى إنجليزي. النصوص الظاهرة عربي. الأرقام غربية.

حلقة الجزيرة خط ناعم بتدرج وتوهج، وتجلس على حد الجزيرة وتتبع حجمها، وتستجيب للمس والحركات. 1.5.1 أنعم: الطبقات بإطار صندوق الحلقة، والحركة على طبقة واحدة، والنقطة الحمرا انشالت. المعاينات رسم من متصفح، مو تصوير من جوال.

## المعاينات

| الحزمة | المعاينة |
|---|---|
| موفر الطاقة | ![موفر الطاقة](previews/er-power-saver.png) |
| حلقة الجزيرة | ![حلقة الجزيرة](previews/er-island-ring.png) |
| سرعة الشبكة | ![سرعة الشبكة](previews/er-net-speed.png) |
| تاريخ الساعة | ![تاريخ الساعة](previews/er-status-date.png) |
| نسبة البطارية | ![نسبة البطارية](previews/er-battery-hint.png) |
| تنظيف الأيقونات | ![تنظيف الأيقونات](previews/er-icon-clean.png) |
| إخفاء شريط الهوم | ![إخفاء شريط الهوم](previews/er-no-home-bar.png) |
| إخفاء نقاط الصفحات | ![إخفاء نقاط الصفحات](previews/er-no-page-dots.png) |
| منع سحب الكاميرا | ![منع سحب الكاميرا](previews/er-no-camera-swipe.png) |
| إخفاء أزرار القفل | ![إخفاء أزرار القفل](previews/er-hide-lock-buttons.png) |
| إخفاء مكتبة التطبيقات | ![إخفاء مكتبة التطبيقات](previews/er-no-app-library.png) |
| فتح الوجه بدون سحب | ![فتح الوجه بدون سحب](previews/er-face-skip.png) |
| قفل بنقرتين | ![قفل بنقرتين](previews/er-tap-to-lock.png) |
| إخفاء ساعة القفل | ![إخفاء ساعة القفل](previews/er-hide-lock-clock.png) |
| إخفاء شريط حالة القفل | ![إخفاء شريط حالة القفل](previews/er-hide-lock-status.png) |

الهدف: jinsb على iOS 27.0–27.2.1. سجل 7:18 مساءً أثبت إن الحلقة تظهر. إصلاح المسار والمتابعة ما انعاد تجربته على الجهاز، وما وصل سجل أحدث. كل حزمة تكتب مرة واحدة: هل التفعيل شغال، وأي صنف لقته أو ما لقته، وليش طبّقت أو ما طبّقت.

الرابط، بعد ما Pages يقدّم `main`:

`https://hmoodqisii.github.io/ER-iOS-Tweaks`

## إضافة المصدر

1. افتح jinsb ثم المصادر.
2. أضف الرابط.
3. ثبّت الحزم.
4. اضغط Inject.
5. شغّل التفعيل. التفعيل مطفي من البداية، إلا حلقة الجزيرة.

فحص الجهاز في 5 دقائق: [docs/DEVICE_TEST.md](docs/DEVICE_TEST.md).

تدقيق السلامة: [docs/SAFETY.md](docs/SAFETY.md).

دليل الأسماء: [docs/EVIDENCE.md](docs/EVIDENCE.md).

بلاغ تحضير القهوة في [docs/INCIDENT.md](docs/INCIDENT.md).

## البناء

```
python3 -m pip install pillow numpy
python3 tools/make_ring_preview.py
python3 tools/make_power_saver_preview.py
python3 tools/make_status_previews.py
python3 tools/make_tweak_previews.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node tests/power_saver/run.js
node --expose-gc tests/perf/run.js
```
