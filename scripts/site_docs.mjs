// Writes the privacy policy and terms of the app into the WHSTO site's content, so both always say the same.
// Usage: node scripts/site_docs.mjs <site repository>/seed/content.json   (then, in the site: node scripts/export-static.js)
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2]; const raw = readFileSync(file, 'utf8'); const site = JSON.parse(raw);
const legal = JSON.parse(readFileSync(new URL('../apps/mobile/src/data/legal.json', import.meta.url), 'utf8'));
const LANGS = ['ar', 'fr', 'en']; const NAME = 'WIRDAN | Qurana';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) => esc(s).replace(/https:\/\/whsto\.com(\/apps\/wirdan\/[a-z-]+\/)/g, '<a href="$1">whsto.com$1</a>');
const block = (p) => { let html = '', list = []; const flush = () => { if (list.length) html += `<ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>`; list = []; }; for (const l of p.split('\n')) if (l.startsWith('• ')) list.push(text(l.slice(2).replace(/\s*[;]$/, ''))); else { flush(); if (l.trim()) html += `<p>${text(l)}</p>`; } flush(); return html; };
const by = (f) => Object.fromEntries(LANGS.map((l, i) => [l, f(i, l)]));
const LOCALE = { ar: 'ar-DZ-u-nu-latn', fr: 'fr-FR', en: 'en-US' }; const LAST = { ar: 'آخر تحديث: ', fr: 'Dernière mise à jour : ', en: 'Last updated: ' }; const MAIL = { ar: 'أو بالبريد: ', fr: 'Ou par e-mail : ', en: 'Or by e-mail: ' };
const ABOUT = { privacy: { ar: 'ما يحدث لبياناتك في تطبيق WIRDAN | Qurana وخادمه وصفحة حذف الحساب.', fr: 'Ce que deviennent vos données dans WIRDAN | Qurana, sur son serveur et sur la page de suppression.', en: 'What happens to your data in WIRDAN | Qurana, on its server and on the account deletion page.' }, terms: { ar: 'شروط استخدام تطبيق WIRDAN | Qurana وخدماته.', fr: 'Les conditions d’utilisation de WIRDAN | Qurana et de ses services.', en: 'The terms for using WIRDAN | Qurana and its services.' } };
for (const k of ['privacy', 'terms']) {
  const d = legal[k]; const id = `wirdan:${k}`; const last = d.sections.length - 1;
  site.docs[id] = { id, title: by((i) => d.title[i]), updated: by((_, l) => LAST[l] + new Intl.DateTimeFormat(LOCALE[l], { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(d.updated))), note: ABOUT[k],
    body: by((i, l) => d.sections.map((s, n) => `<h2 id="s${n + 1}">${n + 1}. ${esc(s.h[i])}</h2>${block(s.p[i])}${n === last ? `<p>${MAIL[l]}<a href="{{contact.email_link}}">{{contact.email}}</a></p>` : ''}`).join('')),
    seo: { title: by((i) => `${d.title[i]} — ${NAME}`), description: ABOUT[k] } };
}
writeFileSync(file, JSON.stringify(site, null, raw.startsWith('{\n  ') ? 2 : 1) + (raw.endsWith('\n') ? '\n' : ''));
