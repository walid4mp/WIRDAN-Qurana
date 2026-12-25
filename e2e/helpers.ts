import { expect, test as base, type Page } from '@playwright/test';
export const ADMIN = { email: 'root@example.com', password: 'root test password' };
const NAME = { ar: 'الجزائر', fr: 'Alger', en: 'Algiers' }; export type Lang = keyof typeof NAME;
export const state = (lang: Lang = 'en', settings: object = {}, rest: object = {}) => ({ state: { onboarded: true, settings: { lang, theme: 'light', location: { lat: 36.7538, lon: 3.0588, tz: 'Africa/Algiers', name: NAME[lang], country: 'DZ' }, method: 'Algeria', translation: lang === 'fr' ? 'fr' : 'en', h12: false, riwayaAuto: false, ...settings }, ...rest }, version: 1 });
/** Settings above fix the riwaya to Hafs; riwaya.spec.ts covers the choice by country. */
export const seed = (page: Page, s = state()) => page.addInitScript((v) => { if (!localStorage.getItem('wirdan-data')) localStorage.setItem('wirdan-data', v); }, JSON.stringify(s));
export const stored = async (page: Page) => JSON.parse((await page.evaluate(() => localStorage.getItem('wirdan-data')))!).state;
let n = 0; const run = Date.now() % 1e6;
/** Each test gets its own client address, so the API's per-address limits stay switched on. Third-party hosts are never contacted. */
export const test = base.extend<{ problems: string[] }>({
  context: async ({ context }, use, info) => {
    const ip = `10.${info.workerIndex % 250}.${++n % 250}.${run % 250}`;
    await context.route((u) => !['localhost'].includes(u.hostname) && u.protocol.startsWith('http'), (r) => r.abort()); await context.route(/localhost:8080/, (r) => r.continue({ headers: { ...r.request().headers(), 'x-forwarded-for': ip } })); await use(context);
  },
  problems: [async ({ page }, use) => { const p: string[] = []; page.on('pageerror', (e) => p.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS/.test(m.text())) p.push(m.text()); }); await use(p); expect(p).toEqual([]); }, { auto: true }],
});
export { expect };
