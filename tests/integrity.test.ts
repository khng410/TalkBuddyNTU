import { beforeAll, describe, expect, test, vi } from 'vitest';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { shopClosed } from '@/lib/flags';
import { appeal, confirmCheating, decideAppeal, evidenceFor, fileReport, liftBlock, listCases } from '@/lib/integrity';
import { createMeeting } from '@/lib/meetings';
import { currentUserId } from '@/lib/session';
import { balance } from '@/lib/shop';
import { bookAndConfirm, createUser, endAndPay, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({ removeParticipant: vi.fn(async () => {}) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));
vi.mock('@/lib/session', () => ({ currentUserId: vi.fn() }));

const owner = () => createUser({ adminLevel: 'owner' });
let day = 0;
/** A finished, counted and paid class with three students. */
async function held(people?: { tutor?: string; students?: string[] }) {
  const tutor = people?.tutor ?? (await createUser({ tutorStatus: 'approved' })).id;
  const students = [...(people?.students ?? [])];
  while (students.length < 3) students.push((await createUser()).id);
  const id = await createMeeting(tutor, meetingInput());
  for (const s of students) await bookAndConfirm(s, id);
  const start = Date.UTC(2026, 0, 1 + day++, 3);
  await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [id, new Date(start)]);
  for (const user of [tutor, ...students]) {
    await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}`, id, user, new Date(start), new Date(start + 40 * 60_000)]);
  }
  await endAndPay(id, start + 40 * 60_000);
  return { id, tutor, students };
}
const chatLine = async (meetingId: string, userId: string) =>
  Number((await sql(`insert into chat (meeting_id, user_id, text) values ($1, $2, 'copied') returning id`, [meetingId, userId]))[0].id);
/** The tutor reports the first student, with a chat message as evidence. */
async function accuse(m: { id: string; tutor: string; students: string[] }, accused = m.students[0]) {
  return fileReport(m.tutor, m.id, accused, 'Read from a script', { chatIds: [await chatLine(m.id, accused)] });
}
const confirmed = async (adminId: string, accused?: string) => {
  const m = await held(accused ? { students: [accused] } : undefined);
  const report = await accuse(m);
  await confirmCheating(adminId, report, 'Cheating shown in the chat');
  return { ...m, report };
};
const warnings = (userId: string) => sql('select * from warnings where user_id = $1 and removed_at is null order by created_at', [userId]);
const age = (userId: string, interval: string) => sql(`update warnings set created_at = created_at - $2::interval where user_id = $1`, [userId, interval]);
const as = (id: string) => vi.mocked(currentUserId).mockResolvedValue(id);
const file = async (userId: string, bytes: number[], size = bytes.length) => {
  const path = `pending/${userId}/${crypto.randomUUID()}`;
  const body = new Uint8Array(size);
  body.set(bytes);
  const { error } = await db().storage.from('evidence').upload(path, body, { contentType: 'image/png' });
  return { path, error };
};
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe('reports', () => {
  beforeAll(resetDb);

  test('a report needs a reason and evidence', async () => {
    const m = await held();
    await expect(fileReport(m.tutor, m.id, m.students[0], 'Cheating', {})).rejects.toThrow('evidence');
    await expect(fileReport(m.tutor, m.id, m.students[0], '  ', { chatIds: [await chatLine(m.id, m.students[0])] })).rejects.toThrow('reason');
  });

  test('only people from that class report each other, students the tutor too', async () => {
    const m = await held();
    const chat = [await chatLine(m.id, m.tutor)];
    const outsider = (await createUser()).id;
    await expect(fileReport(outsider, m.id, m.tutor, 'x', { chatIds: chat })).rejects.toThrow('class');
    await expect(fileReport(m.tutor, m.id, outsider, 'x', { chatIds: chat })).rejects.toThrow('class');
    await expect(fileReport(m.tutor, m.id, m.tutor, 'x', { chatIds: chat })).rejects.toThrow('yourself');
    await expect(fileReport(m.students[0], m.id, m.tutor, 'Did not teach', { chatIds: chat })).resolves.toBeTruthy();
    const other = await held();
    await expect(fileReport(other.tutor, other.id, other.students[0], 'x', { chatIds: chat })).rejects.toThrow('that class');
  });

  test('a file must be an image or PDF, at most 5 MB, and there are at most three', async () => {
    const m = await held();
    const send = (paths: string[]) => fileReport(m.tutor, m.id, m.students[0], 'x', { paths });
    const text = await file(m.tutor, [...Buffer.from('not a picture')]);
    await expect(send([text.path])).rejects.toThrow('image or PDF');
    expect((await file(m.tutor, PNG, 5 * 1024 * 1024 + 1)).error).toBeTruthy();
    const four = [];
    for (let i = 0; i < 4; i++) four.push((await file(m.tutor, PNG)).path);
    await expect(send(four)).rejects.toThrow('3 files');
    await expect(send([(await file(m.students[1], PNG)).path])).rejects.toThrow('upload');
    await expect(send(four.slice(0, 3))).resolves.toBeTruthy();
  });

  test('only admins who are not involved open evidence', async () => {
    const m = await held();
    const { path } = await file(m.tutor, PNG);
    const report = await fileReport(m.tutor, m.id, m.students[0], 'x', { paths: [path], chatIds: [await chatLine(m.id, m.students[0])] });
    await expect(evidenceFor(m.students[1], report)).rejects.toThrow('admin');
    const seen = await evidenceFor((await owner()).id, report);
    expect(seen.chat.map((c) => c.text)).toEqual(['copied']);
    expect((await fetch(seen.files[0])).status).toBe(200);
    const involved = await held({ students: [(await owner()).id] });
    const theirs = await accuse(involved, involved.students[1]);
    await expect(evidenceFor(involved.students[0], theirs)).rejects.toThrow('yourself or your class');
  });
});

describe('confirmed cheating', () => {
  beforeAll(resetDb);

  test('takes back that class only and warns once, even when submitted twice', async () => {
    const admin = await owner();
    const earlier = await held();
    const m = await held({ students: [earlier.students[0]] });
    const report = await accuse(m);
    await expect(confirmCheating(m.students[1], report, 'x')).rejects.toThrow('admin');
    await expect(confirmCheating(admin.id, report, ' ')).rejects.toThrow('reason');
    await Promise.all([confirmCheating(admin.id, report, 'Proven'), confirmCheating(admin.id, report, 'Proven')]);
    expect(await balance(m.students[0], 'student')).toBe(10); // the earlier class stays
    expect(await warnings(m.students[0])).toHaveLength(1);
    expect(await sql('select subject from emails where to_user = $1', [m.students[0]])).toHaveLength(1);
    // a second report about the same class adds no second warning
    const again = await fileReport(m.students[1], m.id, m.students[0], 'Same thing', { chatIds: [await chatLine(m.id, m.students[0])] });
    await confirmCheating(admin.id, again, 'Proven');
    expect(await warnings(m.students[0])).toHaveLength(1);
    expect(await balance(m.students[0], 'student')).toBe(10);
  });

  test('spent points leave a negative balance', async () => {
    const m = await held();
    await db().from('ledger').insert({ user_id: m.students[0], role: 'student', amount: -10, kind: 'spend' });
    await confirmCheating((await owner()).id, await accuse(m), 'Proven');
    expect(await balance(m.students[0], 'student')).toBe(-10);
  });

  test('confirming before the ticks still leaves the class unpaid', async () => {
    const m = await held();
    await sql('update meetings set paid_at = null where id = $1', [m.id]);
    const fresh = await createMeeting(m.tutor, meetingInput());
    const students = [(await createUser()).id, (await createUser()).id, (await createUser()).id];
    for (const s of students) await bookAndConfirm(s, fresh);
    const start = Date.UTC(2026, 3, 1);
    await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [fresh, new Date(start)]);
    for (const user of [m.tutor, ...students]) {
      await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${fresh}_${user}`, fresh, user, new Date(start), new Date(start + 40 * 60_000)]);
    }
    const report = await accuse({ id: fresh, tutor: m.tutor, students });
    await confirmCheating((await owner()).id, report, 'Proven');
    await endAndPay(fresh, start + 40 * 60_000);
    expect(await balance(students[0], 'student')).toBe(0);
    expect(await balance(students[1], 'student')).toBe(10);
  });

  test('two warnings close both shops for six months, one does not; after 12 months they stop counting', async () => {
    const admin = await owner();
    const user = (await createUser()).id;
    await confirmed(admin.id, user);
    for (const role of ['student', 'tutor'] as const) expect(await shopClosed(user, role)).toBe(false);
    await confirmed(admin.id, user);
    for (const role of ['student', 'tutor'] as const) expect(await shopClosed(user, role)).toBe(true);
    await age(user, '5 months 27 days');
    expect(await shopClosed(user, 'student')).toBe(true);
    await age(user, '10 days');
    expect(await shopClosed(user, 'student')).toBe(false);
    await age(user, '7 months');
    await confirmed(admin.id, user);
    expect(await shopClosed(user, 'student')).toBe(false);
  });

  test('the third warning blocks the account for a year and releases bookings and classes', async () => {
    const admin = await owner();
    const user = (await createUser({ tutorStatus: 'approved' })).id;
    await confirmed(admin.id, user);
    await confirmed(admin.id, user);
    const hosted = await createMeeting(user, meetingInput());
    const booked = await createMeeting((await createUser({ tutorStatus: 'approved' })).id, meetingInput());
    await bookAndConfirm(user, booked);
    await confirmed(admin.id, user);
    as(user);
    await expect(requireUser()).rejects.toThrow('blocked until');
    expect((await db().from('meetings').select('status').eq('id', hosted).single()).data!.status).toBe('cancelled');
    expect((await db().from('signups').select('meeting_id').eq('meeting_id', booked)).data).toEqual([]);
    await expect(liftBlock((await createUser({ adminLevel: 'moderator' })).id, user, 'sorry')).rejects.toThrow('owner');
    await sql(`update profiles set blocked_until = now() - interval '1 second' where id = $1`, [user]);
    await expect(requireUser()).resolves.toBeTruthy();
    await sql(`update profiles set blocked_until = now() + interval '1 year' where id = $1`, [user]);
    await liftBlock(admin.id, user, 'Appeal by letter');
    await expect(requireUser()).resolves.toBeTruthy();
  });

  test('an admin cannot decide a case about themselves or their class', async () => {
    const admin = await owner();
    const m = await held({ students: [(await createUser()).id, admin.id] });
    await expect(confirmCheating(admin.id, await accuse(m), 'x')).rejects.toThrow('yourself or your class');
    expect((await listCases(admin.id)).map((c) => c.meeting_id)).not.toContain(m.id);
  });
});

