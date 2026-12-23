<div dir="rtl">

# WIRDAN | Qurana

تطبيق إسلامي لأندرويد وآيفون: المصحف والختمة، ومواقيت الصلاة، والأذكار، ورمضان، والمسابقات، والتحديات، ومعرض البطاقات، والطقس والمنبهات. بالعربية (من اليمين إلى اليسار) والفرنسية والإنجليزية.

يعمل كاملاً دون حساب ودون اتصال، عدا الصوت والطقس. الإعلانات معطلة افتراضياً.

## تجربة التطبيق على أندرويد

[تنزيل APK التجريبي](https://github.com/walid4mp/WIRDAN-Qurana/releases/download/preview-2aeb9ba/wirdan-qurana.apk)، وهو الملف نفسه الذي اجتاز فحص المحاكي. موقّع بمفتاح تجريبي، ولا يصلح للمتاجر. عند أول تشغيل وافق على الإشعارات وفعّل «المنبهات والتذكيرات» لتصلك تنبيهات الصلاة في وقتها.

## المحتويات

| المجلد | ما فيه |
|---|---|
| `apps/mobile` | تطبيق React Native + Expo (SDK 58) بلغة TypeScript |
| `apps/api` | الخادم: Fastify وPostgreSQL، حسابات ومزامنة ومسابقات وصلاحيات |
| `apps/admin` | لوحة الإدارة، ويقدّمها الخادم على ‎`/admin` |
| `content` | بناء النصوص الدينية من مصادرها والتحقق منها آلياً |
| `e2e` | اختبارات شاملة على متصفح حقيقي وخادم وقاعدة بيانات حقيقيين |
| `docs`، `store` | التوثيق، وملفات Google Play |

## التشغيل محلياً

يلزم Node.js 22.18 أو أحدث.

</div>

```bash
# The app (phone with Expo development build, emulator, or browser)
cd apps/mobile && npm ci
npx expo start --web          # browser
npx expo run:android          # Android device or emulator

# API and admin panel: needs PostgreSQL 14+
cd apps/admin && npm ci && npm run build
cd ../api && npm ci
export DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/wirdan JWT_SECRET=$(openssl rand -hex 32) ADMIN_DIR=../admin/dist
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' npm run create-admin
npm start                     # http://localhost:8080/admin
```

<div dir="rtl">

لربط التطبيق بالخادم اضبط `EXPO_PUBLIC_API_URL` قبل البناء. المتغيرات كلها في [ENV.example](ENV.example).

## التوثيق

- [البنية والأمان](docs/ARCHITECTURE.md)
- [قاعدة البيانات](docs/DATABASE.md)
- [واجهة API](docs/API.md)
- [مصادر المحتوى الديني وتراخيصه](docs/CONTENT.md)
- [الإعلانات](docs/ADS.md)
- [الاختبارات ونتائجها](docs/TESTING.md)
- [النشر: خطوات Google Play وApp Store](docs/PUBLISHING.md)

## تنبيهات

- المواقيت محسوبة فلكياً وقد تختلف دقائق عن توقيت مسجدك؛ يمكن تعديلها يدوياً.
- النصوص مأخوذة من مصادرها المذكورة ومُتحقَّق من سلامتها آلياً، ولم تُعرض بعد على مراجع شرعي. راجع [المصادر](docs/CONTENT.md) قبل النشر العام.
- النقاط والأوسمة للتحفيز فقط، ولا علاقة لها بالأجر.

</div>
