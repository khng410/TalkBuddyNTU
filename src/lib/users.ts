import 'server-only';
import { loadProfile, type Profile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { ignoreGone, removeFromRoom } from './livekit';
import { ROOM_OPENS_BEFORE } from './room-clock';

export async function assertAdmin(adminId: string) {
  const admin = await loadProfile(adminId);
  if (admin.adminLevel === 'none' || !admin.isActive) throw new AppError('Only an admin can do this');
}

export const setTutorStatus = (adminId: string, userId: string, status: Profile['tutorStatus']) =>
  rpc<void>('set_tutor_status', { p_actor: adminId, p_target: userId, p_status: status });

/** Puts someone out of every room that is open now. Not looked up by their seats: losing the account has already deleted those. */
export async function removeFromOpenRooms(userId: string) {
  const { data, error } = await db()
    .from('meetings')
    .select('id')
    .or(`status.eq.live,and(status.eq.scheduled,starts_at.lte.${new Date(Date.now() + ROOM_OPENS_BEFORE).toISOString()})`);
  if (error) throw error;
  for (const { id } of data) await ignoreGone(removeFromRoom(id, userId));
}

export async function setActive(adminId: string, userId: string, value: boolean) {
  await rpc<void>('set_active', { p_actor: adminId, p_target: userId, p_value: value });
  if (value) return;
  await removeFromOpenRooms(userId);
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
