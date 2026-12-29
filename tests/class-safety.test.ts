import { randomUUID } from 'node:crypto';
import type { WebhookEvent } from 'livekit-server-sdk';
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/cron/close-meetings/route';
import { handleEvent } from '@/lib/attendance';
import { cancelByTutor, cancelLate } from '@/lib/cancel';
import { hostAction } from '@/lib/host-actions';
import { joinToken } from '@/lib/room-access';
import { createMeeting } from '@/lib/meetings';
import { endMeeting, payOverdue } from '@/lib/points';
import { block } from '@/lib/safety';
import { setActive } from '@/lib/users';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({
  createRoom: vi.fn(async () => {}),
  deleteRoom: vi.fn(async () => {}),
  listParticipants: vi.fn(async (): Promise<unknown[]> => []),
  removeParticipant: vi.fn(async () => {}),
  updateParticipant: vi.fn(async () => {}),
}));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

/** A class with booked students, starting that far from now. */
async function setup(starts = '0 minutes', students = 1, topic = 'Travel stories') {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const id = await createMeeting(tutor.id, meetingInput({ startsAt: inHours(100), topic }));
  const booked = [];
  for (let i = 0; i < students; i++) {
    const s = await createUser();
    await bookAndConfirm(s.id, id);
    booked.push(s);
  }
  await sql(`update meetings set starts_at = now() + $2::interval where id = $1`, [id, starts]);
  return { tutor, id, students: booked };
}
const joins = (id: string, userId: string) =>
  handleEvent({
    event: 'participant_joined',
    room: { name: id },
    participant: { sid: `PA_${randomUUID()}`, identity: userId, joinedAt: BigInt(Math.floor(Date.now() / 1000)), joinedAtMs: 0n },
    createdAt: BigInt(Math.floor(Date.now() / 1000)),
  } as unknown as WebhookEvent);
const inRoom = (userId: string, minutesAgo = 0) => ({ sid: `PA_${userId}`, identity: userId, joinedAt: BigInt(Math.floor(Date.now() / 1000) - minutesAgo * 60) });
const status = async (id: string) => (await sql('select status from meetings where id = $1', [id]))[0].status;
const attended = async (id: string) => (await sql('select user_id from attendance where meeting_id = $1', [id])).map((a) => a.user_id);
const flags = async (id: string) => (await sql('select user_id, reason from flags where meeting_id = $1', [id]));
const cron = () => POST(new Request('http://test', { method: 'POST', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }));

beforeAll(resetDb);
beforeEach(() => {
  vi.clearAllMocks();
  room.listParticipants.mockResolvedValue([]);
  room.deleteRoom.mockResolvedValue(undefined);
});

describe('a locked room', () => {
  test('puts out a student who got their token before the lock', async () => {
    const m = await setup();
    const [late] = m.students;
    await joinToken(late, m.id);
    await hostAction(m.tutor.id, m.id, { type: 'lock', on: true });
    await joins(m.id, late.id);
    expect(room.removeParticipant).toHaveBeenCalledWith(m.id, late.id);
    expect(await attended(m.id)).toEqual([]);
  });

  test('lets back in someone who was there before, and the tutor', async () => {
    const m = await setup();
    await joins(m.id, m.students[0].id);
    await hostAction(m.tutor.id, m.id, { type: 'lock', on: true });
    await joins(m.id, m.students[0].id);
    await joins(m.id, m.tutor.id);
    expect(room.removeParticipant).not.toHaveBeenCalled();
  });

  test('does not put out a student already inside whose join message is late', async () => {
    const m = await setup();
    const [student] = m.students;
    room.listParticipants.mockResolvedValue([inRoom(student.id)]);
    await hostAction(m.tutor.id, m.id, { type: 'lock', on: true });
    await joins(m.id, student.id);
    expect(room.removeParticipant).not.toHaveBeenCalled();
  });

  test('gives no no-show flag to a requested seat it kept out', async () => {
    const m = await setup('-20 minutes');
    await sql('update meetings set requested = true, locked = true where id = $1', [m.id]);
    await sql('update signups set from_request = true where meeting_id = $1', [m.id]);
    await joins(m.id, m.students[0].id);
    await sql(`insert into attendance values ($1, $2, $3, now() - interval '20 minutes', null)`, [`PA_t${m.id}`, m.id, m.tutor.id]);
    await endMeeting(m.id, Date.now());
    expect(await flags(m.id)).toEqual([]);
  });
});

describe('before the tutor has joined, the room is already open', () => {
  test('a blocked student is disconnected', async () => {
    const m = await setup('5 minutes');
    await block(m.tutor.id, m.students[0].id);
    expect(room.removeParticipant).toHaveBeenCalledWith(m.id, m.students[0].id);
  });

  test('a deactivated student is disconnected', async () => {
    const m = await setup('5 minutes');
    await setActive((await createUser({ adminLevel: 'owner' })).id, m.students[0].id, false);
    expect(room.removeParticipant).toHaveBeenCalledWith(m.id, m.students[0].id);
  });
});

