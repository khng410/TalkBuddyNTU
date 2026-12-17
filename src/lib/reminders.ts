import 'server-only';
import { db, rpc } from './db';

/** Queues the reminder mails for classes about to start; returns how many mails were queued. */
export const queueReminders = () => rpc<number>('queue_reminders', {});

/** A student's choice to get the class reminder; tutors are always reminded. */
export async function setRemindByEmail(userId: string, on: boolean) {
  const { error } = await db().from('profiles').update({ remind_by_email: on }).eq('id', userId);
  if (error) throw error;
}
