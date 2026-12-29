import 'server-only';
import { log } from './audit';
import { db, rpc } from './db';
import { AppError } from './errors';
import { job } from './jobs';
import { closeRoom, listInRoom, recordPresent } from './livekit';
import { RULES } from './settle';

const MINUTE = 60_000;

/** Rooms of classes that are over: cancelled by any route, including by the database itself, or ended while the video server did not answer. */
export async function closeFinishedRooms(now: Date) {
  const { data, error } = await db()
    .from('meetings')
    .select('id')
    .in('status', ['cancelled', 'ended'])
    // a class ends at the latest maxMinutes after its start; the same again is time to retry
    .gte('starts_at', new Date(now.getTime() - 2 * RULES.maxMinutes * MINUTE).toISOString())
    .lte('starts_at', new Date(now.getTime() + 10 * MINUTE).toISOString());
  if (error) throw error;
  for (const meeting of data) await closeRoom(meeting.id);
}

async function cancel(actor: string | null, meetingId: string, kind: string, reason: string, flag: string[] = []) {
  await rpc('cancel_meeting', { p_actor: actor, p_meeting: meetingId, p_kind: kind, p_reason: reason, p_flag: flag });
  // cancel_meeting does nothing to a class already over, so only close the room of one that is cancelled
  const { data, error } = await db().from('meetings').select('status').eq('id', meetingId).single();
  if (error) throw error;
  if (data.status === 'cancelled') await closeRoom(meetingId);
}

const inTurnoutWindow = (start: number) => Date.now() >= start + 15 * MINUTE && Date.now() <= start + 30 * MINUTE;

/** While turnout is judged: brings attendance up to date. False when the video server cannot be asked. */
async function recordSeen(meetingId: string) {
  const meeting = await db().from('meetings').select('starts_at, tutor_id').eq('id', meetingId).single();
  if (meeting.error) throw meeting.error;
  if (!inTurnoutWindow(Date.parse(meeting.data.starts_at))) return true;
  return recordPresent(meetingId, meeting.data.tutor_id);
}

/** The tutor's emergency form. Under 12 hours before the start it also flags them. */
export const cancelByTutor = (tutorId: string, meetingId: string, reason: string) => cancel(tutorId, meetingId, 'emergency', reason);

export async function cancelForTurnout(tutorId: string, meetingId: string, reason: string, flagStudentIds: string[]) {
  if (!(await recordSeen(meetingId))) throw new AppError('The video server cannot be reached to check who is here. Try again.');
  await cancel(tutorId, meetingId, 'turnout', reason, flagStudentIds);
}

export const cancelByAdmin = (adminId: string, meetingId: string, reason: string) => cancel(adminId, meetingId, 'admin', reason);

/** Whether the tutor may cancel for poor turnout right now, and who had not arrived by minute 15. */
export async function turnout(meetingId: string) {
  const checked = await recordSeen(meetingId);
  const [meeting, signups, attended] = await Promise.all([
    db().from('meetings').select('starts_at, status').eq('id', meetingId).single(),
    db().from('signups').select('user_id, confirmed_at, profiles(full_name)').eq('meeting_id', meetingId).eq('status', 'joined'),
    db().from('attendance').select('user_id, joined_at').eq('meeting_id', meetingId),
  ]);
  if (meeting.error ?? signups.error ?? attended.error) throw meeting.error ?? signups.error ?? attended.error;
  const start = Date.parse(meeting.data!.starts_at);
  const onTime = new Set(attended.data!.filter((a) => a.joined_at && Date.parse(a.joined_at) <= start + 15 * MINUTE).map((a) => a.user_id));
  const rows = signups.data as unknown as { user_id: string; confirmed_at: string | null; profiles: { full_name: string } }[];
  // only those who had booked by minute 15 were expected then
  const booked = rows.filter((s) => !s.confirmed_at || Date.parse(s.confirmed_at) <= start + 15 * MINUTE);
  const absent = booked.filter((s) => !onTime.has(s.user_id)).map((s) => ({ id: s.user_id, name: s.profiles.full_name }));
  const open = ['scheduled', 'live'].includes(meeting.data!.status);
  return { allowed: checked && open && inTurnoutWindow(start) && booked.length > 0 && booked.length - absent.length < 0.7 * booked.length, absent };
}

/** Cancels every class whose tutor had not arrived by minute 15. */
export async function cancelLate(now: Date) {
  const { data, error } = await db()
    .from('meetings')
    .select('id, tutor_id, starts_at')
    .in('status', ['scheduled', 'live'])
    .lte('starts_at', new Date(now.getTime() - 15 * MINUTE).toISOString());
  if (error) throw error;
  for (const meeting of data) await job('late tutor', () => cancelIfLate(meeting), meeting.id);
}

async function cancelIfLate(meeting: { id: string; tutor_id: string; starts_at: string }) {
  const deadline = Date.parse(meeting.starts_at) + 15 * MINUTE;
  const joins = await db().from('attendance').select('joined_at').eq('meeting_id', meeting.id).eq('user_id', meeting.tutor_id);
  if (joins.error) throw joins.error;
  if (joins.data.some((j) => j.joined_at && Date.parse(j.joined_at) <= deadline)) return;
  // a webhook may still be on its way: ask the video server before blaming anyone
  let present;
  try {
    present = await listInRoom(meeting.id);
  } catch {
    await log({ action: 'job.failed', meetingId: meeting.id, reason: 'late check could not reach the video server' });
    return;
  }
  if (present.some((p) => p.identity === meeting.tutor_id && Number(p.joinedAt) * 1000 <= deadline)) {
    // or it got lost: without this the class would never go live, and so never be closed or paid
    await recordPresent(meeting.id, meeting.tutor_id);
    return;
  }
  await cancel(null, meeting.id, 'late', 'The tutor did not arrive within 15 minutes');
}
