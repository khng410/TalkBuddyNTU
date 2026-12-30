import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { job } from './jobs';
import { getMeeting, listSignups, ownMeeting, type Meeting } from './meetings';
import { attendanceOf, recordPresent } from './presence';
import { RULES, settle } from './settle';

/** What one class has put into someone's points, corrections included. */
export async function pointsFrom(userId: string, meetingId: string) {
  const { data, error } = await db().from('ledger').select('amount').eq('user_id', userId).eq('meeting_id', meetingId);
  if (error) throw error;
  return data.reduce((sum, row) => sum + row.amount, 0);
}

/** Everything someone has earned, in either role: what Gió's island is built from. Shop spending does not count. */
export async function earnedPoints(userId: string) {
  const { data, error } = await db().from('ledger').select('amount').eq('user_id', userId).eq('kind', 'earn');
  if (error) throw error;
  return data.reduce((sum, row) => sum + row.amount, 0);
}

/** How many classes count towards the weekly goal in the week of `at`. */
export const weekClasses = (userId: string, role: 'student' | 'tutor', at: string) =>
  rpc<number>('week_classes', { p_user: userId, p_role: role, p_at: at });

/** Who was booked and stayed long enough, judged between the scheduled start and the end of the class. */
async function presence(meeting: Meeting, endedAt: number) {
  const attended = await attendanceOf(meeting.id);
  const joined = (await listSignups(meeting.id)).filter((s) => s.status === 'joined');
  const students = Object.fromEntries(joined.map((s) => [s.user_id, attended[s.user_id] ?? []]));
  return settle({ startsAt: Date.parse(meeting.starts_at), endedAt, tutor: attended[meeting.tutor_id] ?? [], students });
}

/** Whether the tutor has been there long enough for the class to count. */
export const ranLongEnough = async (meeting: Meeting, now: number) => (await presence(meeting, now)).tutorMinutes >= RULES.minMinutes;

/** Closes a meeting. Points are paid later, by pay(). Safe to call any number of times. */
export async function endMeeting(meetingId: string, endedAt: number): Promise<void> {
  const meeting = await getMeeting(meetingId);
  if (!meeting || meeting.status === 'ended' || meeting.status === 'cancelled') return;
  // before anything is judged, and only where not coming brings a flag
  const checked = meeting.requested && (await recordPresent(meeting.id, meeting.tutor_id));
  const { counts, tutorMinutes } = await presence(meeting, endedAt);
  // once everybody has gone, the class ended when the last one left, not when it was closed
  const stays = Object.values(await attendanceOf(meeting.id)).flat();
  const last = stays.length ? Math.max(...stays.map((s) => s.leftAt ?? endedAt)) : endedAt;
  const ended = Math.min(endedAt, Math.max(last, Date.parse(meeting.starts_at)));
  // a class that broke off early proves nothing, however late it was closed
  await rpc('close_meeting', { p_flag_absent: checked && tutorMinutes >= 15, p_meeting: meetingId, p_counts: counts, p_ended_at: new Date(ended).toISOString() });
}

/** Pays those present long enough; with a list, only the ones on it. */
async function pay(actorId: string | null, meeting: Meeting, ticked?: string[]) {
  const { qualified } = await presence(meeting, Date.parse(meeting.ended_at!));
  const students = ticked ? qualified.filter((id) => ticked.includes(id)) : qualified;
  await rpc('pay_meeting', { p_actor: actorId, p_meeting: meeting.id, p_students: students });
}

/** The tutor's list of who took part. A student is paid only if ticked and present long enough. */
export async function confirmParticipants(tutorId: string, meetingId: string, userIds: string[]) {
  const meeting = await ownMeeting(tutorId, meetingId);
  if (meeting.status !== 'ended') throw new AppError('The class has not ended yet');
  if (!meeting.counted) throw new AppError('This class did not count, so there are no points to give');
  await pay(tutorId, meeting, userIds);
}

/** No list from the tutor after 24 hours: everyone present long enough is paid. */
export async function payOverdue(now: Date) {
  const { data, error } = await db()
    .from('meetings')
    .select('id')
    .eq('status', 'ended')
    .eq('counted', true)
    .is('paid_at', null)
    .lte('ended_at', new Date(now.getTime() - 24 * 3_600_000).toISOString());
  if (error) throw error;
  for (const { id } of data) await job('automatic points', async () => pay(null, (await getMeeting(id))!), id);
}
