/** Checks a deployed API from outside with a temporary account that is deleted at the end: node scripts/check_server.mjs https://host */
const base = process.argv[2].replace(/\/$/, ''); let bad = 0; const tag = Math.random().toString(36).slice(2, 9);
const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) bad++; };
const call = async (method, path, body, token, headers = {}) => { const r = await fetch(base + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body && JSON.stringify(body) }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* page */ } return { status: r.status, json, text: t, headers: r.headers }; };
let up = false; for (let i = 0; i < 12 && !up; i++) { const s = await call('GET', '/health').then((r) => r.status, () => 0); up = s === 200; if (!up) await new Promise((x) => setTimeout(x, 10000)); }
if (!up) { console.log('The server does not answer.'); process.exit(1); }
for (const p of ['/health', '/admin/', '/v1/content', '/privacy?lang=ar', '/terms?lang=fr', '/sources?lang=en', '/account-deletion']) check((await call('GET', p)).status === 200, p);
check((await call('GET', '/v1/content')).json?.ads?.enabled === false, 'ads are off');
check((await call('GET', '/v1/admin/stats')).status === 401, 'admin data refuses guests');
const email = `check-${tag}@example.com`, password = `temporary ${tag} pass`;
const a = await call('POST', '/v1/auth/register', { email, password, name: 'Server check' }); check(a.status === 201, 'register', a.text.slice(0, 80).includes('error') ? a.text.slice(0, 120) : '');
if (a.json?.access) {
  const t = a.json.access; const data = { khatmas: [{ id: 'k1', name: 'check', read: 45 }] };
  const g = await call('GET', '/v1/sync', null, t); const put = await call('PUT', '/v1/sync', { baseVersion: g.json?.version ?? 0, data }, t); check(put.status === 200, 'save data', String(put.status));
  const b = await call('POST', '/v1/auth/login', { email, password }); check(b.status === 200, 'sign in on a second device');
  const got = await call('GET', '/v1/sync', null, b.json?.access); check(JSON.stringify(got.json?.data) === JSON.stringify(data), 'the second device receives the data');
  check((await call('PUT', '/v1/sync', { baseVersion: 0, data }, t)).status === 409, 'an outdated write is refused');
  check((await call('GET', '/v1/admin/stats', null, t)).status === 403, 'admin data refuses ordinary users');
  check((await call('GET', '/v1/leaderboard?period=week', null, t)).status === 200, 'leaderboard');
  // A request without the password proves nothing: it waits, and the account stays.
  const w = await call('POST', '/v1/deletion-requests', { email, confirm: true, lang: 'en' }); check(w.status === 202 && w.json.status === 'pending', 'a deletion request without a password waits', w.text.slice(0, 120));
  check((await call('POST', '/v1/deletion-requests', { email, password: 'someone else', confirm: true, lang: 'en' })).status === 401, 'a wrong password deletes nothing'); check((await call('GET', '/v1/me', null, t)).status === 200, 'the account is still there');
  const d = await call('POST', '/v1/deletion-requests', { email, password, confirm: true, lang: 'en' }, null, { origin: 'https://whsto.com' }); check(d.status === 200 && d.json.status === 'completed', 'delete the account from the website form', d.text.slice(0, 120)); check(d.headers.get('access-control-allow-origin') === 'https://whsto.com', 'whsto.com may use the form');
  check((await call('GET', `/v1/deletion-requests/${d.json?.ref}`)).json?.status === 'completed', 'the request number shows its status'); check((await call('POST', '/v1/auth/login', { email, password })).status === 401, 'the deleted account cannot sign in');
  const e2 = `check2-${tag}@example.com`; const n = await call('POST', '/v1/auth/register', { email: e2, password, name: 'Server check' }); const m = await call('DELETE', '/v1/me', { password }, n.json?.access); check(m.status === 200 && m.json.status === 'completed', 'delete an account from the app'); check((await call('GET', '/v1/me', null, t)).status === 401, 'the deleted account has no access');
}
// Every request claims another address; the limit must still apply to the real one.
const s = []; for (let i = 0; i < 14; i++) s.push((await call('POST', '/v1/auth/login', { email: `nobody-${tag}-${i}@example.com`, password }, null, { 'x-forwarded-for': `198.51.100.${i + 1}` })).status);
check(s.includes(429), 'sign-in attempts are limited despite forged addresses', s.join(' '));
console.log(bad ? `\n${bad} checks failed` : '\nAll server checks passed'); process.exit(bad ? 1 : 0);
