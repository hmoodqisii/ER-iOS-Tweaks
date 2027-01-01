# تعديلات ER للآيفون

مصدر **jinsb** فيه:
- `er-power-saver` موفر الطاقة، إصدار 1.0.7
- `er-island-ring` حلقة الجزيرة، إصدار 1.0.10
- `er-net-speed` سرعة الشبكة، إصدار 1.0.4
- `er-status-date` تاريخ الساعة، إصدار 1.0.6
- `er-battery-hint` نسبة البطارية، إصدار 1.0.7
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

حلقة الجزيرة خط ناعم بتدرج وتوهج. المعاينة رسم بمقاس 3x، مو تصوير من جوال.

الهدف: jinsb على iOS 27.0–27.2.1. السلوك على الجهاز مو مجرب. ما فيه سجل جهاز أحدث من بلاغ 1.0.1. كل حزمة تكتب مرة واحدة: هل التفعيل شغال، وأي صنف لقته أو ما لقته، وليش طبّقت أو ما طبّقت.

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
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node tests/power_saver/run.js
node --expose-gc tests/perf/run.js
```
