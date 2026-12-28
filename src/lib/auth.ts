import 'server-only';
import { cache } from 'react';
import { db } from './db';
import { AppError } from './errors';
import { currentUserId } from './session';
import { dayVN, formatVN } from './time';

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  tutorStatus: 'none' | 'pending' | 'approved';
  adminLevel: 'none' | 'moderator' | 'owner';
  /** False when deactivated by an admin, or while a block is running. */
  isActive: boolean;
  blockedUntil: string | null;
  /** The linked personal Google address, if any. */
  personalEmail: string | null;
  /** The last sign-in used the personal account. */
  alumni: boolean;
  /** How many minutes before a class the reminder email comes; null when switched off. */
  remindMinutes: number | null;
  /** Days in a row the site was opened, towards the 30-day gift. */
  streak: number;
  /** today's challenge already has its tick */
  tickedToday: boolean;
  /** May the AI read this person's classes to write Gió's letter? null: not asked yet. */
  letterAi: boolean | null;
};

export const loadProfile = cache(async (id: string): Promise<Profile> => {
  const { data, error } = await db().from('profiles').select('*').eq('id', id).single();
  if (error) throw error;
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    tutorStatus: data.tutor_status,
    adminLevel: data.admin_level,
    isActive: data.is_active && !(data.blocked_until && Date.parse(data.blocked_until) > Date.now()),
    blockedUntil: data.blocked_until,
    personalEmail: data.personal_email,
    alumni: data.alumni,
    remindMinutes: data.remind_by_email ? data.remind_minutes : null,
    streak: data.streak,
    tickedToday: data.tick_day === dayVN(new Date()),
    letterAi: data.letter_ai,
  };
});

export async function requireUser(): Promise<Profile> {
  const id = await currentUserId();
  if (!id) throw new AppError('Please sign in');
  const user = await loadProfile(id);
  if (user.blockedUntil && Date.parse(user.blockedUntil) > Date.now()) {
    throw new AppError(`Your account is blocked until ${formatVN(user.blockedUntil)}`);
  }
  if (!user.isActive) throw new AppError('Your account is deactivated');
  return user;
}

export async function requireTutor() {
  const user = await requireUser();
  if (user.tutorStatus !== 'approved') throw new AppError('Only an approved tutor can do this');
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.adminLevel === 'none') throw new AppError('Only an admin can do this');
  return user;
}

export async function requireOwner() {
  const user = await requireAdmin();
  if (user.adminLevel !== 'owner') throw new AppError('Only an owner can do this');
  return user;
}
