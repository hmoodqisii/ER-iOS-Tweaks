# تقرير فحص تعديلات ER

التاريخ: 2027-01-01  
البيئة: جهاز لينكس بدون آيفون.  
النجاح يعني الأمر نجح هنا. سلوك الجهاز **مو مجرب**.

حزم العرض 1.3.0. موفر الطاقة 1.0.0. الفرع `cursor/er-dev-polish-646d`.

الأرقام غربية. النصوص الظاهرة للمستخدم لازم يكون فيها عربي. فحص `tools/qa.py` يفشل إذا اسم أو وصف أو عنوان إعداد أو نص على الشاشة ما فيه عربي.

## الأوامر

```
python3 tools/generate_assets.py
python3 tools/make_previews.py
python3 tools/make_power_saver_preview.py
python3 tools/build.py
python3 tools/qa.py
node tools/mock_runtime.js
node tests/power_saver/run.js
node --expose-gc tests/perf/run.js
```

نتائج البناء النهائي تنضاف بعد إعادة البناء.

سلوك الجهاز، وقياس بطارية موفر الطاقة، وصفحة GitHub Pages: مو مجرب أو الصفحة كانت مقفلة وقت الجولات السابقة.
