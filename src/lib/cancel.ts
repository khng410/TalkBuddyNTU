import 'server-only';
import { log } from './audit';
import { db, rpc } from './db';
import { listInRoom } from './livekit';

const MINUTE = 60_000;

const cancel = (actor: string | null, meetingId: string, kind: string, reason: string, flag: string[] = []) =>
  rpc<void>('cancel_meeting', { p_actor: actor, p_meeting: meetingId, p_kind: kind, p_reason: reason, p_flag: flag });

/** The tutor's emergency form. Under 12 hours before the start it also flags them. */
export const cancelByTutor = (tutorId: string, meetingId: string, reason: string) => cancel(tutorId, meetingId, 'emergency', reason);

export const cancelForTurnout = (tutorId: string, meetingId: string, reason: string, flagStudentIds: string[]) =>
  cancel(tutorId, meetingId, 'turnout', reason, flagStudentIds);

export const cancelByAdmin = (adminId: string, meetingId: string, reason: string) => cancel(adminId, meetingId, 'admin', reason);

/** Whether the tutor may cancel for poor turnout right now, and who had not arrived by minute 15. */
export async function turnout(meetingId: string) {
  const [meeting, signups, attended] = await Promise.all([
    db().from('meetings').select('starts_at, status').eq('id', meetingId).single(),
    db().from('signups').select('user_id, profiles(full_name)').eq('meeting_id', meetingId).eq('status', 'joined'),
    db().from('attendance').select('user_id, joined_at').eq('meeting_id', meetingId),
  ]);
  if (meeting.error ?? signups.error ?? attended.error) throw meeting.error ?? signups.error ?? attended.error;
  const start = Date.parse(meeting.data!.starts_at);
  const onTime = new Set(attended.data!.filter((a) => a.joined_at && Date.parse(a.joined_at) <= start + 15 * MINUTE).map((a) => a.user_id));
  const booked = signups.data as unknown as { user_id: string; profiles: { full_name: string } }[];
  const absent = booked.filter((s) => !onTime.has(s.user_id)).map((s) => ({ id: s.user_id, name: s.profiles.full_name }));
  const open = ['scheduled', 'live'].includes(meeting.data!.status);
  const inTime = Date.now() >= start + 15 * MINUTE && Date.now() <= start + 30 * MINUTE;
  return { allowed: open && inTime && booked.length > 0 && booked.length - absent.length < 0.7 * booked.length, absent };
}

/** Cancels every class whose tutor had not arrived by minute 15. */
export async function cancelLate(now: Date) {
  const { data, error } = await db()
    .from('meetings')
    .select('id, tutor_id, starts_at')
    .in('status', ['scheduled', 'live'])
    .lte('starts_at', new Date(now.getTime() - 15 * MINUTE).toISOString());
  if (error) throw error;
  for (const meeting of data) {
    const deadline = Date.parse(meeting.starts_at) + 15 * MINUTE;
    const joins = await db().from('attendance').select('joined_at').eq('meeting_id', meeting.id).eq('user_id', meeting.tutor_id);
    if (joins.error) throw joins.error;
    if (joins.data.some((j) => j.joined_at && Date.parse(j.joined_at) <= deadline)) continue;
    // a webhook may still be on its way: ask the video server before blaming anyone
    let present;
    try {
      present = await listInRoom(meeting.id);
    } catch {
      await log({ action: 'job.failed', meetingId: meeting.id, reason: 'late check could not reach the video server' });
      continue;
    }
    if (present.some((p) => p.identity === meeting.tutor_id && Number(p.joinedAt) * 1000 <= deadline)) continue;
    await cancel(null, meeting.id, 'late', 'The tutor did not arrive within 15 minutes');
  }
}