describe('appeals', () => {
  beforeAll(resetDb);

  test('only the person, within 7 days, once', async () => {
    const m = await confirmed((await owner()).id);
    const [w] = await warnings(m.students[0]);
    await expect(appeal(m.students[1], w.id, 'x')).rejects.toThrow('not your warning');
    await age(m.students[0], '7 days 1 minute');
    await expect(appeal(m.students[0], w.id, 'x')).rejects.toThrow('7 days');
    await age(m.students[0], '-2 minutes');
    await appeal(m.students[0], w.id, 'I did not');
    await expect(appeal(m.students[0], w.id, 'again')).rejects.toThrow('already');
  });

  test('another admin decides; upholding restores points, warning, shops and block', async () => {
    const [first, second] = [await owner(), await owner()];
    const user = (await createUser()).id;
    await confirmed(first.id, user);
    await confirmed(first.id, user);
    await confirmed(first.id, user);
    const last = (await warnings(user))[2];
    await appeal(user, last.id, 'Wrong person');
    const [{ id }] = await sql('select id from appeals where warning_id = $1', [last.id]);
    await expect(decideAppeal(first.id, id, true, 'x')).rejects.toThrow('different admin');
    await decideAppeal(second.id, id, true, 'Mistaken identity');
    await decideAppeal(second.id, id, true, 'Mistaken identity');
    expect(await warnings(user)).toHaveLength(2);
    expect(await balance(user, 'student')).toBe(10);
    expect((await sql('select blocked_until from profiles where id = $1', [user]))[0].blocked_until).toBeNull();
  });

  test('a refused appeal changes nothing', async () => {
    const [first, second] = [await owner(), await owner()];
    const m = await confirmed(first.id);
    const [w] = await warnings(m.students[0]);
    await appeal(m.students[0], w.id, 'Please');
    const [{ id }] = await sql('select id from appeals where warning_id = $1', [w.id]);
    await decideAppeal(second.id, id, false, 'The evidence is clear');
    expect(await warnings(m.students[0])).toHaveLength(1);
    expect(await balance(m.students[0], 'student')).toBe(0);
  });
});
