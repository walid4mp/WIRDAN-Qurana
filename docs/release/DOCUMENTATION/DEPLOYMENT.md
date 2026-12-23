# النشر

<div dir="rtl">

## الموقع
الصفحات في الفرع `claude/admiring-hamilton-ms6wpe` من مستودع الموقع، وطلب الدمج: https://github.com/walid4mp/HsNejdhwWjdjHkdkSTjO/pull/2

**الدمج في `main` ينشرها على whsto.com.** بعده بدقائق افتح الروابط الخمسة وجرّب نموذج الحذف بحساب تجريبي. للتراجع: زر Revert في صفحة طلب الدمج.

لتعديل المحتوى: لوحة إدارة الموقع أو `seed/content.json`، ثم `node scripts/export-static.js`. نصا السياسة والشروط مصدرهما `apps/mobile/src/data/legal.json` في مستودع التطبيق، ويُنقلان بالأمر `node scripts/site_docs.mjs <مجلد الموقع>/seed/content.json`، فيبقى نص التطبيق والموقع واحداً.

عند صدور التطبيق على المتجر ضع الرابط الحقيقي في حقل «رابط Google Play» فيصبح الزر رابطاً.

## الخادم
خدمة Render باسم wirdan-api-ba2g تنشر تلقائياً عند الدفع إلى الفرع المرتبط بها. بعد دمج مستودع التطبيق غيّر الفرع في Render إلى `main`.

**قاعدة البيانات المجانية تنتهي في 22 يناير 2027** وتُحذف بعد 14 يوماً، ولا توجد لها نسخ احتياطية. انتقل إلى خطة مدفوعة قبل دعوة أي مستخدم حقيقي.

## أندرويد
1. ارفع `ANDROID/AAB/wirdan-qurana.aab` إلى مسار الاختبار الداخلي.
2. زد `versionCode` في `apps/mobile/app.json` قبل كل رفع جديد.
3. كي يوقّع GitHub الإصدارات القادمة أضف الأسرار الأربعة: `ANDROID_KEYSTORE_BASE64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`، `ANDROID_KEY_PASSWORD`.

</div>
