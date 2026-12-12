import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { getMeeting, listSignups, ownMeeting, type Meeting } from './meetings';
import { settle, type Interval } from './settle';

export async function attendanceOf(meetingId: string) {
  const { data, error } = await db().from('attendance').select('user_id, joined_at, left_at').eq('meeting_id', meetingId);
  if (error) throw error;
  const byUser: Record<string, Interval[]> = {};
  for (const row of data) {
    if (!row.joined_at) continue;
    (byUser[row.user_id] ??= []).push({ joinedAt: Date.parse(row.joined_at), leftAt: row.left_at ? Date.parse(row.left_at) : null });
  }
  return byUser;
}

/** Who was booked and stayed long enough, judged between the scheduled start and the end of the class. */
async function presence(meeting: Meeting, endedAt: number) {
  const attended = await attendanceOf(meeting.id);
  const joined = (await listSignups(meeting.id)).filter((s) => s.status === 'joined');
  const students = Object.fromEntries(joined.map((s) => [s.user_id, attended[s.user_id] ?? []]));
  const result = settle({ startsAt: Date.parse(meeting.starts_at), endedAt, tutor: attended[meeting.tutor_id] ?? [], students });
  return { ...result, spoke: joined.filter((s) => s.spoke).map((s) => s.user_id) };
}

/** Closes a meeting. Points are paid later, by pay(). Safe to call any number of times. */
export async function endMeeting(meetingId: string, endedAt: number): Promise<void> {
  const meeting = await getMeeting(meetingId);
  if (!meeting || meeting.status === 'ended' || meeting.status === 'cancelled') return;
  const { counts } = await presence(meeting, endedAt);
  await rpc('close_meeting', { p_meeting: meetingId, p_counts: counts, p_ended_at: new Date(endedAt).toISOString() });
}

async function pay(actorId: string | null, meeting: Meeting, chosen: (spoke: string[]) => string[]) {
  const { qualified, spoke } = await presence(meeting, Date.parse(meeting.ended_at!));
  const ticked = new Set(chosen(spoke));
  await rpc('pay_meeting', { p_actor: actorId, p_meeting: meeting.id, p_students: qualified.filter((id) => ticked.has(id)) });
}

/** The tutor's list of who took part. A student is paid only if ticked and present long enough. */
export async function confirmParticipants(tutorId: string, meetingId: string, userIds: string[]) {
  const meeting = await ownMeeting(tutorId, meetingId);
  if (meeting.status !== 'ended') throw new AppError('The class has not ended yet');
  if (!meeting.counted) throw new AppError('This class did not count, so there are no points to give');
  await pay(tutorId, meeting, () => userIds);
}

/** No list from the tutor after 24 hours: those allowed to speak are used. */
export async function payOverdue(now: Date) {
  const { data, error } = await db()
    .from('meetings')
    .select('id')
    .eq('status', 'ended')
    .eq('counted', true)
    .is('paid_at', null)
    .lte('ended_at', new Date(now.getTime() - 24 * 3_600_000).toISOString());
  if (error) throw error;
  for (const { id } of data) await pay(null, (await getMeeting(id))!, (spoke) => spoke);
}
