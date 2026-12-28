import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { db } from '@/lib/db';
import { book, confirmBooking } from '@/lib/meetings';
import { confirmParticipants, endMeeting } from '@/lib/points';

export const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });

export async function sql(query: string, params: unknown[] = []) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return (await client.query(query, params)).rows;
  } finally {
    await client.end();
  }
}

export async function resetDb() {
  // truncate skips row triggers, so the append-only ledger does not block it
  await sql('truncate auth.users cascade');
  await sql('truncate public.audit');
  await sql('update settings set student_points = 10, tutor_points = 20, daily_cap = 2');
  await sql(`do $$ begin if exists (select 1 from information_schema.columns where table_name = 'settings' and column_name = 'wheel_on') then
    update settings set wheel_on = true, spin_cost = 200, odds_normal = 85, odds_rare = 10, odds_epic = 3, odds_legendary = 1.8, odds_mythic = 0.2,
      dup_normal = 1, dup_rare = 2, dup_epic = 5, dup_legendary = 10, dup_mythic = 20; end if; end $$`);
  await sql(`do $$ begin if to_regclass('public.items') is not null then truncate public.items cascade; end if; end $$`);
}

export type Opts = {
  fullName?: string;
  tutorStatus?: 'none' | 'pending' | 'approved';
  adminLevel?: 'none' | 'moderator' | 'owner';
  isActive?: boolean;
};

export async function createUser(opts: Opts = {}) {
  const email = `u${randomUUID().slice(0, 8)}@ntu.edu.vn`;
  const { data, error } = await db().auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  const profile = {
    full_name: opts.fullName ?? 'Test User',
    tutor_status: opts.tutorStatus ?? 'none',
    admin_level: opts.adminLevel ?? 'none',
    is_active: opts.isActive ?? true,
  };
  const updated = await db().from('profiles').update(profile).eq('id', data.user.id);
  if (updated.error) throw updated.error;
  return {
    id: data.user.id,
    email,
    fullName: profile.full_name,
    tutorStatus: profile.tutor_status,
    adminLevel: profile.admin_level,
    isActive: profile.is_active,
    blockedUntil: null,
    personalEmail: null,
    alumni: false,
    remindMinutes: 10,
    streak: 0,
    tickedToday: false,
    letterAi: null,
  };
}

export const inHours = (h: number) => new Date(Date.now() + h * 3600_000);

export const meetingInput = (over: Record<string, unknown> = {}) => ({
  topic: 'Travel stories',
  language: 'English',
  level: 'B1',
  startsAt: inHours(48),
  lengthMin: 45,
  seats: 5,
  ...over,
});

export async function bookAndConfirm(userId: string, meetingId: string) {
  await book(userId, meetingId);
  await confirmBooking(userId, meetingId);
}

/** Ends the class and has the tutor tick every booked student. */
export async function endAndPay(meetingId: string, endedAt: number) {
  await endMeeting(meetingId, endedAt);
  const [{ tutor_id }] = await sql('select tutor_id from meetings where id = $1', [meetingId]);
  const booked = await sql('select user_id from signups where meeting_id = $1', [meetingId]);
  const [{ counted }] = await sql('select counted from meetings where id = $1', [meetingId]);
  if (counted) await confirmParticipants(tutor_id, meetingId, booked.map((s) => s.user_id));
}
