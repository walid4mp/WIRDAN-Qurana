// The live deletion page in a real browser, against the live server: usage node scripts/check_site.mjs <api address>
// Makes two throwaway accounts, deletes one through https://whsto.com, and removes the other at the end.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../e2e/package.json', import.meta.url))('@playwright/test');
const API = process.argv[2]; let bad = 0; const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const call = (method, path, body, token) => fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(100_000) });
await fetch(API + '/health', { signal: AbortSignal.timeout(100_000) });
const stamp = Date.now(), pw = `Site-check-${stamp}`, a = `site-a-${stamp}@example.com`, b = `site-b-${stamp}@example.com`;
for (const email of [a, b]) check((await call('POST', '/v1/auth/register', { email, password: pw, name: 'Check' })).ok, 'a test account is made');
const works = async (email) => (await call('POST', '/v1/auth/login', { email, password: pw })).status;
const browser = await chromium.launch({ channel: 'chrome' });
for (const [lang, dir] of [['ar', 'rtl'], ['en', 'ltr'], ['fr', 'ltr']]) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => { if (r.url().startsWith('https://whsto.com') && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  for (const s of ['', 'privacy/', 'terms/', 'delete-account/', 'support/']) { const r = await p.goto(`https://whsto.com/${lang === 'ar' ? '' : lang + '/'}apps/wirdan/${s}`); check(r.status() === 200 && await p.evaluate(([l, d]) => document.documentElement.lang === l && document.documentElement.dir === d && document.documentElement.scrollWidth <= innerWidth, [lang, dir]), `${lang} /${s} opens`); }
  check(!errors.length, `${lang}: no page errors ${errors.join(' ')}`); await p.close();
}
const p = await browser.newPage(); await p.goto('https://whsto.com/apps/wirdan/delete-account/');
const said = (t, id = 'del-out') => p.waitForFunction(([t, id]) => document.getElementById(id).textContent.includes(t), [t, id], { timeout: 60_000 }).then(() => true, () => false);
await p.fill('#del-email', a); await p.check('[name=confirm]'); await p.fill('#del-pw', 'wrong password 1'); await p.click('#del-f button');
check(await said('غير صحيحة') && await works(a) === 200, 'a wrong password deletes nothing');
await p.fill('#del-pw', pw); await p.click('#del-f button');
check(await said('حُذف حسابك') && await works(a) === 401, 'the right password deletes the account');
check(await works(b) === 200, 'the other account is untouched');
const ref = await p.textContent('#del-out b'); await p.click('#del-s summary'); await p.fill('#del-ref', ref); await p.click('#del-r button'); check(await said('اكتمل', 'del-rout'), 'the request number shows it is completed');
await browser.close();
const token = (await (await call('POST', '/v1/auth/login', { email: b, password: pw })).json()).access; check((await call('DELETE', '/v1/me', { password: pw }, token)).ok, 'the second test account is removed');
console.log(bad ? `${bad} failed` : 'All site checks passed'); process.exit(bad ? 1 : 0);
