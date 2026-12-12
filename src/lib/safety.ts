import 'server-only';
import { loadProfile } from './auth';
import { log } from './audit';
import { db, rpc } from './db';
import { AppError } from './errors';
import { ignoreGone, removeFromRoom } from './livekit';
import { getMeeting, listSignups, ownMeeting } from './meetings';
import { attendanceOf } from './points';
import { minutesPresent } from './settle';
import { assertAdmin } from './users';

export async function rate(studentId: string, meetingId: string, stars: number, comment = '') {
  const meeting = await getMeeting(meetingId);
  if (meeting?.status !== 'ended') throw new AppError('You can rate after the meeting has ended');
  const signup = (await listSignups(meetingId)).find((s) => s.user_id === studentId);
  // someone the tutor removed does not get to rate them
  if (signup?.status !== 'joined' || !(await attendanceOf(meetingId))[studentId]) {
    throw new AppError('Only students who attended can rate');
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new AppError('Choose 1 to 5 stars');
  const { error } = await db()
    .from('ratings')
    .insert({ meeting_id: meetingId, student_id: studentId, stars, comment: comment.trim().slice(0, 500) });
  if (error) throw error.code === '23505' ? new AppError('You already rated this meeting') : error;
}

export async function ratingsFor(viewerId: string, meetingId: string) {
  const meeting = await getMeeting(meetingId);
  const viewer = await loadProfile(viewerId);
  if (!meeting || (meeting.tutor_id !== viewerId && viewer.adminLevel === 'none')) throw new AppError('Only the tutor and admins see ratings');
  // no names: a tutor should not be able to hold a rating against a student
  const { data, error } = await db().from('ratings').select('stars, comment').eq('meeting_id', meetingId);
  if (error) throw error;
  return data;
}

export async function attendanceReport(tutorId: string, meetingId: string) {
  const meeting = await ownMeeting(tutorId, meetingId);
  const attended = await attendanceOf(meetingId);
  const end = Math.min(Date.now(), Date.parse(meeting.starts_at) + meeting.length_min * 60_000);
  return (await listSignups(meetingId))
    .filter((s) => attended[s.user_id])
    .map((s) => ({ id: s.user_id, name: s.profiles.full_name, minutes: Math.round(minutesPresent(attended[s.user_id], end)) }));
}

export async function report(tutorId: string, meetingId: string, studentId: string, reason: string) {
  await ownMeeting(tutorId, meetingId);
  if (!(await listSignups(meetingId)).some((s) => s.user_id === studentId)) throw new AppError('That student is not in this meeting');
  const text = reason.trim().slice(0, 500);
  if (!text) throw new AppError('Give a short reason');
  const { error } = await db().from('reports').insert({ meeting_id: meetingId, tutor_id: tutorId, student_id: studentId, reason: text });
  if (error) throw error;
  await log({ actorId: tutorId, action: 'report.file', subjectId: studentId, meetingId });
}

export async function block(tutorId: string, studentId: string) {
  const { data: theirs, error } = await db()
    .from('signups')
    .select('meeting_id, meetings!inner(tutor_id, status)')
    .eq('user_id', studentId)
    .eq('meetings.tutor_id', tutorId);
  if (error) throw error;
  if (!theirs.length) throw new AppError('You can only block students from your meetings');
  const added = await db().from('blocks').upsert({ tutor_id: tutorId, student_id: studentId });
  if (added.error) throw added.error;
  await log({ actorId: tutorId, action: 'tutor.block', subjectId: studentId });

  for (const row of theirs as unknown as { meeting_id: string; meetings: { status: string } }[]) {
    if (row.meetings.status === 'live') {
      // marked removed, so they are not paid for this meeting and do not count towards it
      const marked = await db().from('signups').update({ status: 'removed' }).eq('meeting_id', row.meeting_id).eq('user_id', studentId);
      if (marked.error) throw marked.error;
      await ignoreGone(removeFromRoom(row.meeting_id, studentId));
    }
    if (row.meetings.status === 'scheduled') {
      const removed = await db().from('signups').delete().eq('meeting_id', row.meeting_id).eq('user_id', studentId);
      if (removed.error) throw removed.error;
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

export async function listReports(adminId: string) {
  await assertAdmin(adminId);
  const { data, error } = await db()
    .from('reports')
    .select(
      'id, meeting_id, reason, status, created_at, student_id, tutor:profiles!reports_tutor_id_fkey(full_name), student:profiles!reports_student_id_fkey(full_name), meetings(topic)',
    )
    .order('status')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as unknown as {
    id: string;
    meeting_id: string;
    reason: string;
    status: 'open' | 'resolved';
    created_at: string;
    student_id: string;
    tutor: { full_name: string };
    student: { full_name: string };
    meetings: { topic: string };
  }[];
}

export const resolveReport = (adminId: string, reportId: string) => rpc<void>('resolve_report', { p_actor: adminId, p_report: reportId });
