import { db } from '@/lib/db';
import { ignoreGone, removeRoom } from '@/lib/livekit';
import { attendanceOf, endMeeting } from '@/lib/points';
import { opensAt, RULES } from '@/lib/settle';

/** Called every minute by pg_cron: closes meetings that reached 60 minutes. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorised', { status: 401 });

  const { data, error } = await db().from('meetings').select('id, tutor_id, starts_at').eq('status', 'live');
  if (error) throw error;
  for (const meeting of data) {
    const joins = (await attendanceOf(meeting.id))[meeting.tutor_id]?.map((i) => i.joinedAt) ?? [];
    const closesAt = opensAt(Date.parse(meeting.starts_at), joins) + RULES.maxMinutes * 60_000;
    if (Date.now() < closesAt) continue;
    await endMeeting(meeting.id, closesAt);
    await ignoreGone(removeRoom(meeting.id));
  }
  return new Response('ok');
}
