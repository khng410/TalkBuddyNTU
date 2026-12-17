import 'server-only';
import { rpc } from './db';

/** Queues the reminder mails for classes about to start; returns how many mails were queued. */
export const queueReminders = () => rpc<number>('queue_reminders', {});
