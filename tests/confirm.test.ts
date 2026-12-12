import { beforeAll, describe, expect, test, vi } from 'vitest';
import { db } from '@/lib/db';
import { createMeeting } from '@/lib/meetings';
import { confirmParticipants, endMeeting, payOverdue } from '@/lib/points';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return {};
  }),
}));

const min = 60_000;
const hour = 60 * min;

/** A meeting that began at `start` with four students; `minutes` says how long each student stayed. */
async function held(start: string, minutes = [40, 40, 40, 40], people?: { tutor: string; students: string[] }) {
  const tutor = people?.tutor ?? (await createUser({ tutorStatus: 'approved' })).id;
  const students = people?.students ?? [];
  while (students.length < 4) students.push((await createUser()).id);
  const id = await createMeeting(tutor, meetingInput());
  for (const s of students) await bookAndConfirm(s, id);
  await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [id, start]);
  const from = Date.parse(start);
  const stayed = [[tutor, 40], ...students.map((s, i) => [s, minutes[i]])] as [string, number][];
  for (const [user, m] of stayed) {
    if (m) await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}`, id, user, new Date(from), new Date(from + m * min)]);
  }
  return { id, tutor, students, end: from + 40 * min };
}
const earned = async (userId: string) => (await db().from('ledger').select('amount').eq('user_id', userId)).data!.map((e) => e.amount);
const speak = (meetingId: string, userId: string) => sql('update signups set spoke = true where meeting_id = $1 and user_id = $2', [meetingId, userId]);

describe('ticks and payment', () => {
  beforeAll(resetDb);

  test('ending pays nobody yet', async () => {
    const m = await held('2026-10-01T10:00:00+07:00');
    await endMeeting(m.id, m.end);
    expect(await earned(m.tutor)).toEqual([]);
    expect(await earned(m.students[0])).toEqual([]);
  });

  test('ticked and present students are paid, and the tutor; unticked and absent ones are not', async () => {
    const m = await held('2026-10-02T10:00:00+07:00', [40, 40, 40, 5]);
    await endMeeting(m.id, m.end);
    await expect(confirmParticipants(m.students[0], m.id, [m.students[0]])).rejects.toThrow('your meeting');
    await confirmParticipants(m.tutor, m.id, [m.students[0], m.students[1], m.students[3]]);
    expect(await earned(m.tutor)).toEqual([20]);
    expect(await earned(m.students[0])).toEqual([10]);
    expect(await earned(m.students[2])).toEqual([]); // not ticked
    expect(await earned(m.students[3])).toEqual([]); // ticked, but left after 5 minutes
  });

  test('a second submission changes nothing', async () => {
    const m = await held('2026-10-03T10:00:00+07:00');
    await endMeeting(m.id, m.end);
    await confirmParticipants(m.tutor, m.id, [m.students[0]]);
    await confirmParticipants(m.tutor, m.id, m.students);
    expect(await earned(m.students[1])).toEqual([]);
    expect(await earned(m.tutor)).toEqual([20]);
  });

  test('nothing to confirm before the end or when the class did not count', async () => {
    const m = await held('2026-10-04T10:00:00+07:00', [40, 40, 5, 5]);
    await expect(confirmParticipants(m.tutor, m.id, m.students)).rejects.toThrow('not ended');
    await endMeeting(m.id, m.end);
    await expect(confirmParticipants(m.tutor, m.id, m.students)).rejects.toThrow('did not count');
  });

  test('after 24 hours those allowed to speak are paid, not before', async () => {
    const m = await held(new Date(Date.now() - 2 * hour).toISOString());
    await speak(m.id, m.students[0]);
    await endMeeting(m.id, m.end);
    await payOverdue(new Date(m.end + 23 * hour));
    expect(await earned(m.tutor)).toEqual([]);
    await payOverdue(new Date(m.end + 24 * hour));
    expect(await earned(m.tutor)).toEqual([20]);
    expect(await earned(m.students[0])).toEqual([10]);
    expect(await earned(m.students[1])).toEqual([]);
  });

  test('manual and automatic at once pay once', async () => {
    const m = await held(new Date(Date.now() - 30 * hour).toISOString());
    for (const s of m.students) await speak(m.id, s);
    await endMeeting(m.id, m.end);
    await Promise.all([confirmParticipants(m.tutor, m.id, m.students), payOverdue(new Date()), payOverdue(new Date())]);
    expect(await earned(m.tutor)).toEqual([20]);
    expect(await earned(m.students[0])).toEqual([10]);
  });

  test('the daily cap and the overlap rule still hold', async () => {
    const first = await held('2026-10-05T08:00:00+07:00');
    const overlapping = await held('2026-10-05T08:00:00+07:00', undefined, { tutor: (await createUser({ tutorStatus: 'approved' })).id, students: [first.students[0]] });
    const second = await held('2026-10-05T12:00:00+07:00', undefined, first);
    const third = await held('2026-10-05T15:00:00+07:00', undefined, first);
    for (const m of [first, overlapping, second, third]) {
      await endMeeting(m.id, m.end);
      await confirmParticipants(m.tutor, m.id, m.students);
    }
    expect(await earned(first.students[0])).toEqual([10, 10]);
    expect(await earned(first.tutor)).toEqual([20, 20]);
    expect(await earned(overlapping.students[1])).toEqual([10]);
  });
});
