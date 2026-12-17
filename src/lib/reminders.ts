import 'server-only';
import { db, rpc } from './db';

/** Queues the reminder mails for classes about to start; returns how many mails were queued. */
export const queueReminders = () => rpc<number>('queue_reminders', {});

/** A person's choice to get the class reminder (students and tutors alike). */
export async function setRemindByEmail(userId: string, on: boolean) {
  const { error } = await db().from('profiles').update({ remind_by_email: on }).eq('id', userId);
  if (error) throw error;
}
