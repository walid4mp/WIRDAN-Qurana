// Frames emulator screenshots for Google Play, which refuses images taller than twice their width.
// Usage: node scripts/store_screens.mjs <folder with the emulator screenshots>
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = process.argv[2]; const out = new URL('../store/screenshots/ar/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const fonts = new URL('../apps/mobile/node_modules/@expo-google-fonts/el-messiri/700Bold/ElMessiri_700Bold.ttf', import.meta.url);
const shots = [['home-ar', 'صلاتك القادمة أمامك'], ['reader-ar', 'المصحف كاملاً دون إنترنت'], ['timetable-ar', 'مواقيت الشهر كله'], ['adhkar-ar', 'أذكار الصباح والمساء'], ['ramadan-ar', 'استعد لرمضان'], ['challenges-ar', 'تحديات تعينك على المداومة'], ['card-ar', 'صمّم بطاقات وشاركها'], ['alert-while-closed-opened', 'تنبيه يفتح الأذان']];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 2400 } }); const files = readdirSync(src);
for (const [i, [name, text]] of shots.entries()) {
  const f = files.find((x) => x.endsWith(`-${name}.png`) && x.slice(3) === `${name}.png`); if (!f) throw new Error(`${name} is missing`);
  await p.setContent(`<style>@font-face{font-family:H;src:url(data:font/ttf;base64,${readFileSync(fonts).toString('base64')})}body{margin:0;width:1200px;height:2400px;background:#0A3B2E;display:flex;flex-direction:column;align-items:center;overflow:hidden}h1{font:76px/1.4 H;color:#FAF6EC;margin:92px 0 80px}img{width:940px;border-radius:52px;border:3px solid #D9B563}</style><body dir="rtl"><h1>${text}</h1><img src="data:image/png;base64,${readFileSync(`${src}/${f}`).toString('base64')}">`);
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${out}${i + 1}-${name.replace(/-ar$/, '')}.jpg`, type: 'jpeg', quality: 90 });
}
await b.close();
