# النشر

<div dir="rtl">

النسخ التي ينتجها GitHub Actions حالياً موقّعة بمفتاح تجريبي عام: **صالحة للتجربة على هاتفك، ولا تصلح للمتاجر.**

## قبل أي نشر

1. مراجعة شرعية للمحتوى: راجع [CONTENT.md](CONTENT.md).
2. استضافة الخادم وقاعدة البيانات (`Dockerfile` و`render.yaml` جاهزان) إن أردت الحسابات والمزامنة والترتيب. من دونه ينشر التطبيق بوضع محلي كامل.
3. في إعدادات المستودع، Actions ثم Variables: أضف `EXPO_PUBLIC_API_URL` و`EXPO_PUBLIC_SUPPORT_EMAIL`.
4. رابط سياسة الخصوصية: ‎`https://خادمك/privacy`، ورابط حذف الحساب: ‎`https://خادمك/account-deletion`. اعرض النص على مختص قانوني.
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
5. النصوص والصور في مجلد `store`، وإجابات أمان البيانات في `store/data-safety.md`.
6. إذن المنبهات الدقيقة: استخدم المبرر المكتوب في `store/data-safety.md`.

## App Store

1. عضوية Apple Developer السنوية، ومعرّف `com.wirdan.qurana` مع خاصية Time Sensitive Notifications.
2. من جهاز Mac أو عبر EAS: ‎`npx eas-cli build -p ios --profile production` ثم ‎`eas submit`.
3. سير العمل iOS هنا يثبت أن المشروع يُبنى ويفتح على المحاكي فقط؛ لا ينتج ملفاً للمتجر.

</div>
