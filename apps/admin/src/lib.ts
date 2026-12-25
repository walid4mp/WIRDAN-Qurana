import { createContext, useCallback, useContext, useEffect, useState } from 'react';
export type Role = 'user' | 'admin' | 'super_admin'; export type Tri = [string, string, string];
export interface Me { id: string; email: string; name: string; role: Role }
export class ApiError extends Error { status: number; issues?: { path: string; message: string }[]; constructor(status: number, code: string, issues?: { path: string; message: string }[]) { super(code); this.status = status; this.issues = issues; } }
let access: string | null = null; let onExpired = () => {}; export const setExpired = (f: () => void) => { onExpired = f; };
async function raw(method: string, path: string, body?: unknown) {
  let r: Response; const file = body instanceof Blob;
  try { r = await fetch(`/v1/admin${path}`, { method, credentials: 'same-origin', headers: { 'x-wirdan-admin': '1', ...(access ? { authorization: `Bearer ${access}` } : {}), ...(body !== undefined ? { 'content-type': file ? body.type : 'application/json' } : {}) }, body: body === undefined ? undefined : file ? body : JSON.stringify(body) }); } catch { throw new ApiError(0, 'network'); }
  const j = r.status === 204 ? null : await r.json().catch(() => null); if (!r.ok) throw new ApiError(r.status, j?.error ?? 'server_error', j?.issues); return j;
}
let pending: Promise<Me> | null = null;
export const resume = () => (pending ??= raw('POST', '/session/refresh').then((j) => { access = j.access; return j.user as Me; }).finally(() => { pending = null; }));
export async function login(email: string, password: string) { const j = await raw('POST', '/session', { email, password }); access = j.access; return j.user as Me; }
export async function logout() { await raw('DELETE', '/session').catch(() => {}); access = null; }
export async function api(method: string, path: string, body?: unknown): Promise<any> { try { return await raw(method, path, body); } catch (e) { if (!(e instanceof ApiError) || e.status !== 401) throw e; try { await resume(); } catch { access = null; onExpired(); throw e; } return raw(method, path, body); } }

export type Lang = 'ar' | 'fr' | 'en'; const IDX = { ar: 0, fr: 1, en: 2 };
export const LangCtx = createContext<{ lang: Lang; setLang(l: Lang): void }>({ lang: 'ar', setLang() {} });
export function useL() {
  const { lang, setLang } = useContext(LangCtx); const loc = { ar: 'ar-u-nu-latn', fr: 'fr', en: 'en-GB' }[lang]; const L = (ar: string, fr: string, en: string) => [ar, fr, en][IDX[lang]];
  return { lang, setLang, L, P: (t: readonly string[]) => t[IDX[lang]] ?? '', num: (n: number) => n.toLocaleString(loc), date: (d: string, time = true) => new Date(d).toLocaleString(loc, { dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}) }) };
}
export function errorText(e: unknown, L: (a: string, f: string, e: string) => string) {
  const c = e instanceof ApiError ? e.message : ''; const m: Record<string, string> = {
    network: L('تعذّر الاتصال بالخادم. تحقق من الشبكة ثم أعد المحاولة.', 'Serveur injoignable. Vérifiez le réseau puis réessayez.', 'Cannot reach the server. Check your connection and try again.'), invalid_credentials: L('البريد أو كلمة المرور غير صحيحة.', 'E-mail ou mot de passe incorrect.', 'Wrong email or password.'), forbidden: L('حسابك لا يملك هذه الصلاحية.', 'Votre compte n’a pas ce droit.', 'Your account does not have this permission.'),
    not_verified: L('لا يُنشر قارئ قبل التحقق من روايته: اكتب من تحقق وكيف.', 'Impossible de publier un récitateur dont la lecture n’est pas vérifiée : indiquez par qui et comment.', 'A reciter cannot be published before the riwaya is verified: say who checked it and how.'), text_changed: L('تغيّر النص منذ فتحت الصفحة. أعد تحميلها وراجع البصمة.', 'Le texte a changé depuis l’ouverture de la page. Rechargez-la.', 'The text changed since this page was opened. Reload it and check the fingerprint.'),
    account_disabled: L('هذا الحساب موقوف.', 'Ce compte est désactivé.', 'This account is disabled.'), rate_limited: L('محاولات كثيرة. انتظر ثم أعد المحاولة.', 'Trop de tentatives. Patientez.', 'Too many attempts. Wait, then try again.'), last_super_admin: L('لا يمكن إزالة آخر مدير أعلى.', 'Impossible de retirer le dernier Super Admin.', 'The last Super Admin cannot be removed.'), own_account: L('لا يمكنك تطبيق هذا على حسابك.', 'Action impossible sur votre propre compte.', 'You cannot do this to your own account.'),
    invalid_image: L('استخدم صورة PNG أو JPEG أو WebP.', 'Utilisez une image PNG, JPEG ou WebP.', 'Use a PNG, JPEG or WebP image.'), too_large: L('الملف أكبر من 3 ميغابايت.', 'Fichier de plus de 3 Mo.', 'The file is larger than 3 MB.'), invalid_input: `${L('راجع الحقول:', 'Vérifiez les champs :', 'Check these fields:')} ${(e as ApiError).issues?.map((i) => `${i.path.replace(/^data\.?/, '') || '—'} (${i.message})`).slice(0, 4).join(', ') ?? ''}`,
  }; return m[c] ?? L('حدث خطأ في الخادم. أعد المحاولة، وراجع صفحة الأخطاء إن تكرر.', 'Erreur du serveur. Réessayez et consultez la page Erreurs si cela persiste.', 'The server failed. Try again, and check the Errors page if it keeps happening.');
}
export function useLoad<T>(path: string) { const [data, setData] = useState<T | null>(null); const [error, setError] = useState<unknown>(null); const load = useCallback(async () => { setError(null); try { setData(await api('GET', path)); } catch (e) { setError(e); } }, [path]); useEffect(() => { void load(); }, [load]); return { data, error, load }; }
