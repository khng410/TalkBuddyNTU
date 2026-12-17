import { log, purgeLogs } from '@/lib/audit';
import { cancelLate, closeCancelledRooms } from '@/lib/cancel';
import { purgeEvidence } from '@/lib/integrity';
import { db } from '@/lib/db';
import { ignoreGone, removeRoom } from '@/lib/livekit';
import { sendPendingMail } from '@/lib/mail';
import { endMeeting, payOverdue } from '@/lib/points';
import { queueReminders } from '@/lib/reminders';
import { RULES } from '@/lib/settle';

/** One failing job must not stop the others; the failure is logged without details that could hold a secret. */
async function job(name: string, run: () => Promise<unknown>) {
  try {
    await run();
  } catch (e) {
    console.error(name, e);
    await log({ action: 'job.failed', reason: name });
  }
}

async function closeOverdue() {
  const { data, error } = await db().from('meetings').select('id, starts_at').eq('status', 'live');
  if (error) throw error;
  for (const meeting of data) {
    const closesAt = Date.parse(meeting.starts_at) + RULES.maxMinutes * 60_000;
    if (Date.now() < closesAt) continue;
    await endMeeting(meeting.id, closesAt);
    await ignoreGone(removeRoom(meeting.id));
  }
}

/** Called every minute by pg_cron: cancels classes without a tutor, closes meetings, queues class reminders, sends email. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorised', { status: 401 });

  await job('late tutors', () => cancelLate(new Date()));
  await job('close meetings', closeOverdue);
  await job('close cancelled rooms', () => closeCancelledRooms(new Date()));
  await job('confirm after 24h', () => payOverdue(new Date()));
  await job('reminders', queueReminders);
  await job('email', sendPendingMail);
  await job('purge', async () => {
    if (await purgeLogs(new Date())) await purgeEvidence(new Date());
  });
  return new Response('ok');
}