describe('before the start', () => {
  test('End is refused, and Cancel still works with the tutor in the room: flag and email', async () => {
    const m = await setup('8 minutes');
    await joins(m.id, m.tutor.id);
    expect(await status(m.id)).toBe('live');
    await expect(hostAction(m.tutor.id, m.id, { type: 'end' })).rejects.toThrow('not started');
    expect(await status(m.id)).toBe('live');
    await cancelByTutor(m.tutor.id, m.id, 'Sick');
    expect(await status(m.id)).toBe('cancelled');
    expect(await flags(m.id)).toEqual([{ user_id: m.tutor.id, reason: 'late_cancel' }]);
    expect(await sql('select 1 from emails where to_user = $1', [m.students[0].id])).toHaveLength(1);
  });

  test('from the start on it is the other way round', async () => {
    const m = await setup('-1 minute');
    await joins(m.id, m.tutor.id);
    await expect(cancelByTutor(m.tutor.id, m.id, 'Sick')).rejects.toThrow('already started');
    await hostAction(m.tutor.id, m.id, { type: 'end' });
    expect(await status(m.id)).toBe('ended');
  });
});

test('a tutor whose join message was lost is recorded, and the class runs', async () => {
  const m = await setup('-16 minutes');
  room.listParticipants.mockImplementation(async (...args: unknown[]) => (args[0] === m.id ? [inRoom(m.tutor.id, 15), inRoom(m.students[0].id, 14)] : []));
  await cancelLate(new Date());
  expect(await status(m.id)).toBe('live');
  expect((await attended(m.id)).sort()).toEqual([m.tutor.id, m.students[0].id].sort());
});

describe('a room the video server could not close', () => {
  test('End still ends the class, and the cron closes the room', async () => {
    const m = await setup('-20 minutes');
    room.deleteRoom.mockRejectedValueOnce(new Error('timeout'));
    await hostAction(m.tutor.id, m.id, { type: 'end' });
    expect(await status(m.id)).toBe('ended');
    room.deleteRoom.mockClear();
    await cron();
    expect(room.deleteRoom).toHaveBeenCalledWith(m.id);
  });

  test('a class closed after its hour is tried again too', async () => {
    const m = await setup('-61 minutes');
    await sql(`update meetings set status = 'live' where id = $1`, [m.id]);
    await sql(`insert into attendance values ($1, $2, $3, now() - interval '61 minutes', null)`, [`PA_h${m.id}`, m.id, m.tutor.id]);
    room.deleteRoom.mockRejectedValue(new Error('timeout'));
    await cron();
    expect(await status(m.id)).toBe('ended');
    room.deleteRoom.mockClear();
    room.deleteRoom.mockResolvedValue(undefined);
    await cron();
    expect(room.deleteRoom).toHaveBeenCalledWith(m.id);
  });
});

describe('one broken class does not hold up the others', () => {
  beforeAll(async () => {
    await resetDb();
    await sql(`create or replace function public.test_break() returns trigger language plpgsql as $$ begin raise exception 'broken'; end $$`);
    await sql(`create or replace trigger test_break before update on public.meetings for each row when (old.topic = 'Broken' and new.starts_at = old.starts_at) execute function public.test_break()`);
  });
  afterAll(() => sql('drop function public.test_break() cascade'));

  /** Two sound classes with a broken one between them, whichever way round they are read. */
  async function three(starts: string) {
    const [a, broken, b] = [await setup(starts), await setup(starts, 1, 'Broken'), await setup(starts)];
    return { broken, sound: [a, b] };
  }
  const failed = async (id: string) => (await sql(`select 1 from audit where action = 'job.failed' and meeting_id = $1`, [id])).length;

  test('late tutors', async () => {
    const { broken, sound } = await three('-16 minutes');
    await cancelLate(new Date());
    for (const m of sound) expect(await status(m.id)).toBe('cancelled');
    expect(await failed(broken.id)).toBe(1);
  });

  test('classes past their hour', async () => {
    const live = `alter table public.meetings %s trigger test_break`;
    const { broken, sound } = await three('-61 minutes');
    await sql(live.replace('%s', 'disable'));
    await sql(`update meetings set status = 'live' where status = 'scheduled'`);
    await sql(live.replace('%s', 'enable'));
    for (const m of [broken, ...sound]) {
      await sql(`insert into attendance values ($1, $2, $3, now() - interval '61 minutes', null)`, [`PA_o${m.id}`, m.id, m.tutor.id]);
    }
    await cron();
    for (const m of sound) expect(await status(m.id)).toBe('ended');
    expect(await failed(broken.id)).toBeGreaterThan(0);
  });

  test('automatic points', async () => {
    const { broken, sound } = await three('-30 hours');
    await sql('alter table public.meetings disable trigger test_break');
    await sql(`update meetings set status = 'ended', counted = true, paid_at = null, ended_at = now() - interval '29 hours' where id = any($1)`, [[broken, ...sound].map((m) => m.id)]);
    await sql('alter table public.meetings enable trigger test_break');
    await payOverdue(new Date());
    for (const m of sound) expect((await sql('select paid_at from meetings where id = $1', [m.id]))[0].paid_at).not.toBeNull();
    expect(await failed(broken.id)).toBe(1);
  });
});
