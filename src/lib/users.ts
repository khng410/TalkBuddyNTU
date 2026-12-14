import 'server-only';
import { loadProfile, type Profile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { ignoreGone, removeFromRoom } from './livekit';

export async function assertAdmin(adminId: string) {
  const admin = await loadProfile(adminId);
  if (admin.adminLevel === 'none' || !admin.isActive) throw new AppError('Only an admin can do this');
}

export async function applyAsTutor(userId: string) {
  const { error } = await db().from('profiles').update({ tutor_status: 'pending' }).eq('id', userId).eq('tutor_status', 'none');
  if (error) throw error;
}

export const setTutorStatus = (adminId: string, userId: string, status: Profile['tutorStatus']) =>
  rpc<void>('set_tutor_status', { p_actor: adminId, p_target: userId, p_status: status });

export async function removeFromLiveRooms(userId: string) {
  const live = await db()
    .from('signups')
    .select('meeting_id, meetings!inner(status)')
    .eq('user_id', userId)
    .eq('meetings.status', 'live');
  const hosted = await db().from('meetings').select('id').eq('tutor_id', userId).eq('status', 'live');
  if (live.error ?? hosted.error) throw live.error ?? hosted.error;
  const rooms = [...live.data!.map((s) => s.meeting_id), ...hosted.data!.map((m) => m.id)];
  for (const meetingId of rooms) await ignoreGone(removeFromRoom(meetingId, userId));
}

export async function setActive(adminId: string, userId: string, value: boolean) {
  await rpc<void>('set_active', { p_actor: adminId, p_target: userId, p_value: value });
  if (value) return;
  await removeFromLiveRooms(userId);
}

export const setAdminLevel = (actorId: string, userId: string, level: Profile['adminLevel']) =>
  rpc<void>('set_admin_level', { p_actor: actorId, p_target: userId, p_level: level });

/** Applicants first, then everyone by name. */
export async function listUsers(adminId: string) {
  await assertAdmin(adminId);
  const { data, error } = await db().from('profiles').select('id, email, full_name, tutor_status, is_active, admin_level').order('full_name').limit(500);
  // ponytail: first 500 people; add search when the faculty outgrows it
  if (error) throw error;
  return data.sort((a, b) => Number(b.tutor_status === 'pending') - Number(a.tutor_status === 'pending'));
}
