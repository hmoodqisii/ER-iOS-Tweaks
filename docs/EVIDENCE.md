# دليل الأسماء غير المجربة على جهازنا

سجل 7:18 مساءً أثبت إن حلقة الجزيرة تظهر على آيفون Air. إصلاح المسار ما انعاد تجربته، وما وصل سجل أحدث. الجدول يفرّق بين دليل وجود الاسم ودليل إنه اشتغل على جهازنا. الجدول يفرّق بين دليل وجود الاسم ودليل إنه اشتغل على جهازنا.

التصنيف:
- مثبت: الاسم موجود في رموز iOS 27.0، أو في مصدر jinsb الذي يستهدف iOS 27، أو ظهر في سجل جهازنا.
- مرجح: موجود في هيدر iOS 26، أو في تعديل مجتمعي قال إنه جربه على iOS 27.0.1.
- غير معروف: ما لقيت هيدر iOS 26 أو 27 للطريقة. الحزمة تسجّل الفحص وقت التشغيل.

Limneos فيه هيدر iOS 27، والصفحة طلبت تحقق Cloudflare فما قدرت أقرأ محتوى الهيدر من هنا.

| الاسم | الحكم | الدليل |
|---|---|---|
| `SBIconView` | مثبت | سجل جهازنا: `أيقونات=168`. و[SpringBoardHome.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoardHome.framework/SpringBoardHome.tbd) |
| `setIconLabelAlpha:` | مثبت | [LabelFade في jinsb](https://github.com/34306/jinsb/blob/main/source/tweaks/LabelFade/tweak.js). والهيدر [SBIconView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SpringBoardHome.framework/SBIconView.h) فيه `setIconLabelAlpha:` |
| `SBIconView.accessoryView` | مرجح | نفس هيدر iOS 26 فيه المتغير `_accessoryView`، وما ظهر فيه سطر `- accessoryView`. [dotto+](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/DottoPlus/tweak.js) يستدعيها وقال إنه جربها على iOS 27.0.1. إذا فشلت، السجل يكتب `accessoryView غير موجود` |
| `SBIconBadgeView` | مثبت | [SpringBoardHome.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoardHome.framework/SpringBoardHome.tbd) |
| `STUIStatusBarStringView` | مثبت | [SystemStatusUI.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SystemStatusUI.framework/SystemStatusUI.tbd). و[2nd في jinsb](https://github.com/34306/jinsb/blob/main/tweak_sources/2nd/Tweak.x) يعدّل هذا العرض |
| `setText:` على عرض الساعة | مثبت | [STUIStatusBarStringView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SystemStatusUI.framework/STUIStatusBarStringView.h) فيه `setText:`. و2nd يعلّق `setText:` |
| `setAttributedText:` على عرض الساعة | مثبت | [2nd](https://github.com/34306/jinsb/blob/main/tweak_sources/2nd/Tweak.x) يقول إن iOS 27.1 صار يضبط الساعة بـ `setAttributedText:` |
| `SBHomeGrabberView` | مثبت | [SpringBoard.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoard.framework/SpringBoard.tbd) |
| `setHidden:forReason:withAnimationSettings:` | مرجح | [No Home Bar](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/NoHomeBar/tweak.js) يستدعيها وقال إنه جربها على iOS 27.0.1. ملف الرموز ما يصدّر المحددات. إذا فشلت، السجل يكتب ذلك ويرجع لـ `setHidden:` |
| `CSHomeAffordanceView` | مثبت | [CoverSheet.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/CoverSheet.framework/CoverSheet.tbd) |
| `_SBGainMapView` | مثبت | [SpringBoard.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoard.framework/SpringBoard.tbd). وجود العرض على الشاشة وقت التشغيل مو مجرب. إذا ما انلقى، الحلقة تستخدم مقاس الشاشة وتكتب `ما لقيت عرض الجزيرة` |
| `_SBSystemApertureMagiciansCurtainView` | مثبت | نفس ملف رموز SpringBoard في iOS 27.0 |
| `SBSystemApertureContainerView` | مرجح | تعديل DynamicNotLand وTypeX يقرآن هذا الصنف كحاوية الجزيرة. إطارها يتغير مع التوسيع. الحزمة تحوّل الإطار بـ `convertRect:toView:` |
| `touchesBegan:withEvent:` وأخواتها على عروض الجزيرة | غير معروف | UIKit يعرّفها على `UIView`. ما لقيت هيدر يثبت إن `SBSystemApertureContainerView` تعيد تنفيذها. الحزمة تركّب 12 خطاف، وإذا ما ركب منها ولا واحد تسجّل `ما لقيت خطاف اللمس` وتشتغل بلا استجابة للمس |
| `UIImpactFeedbackGenerator` | مثبت | واجهة UIKit العامة. الاستخدام اختياري ومطفي من البداية |
| `SBTelephonyManager.inCall` | مرجح | تعديلات SpringBoard تقرأ `sharedTelephonyManager` و`inCall`. إذا فشل، السجل يكتب `SBTelephonyManager` |
| `SBMediaController` | مثبت | نفس ملف رموز SpringBoard في iOS 27.0 فيه اسم الصنف |
| `SBMediaController.sharedInstance` | غير معروف | ما قدرت أقرأ هيدر الصنف. عند التشغيل السجل يكتب `sharedInstance=نعم` أو الخطأ |
| `SBMediaController.isPlaying` | غير معروف | ملف الرموز فيه `_isPlayingAudio` على `SBApplication`، مو `isPlaying` على `SBMediaController`. عند التشغيل السجل يكتب `isPlaying=نعم` أو `لا` أو `غير معروف` |
| `traffic()` | مثبت | [resident.js سطر 467](https://github.com/34306/jinsb/blob/main/jinsb/resident.js) ينفّذها داخل SpringBoard. و[Script.m](https://github.com/34306/jinsb/blob/main/jinsb/Script.m) يعرّض `traffic()`. استدعاء حزمتنا على الجهاز مو مجرب. إذا فشلت، السجل يكتب `traffic غير موجودة` |
| `SBFWallpaperView` | مثبت | [SpringBoardFoundation.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoardFoundation.framework/SpringBoardFoundation.tbd). سجل جهازنا السابق كتب `خلفيات=0`، فالاسم موجود والصنف ما انلقى بالبحث المباشر |
| `PBUIWallpaperView` | مثبت | [PaperBoardUI.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/PaperBoardUI.framework/PaperBoardUI.tbd). الدوال `setParallaxEnabled:` وأخواتها على هذا الصنف. `views()` يستخدم `isKindOfClass`، فبحث الأب يلقى الابن |
| `setParallaxEnabled:` وأخواتها | مرجح | [PBUIWallpaperView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/PaperBoardUI.framework/PBUIWallpaperView.h) فيه `setParallaxEnabled:` و`setContinuousColorSamplingEnabled:` و`setGeneratesBlurredImages:` و`setWallpaperAnimationEnabled:`. و[SBFWallpaperView.h](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SpringBoardFoundation.framework/SBFWallpaperView.h) يقول إن الصنف يرث `PBUIWallpaperView`. رموز iOS 27 فيها `PBUIWallpaperView` بدون المحددات. عند التشغيل السجل يكتب `خلفية selectors` |
| `SBFloatingDockPlatterView` | مثبت | SpringBoardHome.tbd في iOS 27.0. و[ClearDock](https://github.com/34306/jinsb/blob/main/source/tweaks/ClearDock/tweak.js) يبحث عنه. سجل جهازنا كتب `دوك=0` |
| `SBDockView` | مثبت | SpringBoardHome.tbd في iOS 27.0 فيه الصنف و`_glassView`. [SBDockView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SpringBoardHome.framework/SBDockView.h) فيه `backgroundView`. [No Dock Background](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/NoDockBackground/tweak.js) يشيل الزجاج من `backgroundView` على iOS 27 |
| `sbh_hasGlass` و`sbh_removeGlass` و`sbh_applyDockGlass` | مثبت | ClearDock في مصدر jinsb يستدعي الثلاث. هيدر iOS 26 للدوك ما ذكرها، لأنها غالباً إضافة على `UIView` |
| `SBHomeScreenWindow` و`SBCoverSheetWindow` | مثبت | SpringBoard.tbd في iOS 27.0 |
| `CSCoverSheetView` | مثبت | ظهر في شجرة جهازنا، وانشال الاعتماد عليه. وCoverSheet.tbd في iOS 27.0 |
| `UIDevice.batteryLevel` و`batteryState` | مثبت | واجهة UIKit العامة |
| `NSProcessInfo.isLowPowerModeEnabled` | مثبت | واجهة Foundation العامة |
| `CSQuickActionsView` | مثبت | [CoverSheet.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/CoverSheet.framework/CoverSheet.tbd). [CleanLock](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/CleanLock/tweak.js) يخفي الأزرار عبر `_hidesButtonsForWidgetControls` و`refreshSupportedButtons`، وقال إنه جربه على iOS 27.0.1 |
| `SBLockScreenManager` | مثبت | SpringBoard.tbd في iOS 27.0. [FaceSkip](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/FaceSkip/tweak.js) يعلّق `biometricAuthenticationCoordinator:requestsUnlockWithIntent:` وقال إنه جربه على iOS 27.0.1 |
| `SBRootFolderView.trailingCustomPageCount` | مرجح | [SBRootFolderView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SpringBoardHome.framework/SBRootFolderView.h) فيه `trailingCustomPageCount`. الصنف موجود في SpringBoardHome.tbd على iOS 27. [No App Library](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/NoAppLibrary/tweak.js) يستخدمها على iOS 27 |
| `SBFLockScreenDateView` | مثبت | [SpringBoardFoundation.tbd في iOS 27.0](https://github.com/xybp888/iOS-SDKs/blob/master/iPhoneOS27.0.sdk/System/Library/PrivateFrameworks/SpringBoardFoundation.framework/SpringBoardFoundation.tbd) فيه الصنف و`_timeAlpha` و`_subtitleAlpha` |
| `setTimeAlpha:subtitleAlpha:` و`_updateLabelAlpha` | مرجح | [SBFLockScreenDateView.h في iOS 26](https://github.com/qingralf/iOS26-Runtime-Headers/blob/master/PrivateFrameworks/SpringBoardFoundation.framework/SBFLockScreenDateView.h) فيه الطريقتين. [CleanLock](https://github.com/Jond-ie/jinsb-repo/blob/main/tweaks/CleanLock/tweak.js) يستخدمهما وقال إنه جربه على iOS 27.0.1 |
| `CSCoverSheetView.setDateView:` | مرجح | رموز iOS 27 فيها `_dateView`. هيدر iOS 13 فيه الخاصية `dateView`. CleanLock يعلّق `setDateView:` على iOS 27.0.1 |
| `SBDashBoardStatusBarController` | مثبت | SpringBoard.tbd في iOS 27.0 |
| `setStatusBarHidden:forReason:` و`setStatusBarAlpha:style:legibilitySettings:` | مرجح | [هيدر iOS 13.3](https://github.com/DanielVolt/iOS-13.3-Private-Headers-dump/blob/master/SpringBoard.framework/SBDashBoardStatusBarController.h) فيه الطريقتين. CleanLock يستخدمهما على iOS 27.0.1. هيدر iOS 26 لهذا الصنف ما انقرأ من هنا |
| `CSCoverSheetView.fakeStatusBar` | مثبت | CoverSheet.tbd في iOS 27.0 فيه `_fakeStatusBar`. هيدر iOS 13 فيه الخاصية |
| `coverSheetContext.statusBarController` | غير معروف | رموز iOS 27 فيها `_coverSheetContext`. ما لقيت هيدر يصرّح `statusBarController`. CleanLock يستدعيها على iOS 27.0.1. إذا فشلت، السجل يكتب `setStatusBarHidden غير موجود` |

سجل واحد يكفي للأسماء غير المعروفة: سطر `SBMediaController` من حلقة الجزيرة، وسطر `خلفية selectors` من موفر الطاقة، وأي سطر `accessoryView غير موجود` أو `setHidden:forReason غير موجود`.
