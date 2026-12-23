import nodemailer from 'nodemailer';
import type { Config } from './config.ts';
import type { Lang } from './deletion.ts';
export interface Mailer { resetCode(to: string, code: string): Promise<void>; deletionCode(to: string, code: string, ref: string, lang: Lang): Promise<void>; deletionDone(to: string, ref: string, lang: Lang): Promise<void> }
type Send = (to: string, subject: string, text: string) => Promise<void>;
const CODE = {
  ar: (c: string, r: string) => ['تأكيد حذف حساب WIRDAN | Qurana', `وصلنا طلب بحذف حسابك وكل بياناته من الخادم نهائياً.\n\nرمز التأكيد: ${c}\nرقم الطلب: ${r}\n\nالرمز صالح لمدة 30 دقيقة. إن لم تطلب الحذف فتجاهل هذه الرسالة، ولن يُحذف شيء.`],
  fr: (c: string, r: string) => ['Confirmez la suppression de votre compte WIRDAN | Qurana', `Nous avons reçu une demande de suppression définitive de votre compte et de ses données.\n\nCode de confirmation : ${c}\nNuméro de demande : ${r}\n\nLe code est valable 30 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message : rien ne sera supprimé.`],
  en: (c: string, r: string) => ['Confirm deleting your WIRDAN | Qurana account', `We received a request to permanently delete your account and all its data from the server.\n\nConfirmation code: ${c}\nRequest number: ${r}\n\nThe code is valid for 30 minutes. If you did not ask for this, ignore this message and nothing will be deleted.`],
};
const DONE = {
  ar: (r: string) => ['حُذف حسابك في WIRDAN | Qurana', `حُذف حسابك وكل بياناته من الخادم، وانتهت كل جلسات الدخول.\nرقم الطلب: ${r}`],
  fr: (r: string) => ['Votre compte WIRDAN | Qurana est supprimé', `Votre compte et toutes ses données ont été supprimés du serveur, et toutes les sessions sont fermées.\nNuméro de demande : ${r}`],
  en: (r: string) => ['Your WIRDAN | Qurana account has been deleted', `Your account and all its data have been deleted from the server, and every session has ended.\nRequest number: ${r}`],
};
/** Brevo's HTTPS API works where the host blocks SMTP ports, as Render's free plan does. */
function sender(c: Config): Send | null {
  if (!c.mailFrom) return null; const from = c.mailFrom;
  if (c.brevoKey) { const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from); const key = c.brevoKey; return async (to, subject, textContent) => { const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ sender: { email: m?.[2] ?? from, name: m?.[1] || 'WIRDAN | Qurana' }, to: [{ email: to }], subject, textContent }), signal: AbortSignal.timeout(15_000) }); if (!r.ok) throw new Error(`Email provider answered ${r.status}`); }; }
  if (!c.smtpUrl) return null; const t = nodemailer.createTransport(c.smtpUrl); return async (to, subject, text) => { await t.sendMail({ from, to, subject, text }); };
}
export function createMailer(c: Config): Mailer | null {
  const send = sender(c); if (!send) return null;
  return {
    resetCode: (to, code) => send(to, 'WIRDAN | Qurana', `رمز استعادة كلمة المرور: ${code}\nصالح لمدة 30 دقيقة. إن لم تطلبه فتجاهل هذه الرسالة.\n\nCode de réinitialisation : ${code} (valable 30 minutes).\n\nPassword reset code: ${code} (valid for 30 minutes).`),
    deletionCode: (to, code, ref, lang) => { const [s, b] = CODE[lang](code, ref); return send(to, s, b); },
    deletionDone: (to, ref, lang) => { const [s, b] = DONE[lang](ref); return send(to, s, b); },
  };
}
