# التعديلات الجديدة

سلوك الجهاز مو مجرب. ما فيه سجل جهاز أحدث من بلاغ 1.0.1. الدليل من مصدر jinsb 2.4.0 ومن تعديلات مجربة على iOS 27.0.1. الجولة الرابعة عشرة مراجعة جودة فقط، بلا حزمة جديدة. الطلبان #6 و #7 اندمجا، والمصدر الحي صار `main`. سلوك الجهاز مو مجرب. إذا كتابة التاريخ فشلت في ساعة وحدة، الفحص ما يعتبر الدقيقة مطبّقة، ويعيد المحاولة.

## سرعة الشبكة `er-net-speed`

مفيدة لأنها تبين إن كان التنزيل أو الرفع شغال، بدون فتح تطبيق.

الدليل: `traffic()` في `jinsb/Script.m` سطر 13 و سطر 400، وفي `resident.js` سطر 467. طريقة النافذة من NetHUD في `tweak_sources/NetHUD/Tweak.x` أسطر 505–510. النافذة صارت بجذر، وتعاد إذا المشهد راح، مثل نسبة البطارية.

## تاريخ الساعة `er-status-date`

مفيدة لأن شريط الحالة في الآيفون ما يعرض التاريخ تحت الساعة.

الدليل: تعديل 2nd في `tweak_sources/2nd/Tweak.x` يعدّل `STUIStatusBarStringView` عبر `setText:` سطر 125 و `setAttributedText:` سطر 136، ويبحث عن نص الساعة في `isClock` سطر 105. إذا `setText_` فشل، السجل يكتب `كتابة التاريخ` مرة، والفحص ما يعتبر الدقيقة مطبّقة حتى لو ساعة ثانية نجحت. إذا الخطاف رجّع النص الأصلي بعد فشل الكتابة، الفحص الجاي يعيد التاريخ.

## نسبة البطارية `er-battery-hint`

مفيدة لأن النسبة أدق من أيقونة البطارية.

الدليل: `UIDevice` فيه `batteryLevel` و `batteryState`. الواط ووقت الامتلاء مو موجودين في جسر jinsb، لذلك التعديل ما يدّعيهم ويسجّل `واط=غير مقروء`. إذا قراءة النسبة أو الشحن فشلت، السجل يكتب `قراءة النسبة` أو `قراءة الشحن` مرة واحدة. إذا كتابة النص فشلت، السجل يكتب `كتابة النسبة` مرة، والنص السابق ما ينحفظ عشان النبضة الجاية تعيد الكتابة.

## تنظيف الأيقونات `er-icon-clean`

مفيدة لأن الشاشة تصير أهدى بدون أسماء وشارات. LabelFade في jinsb يخفي الأسماء فقط. الشارات الحمراء تبقى، وdotto+ يبدل الرقم بنقطة وما يخفيها.

الدليل: LabelFade في `source/tweaks/LabelFade/tweak.js` يستخدم `SBIconView` و `setIconLabelAlpha:`. سجل الجهاز السابق لقى 168 عرض `SBIconView`. dotto+ في مستودع jinsb المجتمعي يقرأ `accessoryView` من `SBIconView` على iOS 27.0.1.

## إخفاء شريط الهوم `er-no-home-bar`

مفيد لأن الشريط الأبيض يغطي جزء من الشاشة. السحب للأعلى يبقى شغال.

الدليل: تعديل No Home Bar في مستودع jinsb المجتمعي، مجرب على آيفون 17e مع iOS 27.0.1. يستخدم `SBHomeGrabberView` و `setHidden:forReason:withAnimationSettings:` و `CSHomeAffordanceView`.

## إخفاء أزرار القفل `er-hide-lock-buttons`

مفيد لأن زري الكشاف والكاميرا يغطون أسفل شاشة القفل. مطفي من البداية.

الدليل: CleanLock في مستودع jinsb المجتمعي، مجرب على iOS 27.0.1. يستخدم `CSQuickActionsView` و`_hidesButtonsForWidgetControls` و`refreshSupportedButtons`. الصنف موجود في CoverSheet.tbd على iOS 27.0.

## إخفاء مكتبة التطبيقات `er-no-app-library`

مفيد لأن السحب بعد آخر صفحة يفتح المكتبة. مطفي من البداية.

الدليل: No App Library في نفس المستودع يستخدم `always("SBRootFolderView", "trailingCustomPageCount", 0)`. الهيدر في iOS 26 فيه هذه الطريقة، والصنف موجود في رموز iOS 27.

## فتح الوجه بدون سحب `er-face-skip`

مفيد لأن Face ID يوقفك عند شاشة القفل لين تسحب. مطفي من البداية.

الدليل: FaceSkip في مستودع jinsb المجتمعي، مجرب على iOS 27.0.1. الخطاف `SBLockScreenManager` و`biometricAuthenticationCoordinator:requestsUnlockWithIntent:`. الصنف موجود في SpringBoard.tbd على iOS 27.0. إذا فحص البقاء فشل، السطر `فحص البقاء` ينكتب مرة.

## قفل بنقرتين `er-tap-to-lock`

مفيد لقفل الجهاز بدون زر الجانب. مطفي من البداية. النقر ما يقطع لمس الأيقونات.

الدليل: Tap to Lock في نفس المستودع على iOS 27. يستخدم نقرتين و`_simulateLockButtonPress` و`cancelsTouchesInView = NO`.

## إخفاء ساعة القفل `er-hide-lock-clock`

مفيد إذا تبي شاشة قفل أهدى بدون الوقت أو التاريخ. مطفي من البداية. ساعة شريط الحالة ما تتغير.

الدليل: CleanLock في مستودع jinsb المجتمعي، مجرب على iOS 27.0.1. يستخدم `SBFLockScreenDateView` و`setTimeAlpha:subtitleAlpha:`. الصنف موجود في SpringBoardFoundation.tbd على iOS 27.0. الهيدر في iOS 26 فيه `setTimeAlpha:subtitleAlpha:` و`_updateLabelAlpha`.

## إخفاء شريط حالة القفل `er-hide-lock-status`

مفيد إذا تبي شاشة القفل بدون شريط الحالة. مطفي من البداية. الشريط يرجع بعد الفتح.

الدليل: نفس CleanLock على iOS 27.0.1. يستخدم `SBDashBoardStatusBarController` و`setStatusBarHidden:forReason:` و`setStatusBarAlpha:style:legibilitySettings:`. الأصناف موجودة في رموز iOS 27.0. الطرق موجودة في هيدر iOS 13.3. `statusBarController` على سياق شاشة القفل ما لقيت له هيدر iOS 26، والحزمة تسجّل الفشل وقت التشغيل.

## ما انبنى

- إغلاق أسرع لبطاقات المحوّل: `SBAppSwitcherPageView` موجود في عناوين MilkyWay، وما لقيت طريقة مثبتة لتسريع إيماءة الإغلاق.
- مؤشر عدم الإزعاج على الجزيرة: ما لقيت صنفاً مثبتاً لحالة التركيز.
- نظرة الحافظة: ClipLog موجود في jinsb، ومسألتاه #88 و #119 عن تجميد الكيبورد وطلب اللصق.
- نبض البطارية المنخفضة انضاف كخيار مطفي داخل حلقة الجزيرة، مو حزمة مستقلة.
