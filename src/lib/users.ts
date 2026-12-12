import 'server-only';
import { loadProfile, type Profile } from './auth';
import { db } from './db';
import { AppError } from './errors';

export async function assertAdmin(adminId: string) {
  const admin = await loadProfile(adminId);
  if (!admin.isAdmin || admin.suspended) throw new AppError('Only an admin can do this');
}

export async function applyAsTutor(userId: string) {
  const { error } = await db().from('profiles').update({ tutor_status: 'pending' }).eq('id', userId).eq('tutor_status', 'none');
  if (error) throw error;
}

export async function setTutorStatus(adminId: string, userId: string, status: Profile['tutorStatus']) {
  await assertAdmin(adminId);
  const { error } = await db().from('profiles').update({ tutor_status: status }).eq('id', userId);
  if (error) throw error;
  if (status !== 'approved') {
    const cancelled = await db().from('meetings').update({ status: 'cancelled' }).eq('tutor_id', userId).eq('status', 'scheduled');
    if (cancelled.error) throw cancelled.error;
  }
}

export async function setSuspended(adminId: string, userId: string, value: boolean) {
  await assertAdmin(adminId);
  if (adminId === userId && value) throw new AppError('You cannot suspend yourself');
  const { error } = await db().from('profiles').update({ suspended: value }).eq('id', userId);
  if (error) throw error;
}

/** Applicants first, then everyone by name. */
export async function listUsers(adminId: string) {
  await assertAdmin(adminId);
  const { data, error } = await db().from('profiles').select('id, email, full_name, tutor_status, suspended').order('full_name').limit(500);
  // ponytail: first 500 people; add search when the faculty outgrows it
  if (error) throw error;
  return data.sort((a, b) => Number(b.tutor_status === 'pending') - Number(a.tutor_status === 'pending'));
}
