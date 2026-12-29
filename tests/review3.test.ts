import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { readFilter } from '@/app/admin/log/filter';
import { purchase } from '@/app/shop/actions';
import { db } from '@/lib/db';
import { fileReport, listCases, purgeEvidence } from '@/lib/integrity';
import { createMeeting, removeStudent, restoreStudent, updateMeeting } from '@/lib/meetings';
import { listChat, myMeetings } from '@/lib/memo';
import { currentUserId } from '@/lib/session';
import { balance, createItem, equip } from '@/lib/shop';
import { suspicious } from '@/lib/suspicious';
import { spin } from '@/lib/wheel';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn(), supabaseSession: vi.fn(), liveUserId: vi.fn(async () => 'live') }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), unstable_cache: (run: unknown) => run }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

beforeAll(resetDb);
afterEach(() => {
  vi.unstubAllGlobals();
});
const tutor = () => createUser({ tutorStatus: 'approved' });
const mails = (userId: string) => sql('select subject, body from emails where to_user = $1', [userId]);

describe('moving a class', () => {
  test('tells the booked students and those holding a seat the old and the new time, once', async () => {
    const [t, booked, holding, gone] = [await tutor(), await createUser(), await createUser(), await createUser()];
    const at = new Date('2027-05-07T12:00:00Z');
    const id = await createMeeting(t.id, meetingInput({ startsAt: at }));
    await bookAndConfirm(booked.id, id);
    await sql(`insert into signups (meeting_id, user_id, status, hold_expires_at) values ($1, $2, 'held', now() + interval '5 minutes')`, [id, holding.id]);
    await bookAndConfirm(gone.id, id);
    await removeStudent(t.id, id, gone.id);
    await updateMeeting(t.id, id, meetingInput({ startsAt: new Date('2027-05-06T12:00:00Z') }));
    for (const s of [booked, holding]) {
      const [mail, ...more] = await mails(s.id);
      expect(more).toEqual([]);
      expect(mail.subject).toBe('New time: Travel stories');
      for (const part of ['07 May 2027 19:00', '06 May 2027 19:00', `{site}/meetings/${id}`]) expect(mail.body).toContain(part);
    }
    expect(await mails(gone.id)).toEqual([]);
  });

  test('a change that leaves the time alone sends nothing', async () => {
    const [t, booked] = [await tutor(), await createUser()];
    const at = inHours(48);
    const id = await createMeeting(t.id, meetingInput({ startsAt: at }));
    await bookAndConfirm(booked.id, id);
    await updateMeeting(t.id, id, meetingInput({ startsAt: at, topic: 'Food' }));
    expect(await mails(booked.id)).toEqual([]);
  });
});

