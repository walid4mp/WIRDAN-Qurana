# النشر

<div dir="rtl">

النسخ التي ينتجها GitHub Actions حالياً موقّعة بمفتاح تجريبي عام: **صالحة للتجربة على هاتفك، ولا تصلح للمتاجر.**

الدليل الكامل لإصدار Google Play في [release/DOCUMENTATION](release/DOCUMENTATION/GOOGLE_PLAY_GUIDE.md).

## قبل أي نشر

1. مراجعة شرعية للمحتوى: راجع [CONTENT.md](CONTENT.md).
2. الخادم منشور على Render بالخطة المجانية: ‎`https://wirdan-api-ba2g.onrender.com`. **قاعدة البيانات المجانية تنتهي في 22 يناير 2027**، ثم تُحذف بعد 14 يوماً. قبل دعوة مستخدمين حقيقيين غيّر الخطتين في `render.yaml` إلى `basic-256mb` و`starter`.
   - حساب Super Admin الأول: في لوحة Render، خدمة wirdan-api-ba2g، صفحة Environment، أضف `ADMIN_EMAIL` و`ADMIN_PASSWORD` (10 أحرف على الأقل). يُنشأ عند إعادة التشغيل، ثم احذف `ADMIN_PASSWORD`. لوحة الإدارة: ‎`https://wirdan-api-ba2g.onrender.com/admin/`.
   - البريد (رمز الاستعادة ورمز حذف الحساب): أضف `BREVO_API_KEY` و`MAIL_FROM`. خطة Render المجانية تمنع منافذ SMTP. من دونهما يصدر المدير رمز الاستعادة من اللوحة.
3. إن غيّرت عنوان الخادم: إعدادات المستودع، Actions ثم Variables، أضف `EXPO_PUBLIC_API_URL`.
4. رابط سياسة الخصوصية: ‎`https://whsto.com/apps/wirdan/privacy/`، ورابط حذف الحساب: ‎`https://whsto.com/apps/wirdan/delete-account/`. اعرض النص على مختص قانوني.
5. تجربة على هواتف حقيقية: الأذان والتطبيق مغلق، والاتجاه، والبوصلة، والتلاوة في الخلفية.

## Google Play

1. حساب مطوّر (رسم لمرة واحدة). الحسابات الشخصية الجديدة تحتاج اختباراً مغلقاً قبل الإنتاج.
2. أنشئ مفتاح توقيع واحفظ نسخة منه في مكان آمن خارج GitHub:

</div>

```bash
keytool -genkeypair -v -keystore release.keystore -alias wirdan -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 release.keystore   # value of ANDROID_KEYSTORE_BASE64
```

<div dir="rtl">

3. أضف أسرار المستودع: `ANDROID_KEYSTORE_BASE64` و`ANDROID_KEYSTORE_PASSWORD` و`ANDROID_KEY_ALIAS` و`ANDROID_KEY_PASSWORD`، ثم شغّل سير العمل Android. الملف المطلوب للمتجر هو `wirdan-qurana.aab`.
4. زد `versionCode` في `app.json` مع كل إصدار.
5. النصوص والصور في مجلد `store`، ولقطات الشاشة العربية في `store/screenshots/ar` (تُجدَّد بالأمر ‎`node scripts/store_screens.mjs ar <مجلد لقطات المحاكي>`)، وإجابات أمان البيانات في `store/data-safety.md`.
6. إذن المنبهات الدقيقة: استخدم المبرر المكتوب في `store/data-safety.md`.

## App Store

1. عضوية Apple Developer السنوية، ومعرّف `com.wirdan.qurana` مع خاصية Time Sensitive Notifications.
2. من جهاز Mac أو عبر EAS: ‎`npx eas-cli build -p ios --profile production` ثم ‎`eas submit`.
3. سير العمل iOS هنا يثبت أن المشروع يُبنى ويفتح على المحاكي فقط؛ لا ينتج ملفاً للمتجر.

</div>
