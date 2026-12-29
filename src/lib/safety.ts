import 'server-only';
import { loadProfile } from './auth';
import { log } from './audit';
import { db } from './db';
import { AppError } from './errors';
import { ignoreGone, removeFromRoom } from './livekit';
import { getMeeting, listSignups, taughtMeeting } from './meetings';
import { attendanceOf } from './presence';
import { roomOpensAt } from './room-clock';
import { minutesPresent } from './settle';

export async function rate(studentId: string, meetingId: string, stars: number, comment = '') {
  const meeting = await getMeeting(meetingId);
  if (meeting?.status !== 'ended') throw new AppError('You can rate after the class has ended');
  const signup = (await listSignups(meetingId)).find((s) => s.user_id === studentId);
  // someone the tutor removed does not get to rate them
  if (signup?.status !== 'joined' || !(await attendanceOf(meetingId))[studentId]) {
    throw new AppError('Only students who attended can rate');
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new AppError('Choose 1 to 5 stars');
  const { error } = await db()
    .from('ratings')
    .insert({ meeting_id: meetingId, student_id: studentId, stars, comment: comment.trim().slice(0, 500) });
  if (error) throw error.code === '23505' ? new AppError('You already rated this class') : error;
}

export async function hasRated(studentId: string, meetingId: string) {
  const { data, error } = await db().from('ratings').select('stars').eq('meeting_id', meetingId).eq('student_id', studentId).maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function ratingsFor(viewerId: string, meetingId: string) {
  const meeting = await getMeeting(meetingId);
  const viewer = await loadProfile(viewerId);
  if (!meeting || (meeting.tutor_id !== viewerId && viewer.adminLevel === 'none')) throw new AppError('Only the tutor and admins see ratings');
  if (meeting.tutor_id !== viewerId) await log({ actorId: viewerId, action: 'view.ratings', meetingId });
  // no names: a tutor should not be able to hold a rating against a student
  const { data, error } = await db().from('ratings').select('stars, comment').eq('meeting_id', meetingId);
  if (error) throw error;
  return data;
}

export async function attendanceReport(tutorId: string, meetingId: string) {
  const meeting = await taughtMeeting(tutorId, meetingId);
  const attended = await attendanceOf(meetingId);
  const end = Math.min(Date.now(), Date.parse(meeting.starts_at) + meeting.length_min * 60_000);
  return (await listSignups(meetingId))
    .filter((s) => attended[s.user_id])
    .map((s) => ({ id: s.user_id, name: s.profiles.full_name, minutes: Math.round(minutesPresent(attended[s.user_id], end)) }));
}

export async function block(tutorId: string, studentId: string) {
  const { data: theirs, error } = await db()
    .from('signups')
    .select('meeting_id, meetings!inner(tutor_id, status, starts_at)')
    .eq('user_id', studentId)
    .eq('meetings.tutor_id', tutorId);
  if (error) throw error;
  if (!theirs.length) throw new AppError('You can only block students from your classes');
  const added = await db().from('blocks').upsert({ tutor_id: tutorId, student_id: studentId });
  if (added.error) throw added.error;
  await log({ actorId: tutorId, action: 'tutor.block', subjectId: studentId });

  for (const row of theirs as unknown as { meeting_id: string; meetings: { status: string; starts_at: string } }[]) {
    if (row.meetings.status === 'live') {
      // marked removed, so they are not paid for this meeting and do not count towards it
      const marked = await db().from('signups').update({ status: 'removed' }).eq('meeting_id', row.meeting_id).eq('user_id', studentId);
      if (marked.error) throw marked.error;
      await ignoreGone(removeFromRoom(row.meeting_id, studentId));
    }
    if (row.meetings.status === 'scheduled') {
      const removed = await db().from('signups').delete().eq('meeting_id', row.meeting_id).eq('user_id', studentId);
      if (removed.error) throw removed.error;
      // the room opens before the class goes live, so they may be waiting in it
      if (Date.now() >= roomOpensAt(row.meetings.starts_at)) await ignoreGone(removeFromRoom(row.meeting_id, studentId));
    }
  }
}

export async function unblock(tutorId: string, studentId: string) {
  const { error } = await db().from('blocks').delete().eq('tutor_id', tutorId).eq('student_id', studentId);
  if (error) throw error;
  await log({ actorId: tutorId, action: 'tutor.unblock', subjectId: studentId });
}

export async function listBlocked(tutorId: string) {
  const { data, error } = await db().from('blocks').select('student_id, profiles!blocks_student_id_fkey(full_name)').eq('tutor_id', tutorId);
  if (error) throw error;
  return (data as unknown as { student_id: string; profiles: { full_name: string } }[]).map((b) => ({
    id: b.student_id,
    name: b.profiles.full_name,
  }));
}
