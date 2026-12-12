import 'server-only';
import { db, rpc } from './db';
import { getMeeting, listSignups } from './meetings';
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

/** Closes a meeting and pays out if it counted. Safe to call any number of times. */
export async function endMeeting(meetingId: string, endedAt: number): Promise<void> {
  const meeting = await getMeeting(meetingId);
  if (!meeting || meeting.status === 'ended' || meeting.status === 'cancelled') return;
  const attended = await attendanceOf(meetingId);
  const signups = await listSignups(meetingId);
  const students = Object.fromEntries(
    signups.filter((s) => s.status === 'joined').map((s) => [s.user_id, attended[s.user_id] ?? []]),
  );
  const result = settle({ startsAt: Date.parse(meeting.starts_at), endedAt, tutor: attended[meeting.tutor_id] ?? [], students });
  await rpc('award', { p_meeting: meetingId, p_students: result.counts ? result.qualified : [], p_counts: result.counts, p_ended_at: new Date(endedAt).toISOString() });
}
