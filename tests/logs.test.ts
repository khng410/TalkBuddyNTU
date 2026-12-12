import { beforeAll, describe, expect, test, vi } from 'vitest';
import { verifyCode } from '@/app/login/actions';
import { exportLog, log, purgeLogs, searchLog } from '@/lib/audit';
import { db } from '@/lib/db';
import { appeal, confirmCheating, decideAppeal, evidenceFor, fileReport, listCases, purgeEvidence } from '@/lib/integrity';
import { createMeeting } from '@/lib/meetings';
import { ratingsFor } from '@/lib/safety';
import { currentUserId, supabaseSession } from '@/lib/session';
import { suspicious } from '@/lib/suspicious';
import { setAdminLevel } from '@/lib/users';
import { act } from '@/lib/web';
import { bookAndConfirm, createUser, endAndPay, meetingInput, resetDb, sql } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return { removeParticipant: vi.fn(async () => {}) };
  }),
}));
vi.mock('@/lib/session', () => ({ currentUserId: vi.fn(), supabaseSession: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const owner = () => createUser({ adminLevel: 'owner' });
const actions = async (where = 'true', params: unknown[] = []) =>
  (await sql(`select action from audit where ${where} order by id`, params)).map((r) => r.action);
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
let n = 0;
/** A finished, counted class; `startsAt` defaults to a different day every time. */
async function held(tutor?: string, students: string[] = [], startsAt = Date.UTC(2026, 0, 1 + 10 * n++, 3)) {
  tutor ??= (await createUser({ tutorStatus: 'approved' })).id;
  students = [...students];
  while (students.length < 3) students.push((await createUser()).id);
  const id = await createMeeting(tutor, meetingInput());
  for (const s of students) await bookAndConfirm(s, id);
  await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [id, new Date(startsAt)]);
  for (const user of [tutor, ...students]) {
    await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}`, id, user, new Date(startsAt), new Date(startsAt + 40 * 60_000)]);
  }
  await endAndPay(id, startsAt + 40 * 60_000);
  return { id, tutor, students };
}
const chatLine = async (meetingId: string, userId: string) =>
  Number((await sql(`insert into chat (meeting_id, user_id, text) values ($1, $2, 'x') returning id`, [meetingId, userId]))[0].id);

describe('what is logged', () => {
  beforeAll(resetDb);

  test('successful and failed sign-ins, without the code', async () => {
    const user = await createUser();
    const verifyOtp = vi.fn().mockResolvedValueOnce({ error: { message: 'bad' } }).mockResolvedValueOnce({ error: null, data: { user: { id: user.id } } });
    vi.mocked(supabaseSession).mockResolvedValue({ auth: { verifyOtp } } as never);
    for (let i = 0; i < 2; i++) await expect(verifyCode(form({ email: user.email, token: '482913' }))).rejects.toThrow('redirect');
    const rows = await sql(`select * from audit where action like 'login.%' order by id`);
    expect(rows.map((r) => [r.action, r.actor_id, r.subject_id])).toEqual([
      ['login.failed', null, user.id],
      ['login.ok', user.id, user.id],
    ]);
    expect(JSON.stringify(rows)).not.toContain('482913');
  });

  test('a refused admin action', async () => {
    const [mod, user] = [await createUser({ adminLevel: 'moderator' }), await createUser()];
    vi.mocked(currentUserId).mockResolvedValue(mod.id);
    await expect(act('/admin/users?x=1', () => setAdminLevel(mod.id, user.id, 'owner'))).rejects.toThrow('redirect');
    expect(await sql(`select actor_id, reason from audit where action = 'refused' and actor_id is not null`)).toEqual([
      { actor_id: mod.id, reason: '/admin/users: Only an owner can do this' },
    ]);
  });

  test('admins opening ratings, cases, evidence or the log, but not a tutor reading their own ratings', async () => {
    const admin = await owner();
    const m = await held();
    const report = await fileReport(m.tutor, m.id, m.students[0], 'x', { chatIds: [await chatLine(m.id, m.students[0])] });
    await ratingsFor(m.tutor, m.id);
    expect(await actions(`action like 'view.%'`)).toEqual([]);
    await ratingsFor(admin.id, m.id);
    await listCases(admin.id);
    await evidenceFor(admin.id, report);
    await searchLog(admin.id, {});
    expect(await actions(`actor_id = $1 and action like 'view.%'`, [admin.id])).toEqual(['view.ratings', 'view.cases', 'view.evidence', 'view.log']);
  });

  test('a case shows report, decision, reversal and appeal in order', async () => {
    const [first, second] = [await owner(), await owner()];
    const m = await held();
    const report = await fileReport(m.tutor, m.id, m.students[0], 'x', { chatIds: [await chatLine(m.id, m.students[0])] });
    await confirmCheating(first.id, report, 'Proven');
    const [{ id: warning }] = await sql('select id from warnings where report_id = $1', [report]);
    await appeal(m.students[0], warning, 'No');
    const [{ id }] = await sql('select id from appeals where warning_id = $1', [warning]);
    await decideAppeal(second.id, id, false, 'Clear enough');
    const entries = (await searchLog(first.id, { caseId: report })).map((e) => e.action).reverse();
    expect(entries).toEqual(['report.file', 'points.reverse', 'case.confirm', 'appeal.file', 'appeal.decide']);
  });
});

describe('export and keeping for one year', () => {
  beforeAll(resetDb);

  test('only an owner exports, and cells a spreadsheet would run are escaped', async () => {
    const admin = await owner();
    for (const reason of ['=1+1', '+1', '-1', '@x', 'a "quoted", line']) await log({ action: 'test', reason });
    await expect(exportLog((await createUser({ adminLevel: 'moderator' })).id, {})).rejects.toThrow('owner');
    const csv = await exportLog(admin.id, {});
    for (const cell of [`"'=1+1"`, `"'+1"`, `"'-1"`, `"'@x"`, `"a ""quoted"", line"`]) expect(csv).toContain(cell);
    expect(csv.split('\n')[0]).toContain('"when"');
  });

  test('entries older than a year are purged once a day; newer ones and the ledger stay', async () => {
    const m = await held();
    await sql(`insert into audit (at, action) values (now() - interval '367 days', 'old'), (now() - interval '300 days', 'recent')`);
    await sql(`update audit set at = at where false`);
    expect(await purgeLogs(new Date())).toBe(true);
    expect(await actions(`action in ('old', 'recent')`)).toEqual(['recent']);
    expect((await db().from('ledger').select('id').eq('meeting_id', m.id)).data!.length).toBe(4);
    expect(await purgeLogs(new Date())).toBe(false);
    await expect(sql(`delete from audit`)).rejects.toThrow('append-only');
  });

  test('evidence older than a year is deleted, files included', async () => {
    const m = await held();
    const path = `pending/${m.tutor}/${crypto.randomUUID()}`;
    await db().storage.from('evidence').upload(path, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), { contentType: 'image/png' });
    const report = await fileReport(m.tutor, m.id, m.students[0], 'x', { paths: [path] });
    await purgeEvidence(new Date());
    expect((await db().storage.from('evidence').download(path)).error).toBeNull();
    await sql(`update reports set created_at = now() - interval '367 days' where id = $1`, [report]);
    await purgeEvidence(new Date());
    expect((await sql('select * from evidence where report_id = $1', [report])).length).toBe(0);
    expect((await db().storage.from('evidence').download(path)).error).not.toBeNull();
  });
});

describe('suspicious activity', () => {
  beforeAll(resetDb);

  test('4 counted classes in 7 days with the same 3 students is listed; 3 classes are not', async () => {
    const admin = await owner();
    const day = 86_400_000;
    const group = async () => {
      const tutor = (await createUser({ tutorStatus: 'approved' })).id;
      const students = [(await createUser()).id, (await createUser()).id, (await createUser()).id];
      return { tutor, students };
    };
    const [often, less] = [await group(), await group()];
    for (let i = 0; i < 4; i++) await held(often.tutor, often.students, Date.UTC(2026, 2, 2, 3) + i * 2 * day);
    for (let i = 0; i < 3; i++) await held(less.tutor, less.students, Date.UTC(2026, 2, 2, 3) + i * 2 * day);
    const listed = await suspicious(admin.id, new Date(Date.UTC(2026, 2, 20)));
    expect(listed.map((s) => [s.tutorId, s.students.length, s.classes])).toEqual([[often.tutor, 3, 4]]);
    await expect(suspicious(often.tutor)).rejects.toThrow('admin');
  });
});