describe('one class at a time', () => {
  test('a tutor cannot publish or move a class onto another; one right after is fine', async () => {
    const t = await tutor();
    const at = inHours(48);
    const after = (min: number) => new Date(at.getTime() + min * 60_000);
    const first = await createMeeting(t.id, meetingInput({ startsAt: at, lengthMin: 45 }));
    await expect(createMeeting(t.id, meetingInput({ startsAt: after(44) }))).rejects.toThrow('already have a class');
    await expect(createMeeting(t.id, meetingInput({ startsAt: after(-44) }))).rejects.toThrow('already have a class');
    const second = await createMeeting(t.id, meetingInput({ startsAt: after(45) }));
    await expect(updateMeeting(t.id, second, meetingInput({ startsAt: after(30) }))).rejects.toThrow('already have a class');
    await expect(updateMeeting(t.id, first, meetingInput({ startsAt: at, lengthMin: 60 }))).rejects.toThrow('already have a class');
    await updateMeeting(t.id, first, meetingInput({ startsAt: at, lengthMin: 45, topic: 'Food' }));
    await expect(createMeeting((await tutor()).id, meetingInput({ startsAt: at }))).resolves.toBeTruthy();
  });

  test('nor onto a class they booked a seat in', async () => {
    const [t, other] = [await tutor(), await tutor()];
    const at = inHours(48);
    await bookAndConfirm(t.id, await createMeeting(other.id, meetingInput({ startsAt: at })));
    await expect(createMeeting(t.id, meetingInput({ startsAt: at }))).rejects.toThrow('already have a class');
  });

  test('two at the same moment: one is made', async () => {
    const t = await tutor();
    const input = meetingInput();
    const made = await Promise.allSettled([createMeeting(t.id, input), createMeeting(t.id, input)]);
    expect(made.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  test('two classes that already clash can still have their text changed', async () => {
    const t = await tutor();
    const at = inHours(48);
    const id = await createMeeting(t.id, meetingInput({ startsAt: at }));
    const other = await createMeeting(t.id, meetingInput({ startsAt: inHours(80) }));
    await sql('update meetings set starts_at = $2 where id = $1', [other, at]);
    await expect(updateMeeting(t.id, id, meetingInput({ startsAt: at, topic: 'Food' }))).resolves.toBeUndefined();
  });
});

describe('a spin asked for twice', () => {
  test('is paid once and gives the same prize; a new one is a new spin', async () => {
    const user = await createUser();
    const admin = await createUser({ adminLevel: 'owner' });
    for (const rarity of ['normal', 'rare', 'epic', 'legendary', 'mythic']) await createItem(admin.id, { shop: 'student', type: 'badge', name: rarity, rarity, look: '⭐' });
    await sql(`insert into ledger (user_id, role, amount, kind) values ($1, 'student', 1000, 'correction')`, [user.id]);
    const key = randomUUID();
    const [a, b] = await Promise.all([spin(user.id, 'student', key), spin(user.id, 'student', key)]);
    expect(b).toEqual(a);
    expect(await spin(user.id, 'student', key)).toEqual(a);
    expect(await balance(user.id, 'student')).toBe(800);
    await spin(user.id, 'student', randomUUID());
    expect(await balance(user.id, 'student')).toBe(600);
    // somebody else's key says nothing about their prize
    await expect(spin((await createUser()).id, 'student', key)).rejects.toThrow('points');
  });
});

test('a seat is not given back to a deactivated account', async () => {
  const [t, s] = [await tutor(), await createUser()];
  const id = await createMeeting(t.id, meetingInput());
  await bookAndConfirm(s.id, id);
  await removeStudent(t.id, id, s.id);
  await sql('update profiles set is_active = false where id = $1', [s.id]);
  await expect(restoreStudent(t.id, id, s.id)).rejects.toThrow('account');
});

/** A class with a student to report. */
async function reportable() {
  const [t, s] = [await tutor(), await createUser()];
  const id = await createMeeting(t.id, meetingInput());
  await bookAndConfirm(s.id, id);
  return { tutor: t, student: s, id };
}

describe('when there is a lot', () => {
  test('old open cases and waiting appeals stay on the list after 200 newer reports', async () => {
    const admin = await createUser({ adminLevel: 'owner' });
    const m = await reportable();
    const make = (age: string, state: string) =>
      sql(`insert into reports (reporter_id, accused_id, meeting_id, reason, status, created_at) values ($1, $2, $3, 'x', $4, now() - $5::interval) returning id`, [m.tutor.id, m.student.id, m.id, state, age]).then((r) => r[0].id);
    const [open, appealed, closed] = [await make('90 days', 'open'), await make('91 days', 'confirmed'), await make('92 days', 'resolved')];
    const [{ id: warning }] = await sql(`insert into warnings (user_id, meeting_id, report_id, reason, issued_by) values ($1, $2, $3, 'x', $4) returning id`, [m.student.id, m.id, appealed, admin.id]);
    await sql(`insert into appeals (warning_id, text) values ($1, 'No')`, [warning]);
    await sql(`insert into reports (reporter_id, accused_id, meeting_id, reason, status) select $1, $2, $3, 'x', 'resolved' from generate_series(1, 200)`, [m.tutor.id, m.student.id, m.id]);
    const ids = (await listCases(admin.id)).map((c) => c.id);
    expect(ids.slice(0, 2).sort()).toEqual([open, appealed].sort());
    expect(ids).not.toContain(closed);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('a file of a real report is kept when there are over 1000 others', async () => {
    const m = await reportable();
    const path = `pending/${m.tutor.id}/${randomUUID()}`;
    const stray = `pending/${m.tutor.id}/${randomUUID()}`;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const p of [path, stray]) await db().storage.from('evidence').upload(p, png, { contentType: 'image/png' });
    const [{ id: other }] = await sql(`insert into reports (reporter_id, accused_id, meeting_id, reason) values ($1, $2, $3, 'x') returning id`, [m.student.id, m.tutor.id, m.id]);
    await sql(`insert into evidence (report_id, path) select $1, 'pending/x/' || n from generate_series(1, 1001) n`, [other]);
    await fileReport(m.tutor.id, m.id, m.student.id, 'x', { paths: [path] });
    await purgeEvidence(new Date(Date.now() + 2 * 86_400_000));
    expect((await db().storage.from('evidence').download(path)).error).toBeNull();
    expect((await db().storage.from('evidence').download(stray)).error).not.toBeNull();
  });

  test('the newest chat messages are the ones shown, oldest first', async () => {
    const m = await reportable();
    await sql(`insert into chat (meeting_id, user_id, text) select $1, $2, 'line ' || n from generate_series(1, 1002) n`, [m.id, m.student.id]);
    const chat = await listChat(m.tutor.id, m.id);
    expect([chat[0].text, chat.at(-1)!.text, chat.length]).toEqual(['line 3', 'line 1002', 1000]);
  });
});

describe('someone the video server never saw arrive did not come', () => {
  /** Four counted classes in a week with the same three students; the last student has only a leave on record. */
  async function week(seen: boolean) {
    const [t, ...students] = [await tutor(), await createUser(), await createUser(), await createUser()];
    for (let i = 1; i <= 4; i++) {
      const id = await createMeeting(t.id, meetingInput({ startsAt: inHours(24 * i) }));
      for (const s of students) await bookAndConfirm(s.id, id);
      await sql(`update meetings set starts_at = starts_at - interval '8 days', status = 'ended', counted = true, ended_at = now() where id = $1`, [id]);
      for (const s of students) {
        const joined = seen || s !== students[2] ? new Date() : null;
        await sql('insert into attendance values ($1, $2, $3, $4, now())', [`PA_${id}_${s.id}`, id, s.id, joined]);
      }
    }
    return { tutor: t, students };
  }

  test('so the class is not in their list, nor counted as a regular visit', async () => {
    const [real, partly] = [await week(true), await week(false)];
    expect(await myMeetings(partly.students[0].id, '')).toHaveLength(4);
    expect(await myMeetings(partly.students[2].id, '')).toEqual([]);
    const listed = await suspicious((await createUser({ adminLevel: 'owner' })).id);
    expect(listed.map((s) => s.tutorId)).toEqual([real.tutor.id]);
  });
});

describe('failures are told', () => {
  test('the log search does not take a failed lookup for an unknown person', async () => {
    const real = globalThis.fetch;
    expect(await readFilter({ email: 'nobody@ntu.edu.vn' })).toBeNull();
    vi.stubGlobal('fetch', async (url: RequestInfo | URL, init?: RequestInit) => (String(url).includes('/profiles') ? new Response('{"message":"down"}', { status: 400 }) : real(url, init)));
    await expect(readFilter({ email: 'nobody@ntu.edu.vn' })).rejects.toBeTruthy();
  });

  test('someone blocked who buys is sent back with the reason, and it is logged', async () => {
    const user = await createUser();
    await sql(`update profiles set blocked_until = now() + interval '1 year' where id = $1`, [user.id]);
    vi.mocked(currentUserId).mockResolvedValue(user.id);
    await expect(purchase('kind=hat', randomUUID())).rejects.toThrow(/redirect \/shop\?kind=hat&error=Your%20account%20is%20blocked/);
    expect(await sql(`select 1 from audit where action = 'refused' and actor_id = $1`, [user.id])).toHaveLength(1);
  });

  test('wearing a shop avatar fails loudly when the own photo cannot be taken off', async () => {
    const [user, admin] = [await createUser(), await createUser({ adminLevel: 'owner' })];
    const item = await createItem(admin.id, { shop: 'student', type: 'avatar', name: 'Fox', rarity: 'normal', look: '🦊' });
    await sql('insert into inventory (user_id, item_id) values ($1, $2)', [user.id, item]);
    await sql(`insert into profile_photos (user_id, image, in_use) values ($1, 'x', true)`, [user.id]);
    await sql(`create or replace function public.test_break() returns trigger language plpgsql as $$ begin raise exception 'broken'; end $$`);
    await sql(`create trigger test_break before update on public.profile_photos for each row execute function public.test_break()`);
    try {
      await expect(equip(user.id, item)).rejects.toBeTruthy();
    } finally {
      await sql('drop function public.test_break() cascade');
    }
    expect(await sql('select 1 from inventory where user_id = $1 and equipped', [user.id])).toEqual([]);
  });
});
