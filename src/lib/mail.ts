import 'server-only';
import { log } from './audit';
import { db, rpc } from './db';

async function deliver(to: string, subject: string, text: string): Promise<boolean> {
  const from = process.env.MAIL_FROM ?? 'no-reply@talkbuddy.local';
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return res.ok;
  }
  // local development: the mail catcher that comes with Supabase
  const res = await fetch(`${process.env.MAIL_DEV_URL}/api/v1/send`, {
    method: 'POST',
    body: JSON.stringify({ From: { Email: from }, To: [{ Email: to }], Subject: subject, Text: text }),
  });
  return res.ok;
}

export async function sendPendingMail() {
  if (!process.env.RESEND_API_KEY && !process.env.MAIL_DEV_URL) return; // stays queued
  const claimed = await rpc<{ id: number; to_user: string; subject: string; body: string }[]>('claim_emails', { p_limit: 20 });
  for (const mail of claimed) {
    const person = await db().from('profiles').select('email').eq('id', mail.to_user).single();
    if (person.error) throw person.error;
    const sent = await deliver(person.data.email, mail.subject, mail.body.replaceAll('{site}', process.env.SITE_URL ?? '')).catch(() => false);
    if (!sent) await log({ action: 'email.failed', subjectId: mail.to_user, reason: mail.subject });
    else {
      const { error } = await db().from('emails').update({ sent_at: new Date().toISOString() }).eq('id', mail.id);
      if (error) throw error;
    }
  }
}
