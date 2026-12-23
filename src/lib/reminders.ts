import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';

/** Queues the reminder mails for classes about to start; returns how many mails were queued. */
export const queueReminders = () => rpc<number>('queue_reminders', {});

/** How long before a class the reminder may come, in minutes. The database allows the same three. */
export const REMIND_MINUTES = [10, 30, 60];

/** A person's choice of when the class reminder comes, students and tutors alike; null for no reminder. */
export async function setReminder(userId: string, minutes: number | null) {
  if (minutes !== null && !REMIND_MINUTES.includes(minutes)) throw new AppError('Choose 10, 30 or 60 minutes');
  const { error } = await db().from('profiles').update(minutes === null ? { remind_by_email: false } : { remind_by_email: true, remind_minutes: minutes }).eq('id', userId);
  if (error) throw error;
}
