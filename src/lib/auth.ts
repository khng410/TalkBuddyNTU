import 'server-only';
import { db } from './db';
import { AppError } from './errors';
import { currentUserId } from './session';

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  tutorStatus: 'none' | 'pending' | 'approved';
  isAdmin: boolean;
  suspended: boolean;
};

export async function loadProfile(id: string): Promise<Profile> {
  const { data, error } = await db().from('profiles').select('*').eq('id', id).single();
  if (error) throw error;
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    tutorStatus: data.tutor_status,
    isAdmin: data.is_admin,
    suspended: data.suspended,
  };
}

export async function requireUser(): Promise<Profile> {
  const id = await currentUserId();
  if (!id) throw new AppError('Please sign in');
  const user = await loadProfile(id);
  if (user.suspended) throw new AppError('Your account is suspended');
  return user;
}

export async function requireTutor() {
  const user = await requireUser();
  if (user.tutorStatus !== 'approved') throw new AppError('Only an approved tutor can do this');
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) throw new AppError('Only an admin can do this');
  return user;
}
