import 'server-only';
import { loadProfile, type Profile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';

export async function assertAdmin(adminId: string) {
  const admin = await loadProfile(adminId);
  if (admin.adminLevel === 'none' || admin.suspended) throw new AppError('Only an admin can do this');
}

export async function applyAsTutor(userId: string) {
  const { error } = await db().from('profiles').update({ tutor_status: 'pending' }).eq('id', userId).eq('tutor_status', 'none');
  if (error) throw error;
}

export const setTutorStatus = (adminId: string, userId: string, status: Profile['tutorStatus']) =>
  rpc<void>('set_tutor_status', { p_actor: adminId, p_target: userId, p_status: status });

export const setSuspended = (adminId: string, userId: string, value: boolean) =>
  rpc<void>('set_suspended', { p_actor: adminId, p_target: userId, p_value: value });

export const setAdminLevel = (actorId: string, userId: string, level: Profile['adminLevel']) =>
  rpc<void>('set_admin_level', { p_actor: actorId, p_target: userId, p_level: level });

/** Applicants first, then everyone by name. */
export async function listUsers(adminId: string) {
  await assertAdmin(adminId);
  const { data, error } = await db().from('profiles').select('id, email, full_name, tutor_status, suspended, admin_level').order('full_name').limit(500);
  // ponytail: first 500 people; add search when the faculty outgrows it
  if (error) throw error;
  return data.sort((a, b) => Number(b.tutor_status === 'pending') - Number(a.tutor_status === 'pending'));
}
