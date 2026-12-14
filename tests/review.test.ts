import { beforeAll, describe, expect, test, vi } from 'vitest';
import { db } from '@/lib/db';
import { hostAction, joinToken } from '@/lib/livekit';
import { createMeeting, removeStudent, updateMeeting } from '@/lib/meetings';
import { block } from '@/lib/safety';
import { confirmParticipants, endMeeting, payOverdue } from '@/lib/points';
import { setTutorStatus } from '@/lib/users';
import { endAndPay, createUser, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const room = vi.hoisted(() => ({
  createRoom: vi.fn(async () => {}),
  deleteRoom: vi.fn(async () => {}),
  removeParticipant: vi.fn(async () => {}),
  getParticipant: vi.fn(async (): Promise<unknown> => ({ tracks: [] })),
  updateParticipant: vi.fn(async () => {}),
}));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

const min = 60_000;
type People = { tutor: string; students: string[] };
const tutorId = async () => (await createUser({ tutorStatus: 'approved' })).id;
const three = async () => [(await createUser()).id, (await createUser()).id, (await createUser()).id];

/** A live meeting that began at `start`; everyone listed connected then and stayed 40 minutes. */
async function held(start: string, people: People) {
  const id = await createMeeting(people.tutor, meetingInput());
  for (const s of people.students) await bookAndConfirm(s, id);
  await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [id, start]);
  const from = Date.parse(start);
  for (const user of [people.tutor, ...people.students]) {
    await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}`, id, user, new Date(from), new Date(from + 40 * min)]);
  }
  return { id, end: from + 40 * min, ...people };
}
const earned = async (userId: string) => (await db().from('ledger').select('meeting_id').eq('user_id', userId)).data!.length;

describe('two meetings at the same time', () => {
  beforeAll(resetDb);

  test('each person is paid for only one of them', async () => {
    const people = { tutor: await tutorId(), students: await three() };
    const a = await held('2026-11-02T14:00:00+07:00', people);
    const b = await held('2026-11-02T14:00:00+07:00', people);
    await endAndPay(a.id, a.end);
    await endAndPay(b.id, b.end);
    for (const user of [people.tutor, ...people.students]) expect(await earned(user)).toBe(1);
  });

  test('a lost leave event does not hide the overlap', async () => {
    const people = { tutor: await tutorId(), students: await three() };
    const a = await held('2026-11-03T14:00:00+07:00', people);
    const b = await held('2026-11-03T14:00:00+07:00', people);
    await sql('update attendance set left_at = null where meeting_id = any($1)', [[a.id, b.id]]);
    await endAndPay(a.id, a.end);
    await endAndPay(b.id, b.end);
    expect(await earned(people.students[0])).toBe(1);
  });

  test('tutoring one room while sitting in another pays one of the two', async () => {
    const cheat = await tutorId();
    const other = await tutorId();
    const a = await held('2026-11-04T14:00:00+07:00', { tutor: cheat, students: await three() });
    const b = await held('2026-11-04T14:00:00+07:00', { tutor: other, students: [cheat, ...(await three())] });
    await endAndPay(a.id, a.end);
    await endAndPay(b.id, b.end);
    expect(await earned(cheat)).toBe(1);
  });

  test('back-to-back meetings both pay', async () => {
    const people = { tutor: await tutorId(), students: await three() };
    const a = await held('2026-11-05T14:00:00+07:00', people);
    const b = await held('2026-11-05T14:40:00+07:00', people);
    await endAndPay(a.id, a.end);
    await endAndPay(b.id, b.end);
    expect(await earned(people.students[0])).toBe(2);
  });
});

describe('a tutor who loses approval', () => {
  beforeAll(resetDb);

  test('scheduled meetings are cancelled, and a live one can no longer be run or earned from', async () => {
    const admin = await createUser({ adminLevel: 'owner' });
    const tutor = await createUser({ tutorStatus: 'approved' });
    const later = await createMeeting(tutor.id, meetingInput());
    const live = await held(new Date(Date.now() - 40 * min).toISOString(), { tutor: tutor.id, students: await three() });
    await setTutorStatus(admin.id, tutor.id, 'none');

    expect((await db().from('meetings').select('status').eq('id', later).single()).data!.status).toBe('cancelled');
    const revoked = { ...tutor, tutorStatus: 'none' as const };
    await expect(joinToken(revoked, live.id)).rejects.toThrow('tutor');
    await expect(hostAction(tutor.id, live.id, { type: 'end' })).rejects.toThrow('tutor');
    await expect(updateMeeting(tutor.id, later, meetingInput())).rejects.toThrow('tutor');
    await endMeeting(live.id, live.end);
    // they cannot tick who took part, so the 24-hour run does it from who was allowed to speak
    await expect(confirmParticipants(tutor.id, live.id, live.students)).rejects.toThrow('tutor');
    await sql('update signups set spoke = true where meeting_id = $1', [live.id]);
    await payOverdue(new Date(Date.now() + 25 * 60 * min));
    expect(await earned(tutor.id)).toBe(0);
    expect(await earned(live.students[0])).toBe(1);
  });
});

describe('after the meeting is over', () => {
  beforeAll(resetDb);

  test('the tutor cannot remove students any more', async () => {
    const m = await held('2026-11-06T14:00:00+07:00', { tutor: await tutorId(), students: await three() });
    await endAndPay(m.id, m.end);
    await expect(removeStudent(m.tutor, m.id, m.students[0])).rejects.toThrow('over');
    await expect(hostAction(m.tutor, m.id, { type: 'remove', userId: m.students[0] })).rejects.toThrow('over');
    const { data } = await db().from('signups').select('status').eq('meeting_id', m.id);
    expect(data!.map((s) => s.status)).toEqual(['joined', 'joined', 'joined']);
  });
});

describe('tutor controls on a student', () => {
  beforeAll(resetDb);

  test('turning off the mic of someone who is not in the room is not a crash', async () => {
    const m = await held(new Date().toISOString(), { tutor: await tutorId(), students: await three() });
    room.getParticipant.mockRejectedValueOnce(Object.assign(new Error('gone'), { code: 'not_found' }));
    await expect(hostAction(m.tutor, m.id, { type: 'micOff', userId: m.students[0] })).resolves.toBeUndefined();
  });

  test('blocking during a live meeting means the student earns nothing from it', async () => {
    const students = [...(await three()), (await createUser()).id];
    const m = await held(new Date(Date.now() - 40 * min).toISOString(), { tutor: await tutorId(), students });
    await block(m.tutor, students[0]);
    await endAndPay(m.id, m.end);
    expect(await earned(students[0])).toBe(0);
    expect(await earned(students[1])).toBe(1);
  });
});
