import { beforeAll, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/cron/close-meetings/route';
import { handleEvent } from '@/lib/attendance';
import { db } from '@/lib/db';
import { createMeeting, removeStudent } from '@/lib/meetings';
import { earnedPoints, weekClasses } from '@/lib/points';
import { endAndPay, createUser, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return { deleteRoom: vi.fn(async () => {}), removeParticipant: vi.fn(async () => {}) };
  }),
}));

const min = 60_000;

/** A meeting that began at `start`; everyone listed was there for `minutes`. */
async function held(start: string, minutes = 40, people?: { tutor: string; students: string[] }) {
  const tutor = people?.tutor ?? (await createUser({ tutorStatus: 'approved' })).id;
  const students = people?.students ?? [(await createUser()).id, (await createUser()).id, (await createUser()).id];
  const id = await createMeeting(tutor, meetingInput());
  for (const s of students) await bookAndConfirm(s, id);
  await sql('update meetings set starts_at = $2, status = $3 where id = $1', [id, start, 'live']);
  const from = Date.parse(start);
  for (const user of [tutor, ...students]) {
    await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}`, id, user, new Date(from), new Date(from + minutes * min)]);
  }
  return { id, tutor, students, end: from + minutes * min };
}

const entries = async (userId: string) =>
  (await db().from('ledger').select('role, amount, kind, meeting_id').eq('user_id', userId)).data!;
const meeting = async (id: string) => (await db().from('meetings').select('status, counted').eq('id', id).single()).data!;

describe('awarding points', () => {
  beforeAll(resetDb);

  test('awards 10 to each student and 20 to the tutor', async () => {
    const m = await held('2026-11-02T10:00:00+07:00');
    await endAndPay(m.id, m.end);
    expect(await entries(m.tutor)).toEqual([{ role: 'tutor', amount: 20, kind: 'earn', meeting_id: m.id }]);
    for (const s of m.students) expect(await entries(s)).toEqual([{ role: 'student', amount: 10, kind: 'earn', meeting_id: m.id }]);
    expect(await meeting(m.id)).toEqual({ status: 'ended', counted: true });
  });

  test('ending twice, even at the same moment, awards once', async () => {
    const m = await held('2026-11-03T10:00:00+07:00');
    await Promise.all([endAndPay(m.id, m.end), endAndPay(m.id, m.end)]);
    await endAndPay(m.id, m.end);
    expect(await entries(m.tutor)).toHaveLength(1);
  });

  test('an uncounted meeting is closed and writes no entries', async () => {
    const m = await held('2026-11-04T10:00:00+07:00', 29);
    await endAndPay(m.id, m.end);
    expect(await entries(m.tutor)).toHaveLength(0);
    expect(await meeting(m.id)).toEqual({ status: 'ended', counted: false });
  });

  test('a removed student earns nothing', async () => {
    const m = await held('2026-11-05T10:00:00+07:00');
    await removeStudent(m.tutor, m.id, m.students[0]);
    await endAndPay(m.id, m.end);
    expect(await entries(m.students[0])).toHaveLength(0);
    expect(await entries(m.tutor)).toHaveLength(0); // only 2 students left
  });

  test('third meeting of the day earns nothing; the next day earns again', async () => {
    const first = await held('2026-11-06T08:00:00+07:00');
    await endAndPay(first.id, first.end);
    for (const start of ['2026-11-06T13:00:00+07:00', '2026-11-06T23:00:00+07:00', '2026-11-07T00:30:00+07:00']) {
      const next = await held(start, 40, first);
      await endAndPay(next.id, next.end);
    }
    expect((await entries(first.tutor)).filter((e) => e.kind === 'earn')).toHaveLength(3);
    expect((await entries(first.students[0])).filter((e) => e.kind === 'earn')).toHaveLength(3);
  });

  test('ledger rows cannot be updated or deleted', async () => {
    await expect(sql('update ledger set amount = 999')).rejects.toThrow('append-only');
    await expect(sql('delete from ledger')).rejects.toThrow('append-only');
  });

  test('room_finished settles only once the meeting could count', async () => {
    const early = await held('2026-11-08T10:00:00+07:00', 10);
    const finished = (id: string, at: number) =>
      handleEvent({ event: 'room_finished', room: { name: id }, createdAt: BigInt(at / 1000) } as never);
    await finished(early.id, early.end);
    expect((await meeting(early.id)).status).toBe('live');
    const full = await held('2026-11-09T10:00:00+07:00', 40);
    await finished(full.id, full.end);
    expect(await meeting(full.id)).toEqual({ status: 'ended', counted: true });
  });
});

describe('close-meetings cron', () => {
  const call = (authorization: string) =>
    POST(new Request('http://test/api/cron/close-meetings', { method: 'POST', headers: { authorization } }));

  test('without the secret returns 401', async () => {
    expect((await call('Bearer wrong')).status).toBe(401);
  });

  test('closes a meeting 60 minutes after it began, and leaves a newer one', async () => {
    const old = await held(new Date(Date.now() - 61 * min).toISOString(), 61);
    const fresh = await held(new Date(Date.now() - 20 * min).toISOString(), 20);
    expect((await call(`Bearer ${process.env.CRON_SECRET}`)).status).toBe(200);
    expect((await meeting(old.id)).status).toBe('ended');
    expect((await meeting(fresh.id)).status).toBe('live');
  });
});

describe('weekly goal', () => {
  beforeAll(resetDb);
  const bonuses = async (userId: string) => (await entries(userId)).filter((e) => e.kind === 'bonus').map((e) => e.amount);
  /** Classes one after another with the same tutor and students. */
  async function series(...starts: string[]) {
    let people: { tutor: string; students: string[] } | undefined;
    const done = [];
    for (const start of starts) {
      const m = await held(start, 40, people);
      people = { tutor: m.tutor, students: m.students };
      await endAndPay(m.id, m.end);
      done.push(m);
    }
    return done;
  }

  test('the second counted class of a week pays one bonus, a third none', async () => {
    const [first] = await series('2027-01-04T10:00:00+07:00');
    expect(await bonuses(first.tutor)).toEqual([]);
    const [a] = await series('2027-01-11T10:00:00+07:00', '2027-01-13T10:00:00+07:00', '2027-01-17T10:00:00+07:00');
    expect(await bonuses(a.tutor)).toEqual([20]);
    expect(await bonuses(a.students[0])).toEqual([10]);
  });

  test('classes in different weeks do not add up', async () => {
    // Sunday evening and Monday morning, Vietnam time
    const [a] = await series('2027-01-24T20:00:00+07:00', '2027-01-25T08:00:00+07:00');
    expect(await bonuses(a.students[0])).toEqual([]);
  });

  test('reversing the class that completed the goal takes its bonus back', async () => {
  const [, second] = await series('2027-02-01T10:00:00+07:00', '2027-02-02T10:00:00+07:00');
    const [student] = second.students;
    await sql('select reverse_earnings($1, $2)', [student, second.id]);
    expect((await entries(student)).reduce((sum, e) => sum + e.amount, 0)).toBe(10);
    expect(await earnedPoints(student)).toBe(20);
    expect(await weekClasses(student, 'student', '2027-02-02T10:00:00+07:00')).toBe(2);
  });
});
