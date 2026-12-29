import 'server-only';
import { log } from './audit';
import { db } from './db';
import { assertAdmin } from './users';

const WEEK = 7 * 86_400_000;

/**
 * Tutors with 4 or more counted classes inside 7 days that the same 3 or more students came to.
 * A list for a human to look at; it never punishes anyone. Looks at the last 90 days.
 */
export async function suspicious(adminId: string, now = new Date()) {
  await assertAdmin(adminId);
  await log({ actorId: adminId, action: 'view.suspicious' });
  const { data, error } = await db()
    .from('meetings')
    .select('id, tutor_id, starts_at, profiles!meetings_tutor_id_fkey(full_name), signups(user_id, status, profiles(full_name)), attendance(user_id, joined_at)')
    .eq('counted', true)
    .gte('starts_at', new Date(now.getTime() - 90 * 86_400_000).toISOString())
    .order('starts_at');
  if (error) throw error;
  const meetings = data as unknown as {
    tutor_id: string;
    starts_at: string;
    profiles: { full_name: string };
    signups: { user_id: string; status: string; profiles: { full_name: string } }[];
    attendance: { user_id: string; joined_at: string | null }[];
  }[];

  const found = new Map<string, { tutorId: string; tutor: string; students: string[]; classes: number; from: string }>();
  for (const first of meetings) {
    if (found.has(first.tutor_id)) continue;
    const start = Date.parse(first.starts_at);
    const week = meetings.filter((m) => m.tutor_id === first.tutor_id && Date.parse(m.starts_at) >= start && Date.parse(m.starts_at) < start + WEEK);
    const came = new Map<string, { name: string; times: number }>();
    for (const m of week) {
      const present = new Set(m.attendance.filter((a) => a.joined_at).map((a) => a.user_id));
      for (const s of m.signups.filter((s) => s.status === 'joined' && present.has(s.user_id))) {
        came.set(s.user_id, { name: s.profiles.full_name, times: (came.get(s.user_id)?.times ?? 0) + 1 });
      }
    }
    const regulars = [...came.values()].filter((s) => s.times >= 4);
    if (regulars.length >= 3) {
      found.set(first.tutor_id, {
        tutorId: first.tutor_id,
        tutor: first.profiles.full_name,
        students: regulars.map((s) => s.name),
        classes: week.length,
        from: first.starts_at,
      });
    }
  }
  return [...found.values()];
}
