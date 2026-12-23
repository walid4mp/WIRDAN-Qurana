// Frames app screenshots for Google Play, which refuses images taller than twice their width and takes at most 8 per language (the last two Arabic ones are spare).
// Usage: node scripts/store_screens.mjs ar <emulator screenshots>  |  node scripts/store_screens.mjs en <folder with en-home.png …>
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [lang, src] = process.argv.slice(2); const TEXT = {
  ar: [['home-ar', 'صلاتك القادمة أمامك'], ['timetable-ar', 'مواقيت الصلاة لمدينتك'], ['reader-ar', 'المصحف كاملاً دون إنترنت'], ['tafsir-ar', 'التفسير الميسر لكل آية'], ['adhkar-ar', 'أذكار الصباح والمساء'], ['khatma-ar', 'ختمة على قدر وقتك'], ['quiz-play-ar', 'أسئلة جديدة كل يوم'], ['ramadan-ar', 'استعد لرمضان'], ['qibla-ar', 'اتجاه القبلة'], ['challenges-ar', 'تحديات تعينك على المداومة']],
  en: [['home', 'Your next prayer at a glance'], ['prayer', 'Prayer times for your city'], ['quran', 'The complete Quran, offline'], ['tafsir', 'Tafsir for every verse'], ['adhkar', 'Morning and evening adhkar'], ['khatma', 'A khatma that fits your time'], ['quiz', 'New questions every day'], ['ramadan', 'Get ready for Ramadan']],
  fr: [['home', 'Votre prochaine prière'], ['prayer', 'Les horaires de votre ville'], ['quran', 'Le Coran complet, hors ligne'], ['tafsir', 'Le tafsir de chaque verset'], ['adhkar', 'Adhkar du matin et du soir'], ['khatma', 'Une khatma à votre rythme'], ['quiz', 'De nouvelles questions chaque jour'], ['ramadan', 'Préparez le Ramadan']],
};
const out = new URL(`../store/screenshots/${lang}/`, import.meta.url).pathname; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const font = readFileSync(new URL('../apps/mobile/node_modules/@expo-google-fonts/el-messiri/700Bold/ElMessiri_700Bold.ttf', import.meta.url)).toString('base64');
const b = await chromium.launch(); const files = readdirSync(src);
await Promise.all(TEXT[lang].map(async ([name, text], i) => {
  const f = files.find((x) => x === `${lang}-${name}.png`) ?? (lang === 'ar' && files.find((x) => x.slice(3) === `${name}.png`)); if (!f) throw new Error(`${name} is missing`);
  const p = await b.newPage({ viewport: { width: 1200, height: 2400 } });
  await p.setContent(`<style>@font-face{font-family:H;src:url(data:font/ttf;base64,${font})}body{margin:0;width:1200px;height:2400px;background:#0A3B2E;display:flex;flex-direction:column;align-items:center;overflow:hidden}h1{font:${lang === 'ar' ? 76 : 66}px/1.4 H;color:#FAF6EC;margin:92px 0 80px;white-space:nowrap}img{width:940px;border-radius:52px;border:3px solid #D9B563}</style><body dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><h1>${text}</h1><img src="data:image/png;base64,${readFileSync(`${src}/${f}`).toString('base64')}">`);
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${out}${String(i + 1).padStart(2, '0')}-${name.replace(/-ar$/, '')}.jpg`, type: 'jpeg', quality: 90 }); await p.close();
}));
await b.close();
