import { cancelLate } from '@/lib/cancel';
import { db } from '@/lib/db';
import { ignoreGone, removeRoom } from '@/lib/livekit';
import { sendPendingMail } from '@/lib/mail';
import { endMeeting, payOverdue } from '@/lib/points';
import { RULES } from '@/lib/settle';

/** Called every minute by pg_cron: cancels classes without a tutor, closes meetings, sends email. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorised', { status: 401 });

  await cancelLate(new Date());
  const { data, error } = await db().from('meetings').select('id, starts_at').eq('status', 'live');
  if (error) throw error;
  for (const meeting of data) {
    const closesAt = Date.parse(meeting.starts_at) + RULES.maxMinutes * 60_000;
    if (Date.now() < closesAt) continue;
    await endMeeting(meeting.id, closesAt);
    await ignoreGone(removeRoom(meeting.id));
  }
  await payOverdue(new Date());
  await sendPendingMail();
  return new Response('ok');
}
