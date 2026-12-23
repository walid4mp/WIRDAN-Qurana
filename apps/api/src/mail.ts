import nodemailer from 'nodemailer';
import type { Config } from './config.ts';
export interface Mailer { resetCode(to: string, code: string): Promise<void> }
export function createMailer(c: Config): Mailer | null {
  if (!c.smtpUrl || !c.mailFrom) return null;
  const t = nodemailer.createTransport(c.smtpUrl);
  return { async resetCode(to, code) { await t.sendMail({ from: c.mailFrom, to, subject: 'WIRDAN | Qurana', text: `رمز استعادة كلمة المرور: ${code}\nصالح لمدة 30 دقيقة. إن لم تطلبه فتجاهل هذه الرسالة.\n\nCode de réinitialisation : ${code} (valable 30 minutes).\n\nPassword reset code: ${code} (valid for 30 minutes).` }); } };
}
