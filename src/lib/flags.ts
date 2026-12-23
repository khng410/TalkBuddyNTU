import 'server-only';
import { db, rpc } from './db';
import { assertAdmin } from './users';

export type FlagReason = 'tutor_late' | 'late_cancel' | 'student_no_show' | 'late_release';
export type Role = 'student' | 'tutor';

export const addFlag = (userId: string, role: Role, meetingId: string, reason: FlagReason, actorId: string | null = null) =>
  rpc<void>('add_flag', { p_user: userId, p_role: role, p_meeting: meetingId, p_reason: reason, p_actor: actorId });

export const removeFlag = (adminId: string, flagId: string) => rpc<void>('remove_flag', { p_actor: adminId, p_flag: flagId });

/** When the person's ban from this shop ends, or null if it never started. */
export async function bannedUntil(userId: string, role: Role) {
  const until = await rpc<string | null>('banned_until', { p_user: userId, p_role: role });
  return until ? new Date(until) : null;
}

export const shopClosed = (userId: string, role: Role) => rpc<boolean>('shop_closed', { p_user: userId, p_role: role });

export async function listFlags(adminId: string) {
  await assertAdmin(adminId);
  const { data, error } = await db()
    .from('flags')
    .select('id, user_id, role, reason, created_at, meeting_id, profiles(full_name), meetings(topic)')
    .is('removed_at', null)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as unknown as {
    id: string;
    user_id: string;
    role: Role;
    reason: FlagReason;
    created_at: string;
    meeting_id: string;
    profiles: { full_name: string };
    meetings: { topic: string };
  }[];
}
