import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { cancelByAdmin, cancelByTutor, cancelForTurnout, cancelLate, turnout } from '@/lib/cancel';
import { db } from '@/lib/db';
import { sendPendingMail } from '@/lib/mail';
import { createMeeting } from '@/lib/meetings';
import { setTutorStatus } from '@/lib/users';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({ listParticipants: vi.fn(async (): Promise<unknown[]> => []) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

const tutor = () => createUser({ tutorStatus: 'approved' });
async function setup(students = 3) {
  const host = await tutor();
  const id = await createMeeting(host.id, meetingInput({ startsAt: inHours(100), seats: 7 }));
  const booked = [];
  for (let i = 0; i < students; i++) {
    const s = await createUser();
    await bookAndConfirm(s.id, id);
    booked.push(s.id);
  }
  return { host: host.id, id, students: booked };
}
/** Moves the start, keeping every booking as made before it. */
async function startsIn(id: string, interval: string) {
  await sql(`update meetings set starts_at = now() + $2::interval where id = $1`, [id, interval]);
  await sql(`update signups set confirmed_at = now() - interval '1 day' where meeting_id = $1`, [id]);
}
const arrived = (id: string, user: string, minute: number) =>
  sql(`insert into attendance values ($1, $2, $3, (select starts_at + make_interval(secs => $4) from meetings where id = $2), null)`, [
    `PA_${id}_${user}`,
    id,
    user,
    minute * 60,
  ]);
const status = async (id: string) => (await db().from('meetings').select('status, cancel_reason').eq('id', id).single()).data!;
const flagged = async (id: string) => (await db().from('flags').select('user_id, role, reason').eq('meeting_id', id)).data!;
const emails = async (users: string[]) => (await db().from('emails').select('to_user').in('to_user', users)).data!;

describe('cancelling', () => {
  beforeAll(resetDb);
  beforeEach(() => {
    room.listParticipants.mockResolvedValue([]);
  });

  test('12 hours or more before: no flag; less: flag', async () => {
    const early = await setup();
    await startsIn(early.id, '12 hours 1 minute');
    await cancelByTutor(early.host, early.id, 'Sick');
    expect(await status(early.id)).toEqual({ status: 'cancelled', cancel_reason: 'Sick' });
    expect(await flagged(early.id)).toEqual([]);
    expect(await emails(early.students)).toHaveLength(3);
    const late = await setup();
    await startsIn(late.id, '11 hours 59 minutes');
    await cancelByTutor(late.host, late.id, 'Accident');
    expect(await flagged(late.id)).toEqual([{ user_id: late.host, role: 'tutor', reason: 'late_cancel' }]);
  });

  test('a reason is required and only the tutor or an admin cancels', async () => {
    const m = await setup();
    await expect(cancelByTutor(m.host, m.id, '  ')).rejects.toThrow('reason');
    await expect(cancelByTutor(m.students[0], m.id, 'x')).rejects.toThrow('your class');
    await expect(cancelByAdmin(m.students[0], m.id, 'x')).rejects.toThrow('admin');
    await cancelByAdmin((await createUser({ adminLevel: 'moderator' })).id, m.id, 'Room rules');
    expect((await status(m.id)).status).toBe('cancelled');
    expect(await flagged(m.id)).toEqual([]);
  });

  test('no tutor at minute 15 cancels and flags; before that nothing happens', async () => {
    const m = await setup();
    await startsIn(m.id, '-14 minutes -59 seconds');
    await cancelLate(new Date());
    expect((await status(m.id)).status).toBe('scheduled');
    await startsIn(m.id, '-15 minutes -1 second');
    await cancelLate(new Date());
    expect((await status(m.id)).status).toBe('cancelled');
    expect(await flagged(m.id)).toEqual([{ user_id: m.host, role: 'tutor', reason: 'tutor_late' }]);
  });

  test('a tutor who arrived in time is safe, one who arrived after minute 15 is not', async () => {
    const [on, after] = [await setup(), await setup()];
    for (const m of [on, after]) await startsIn(m.id, '-20 minutes');
    await arrived(on.id, on.host, 14);
    await arrived(after.id, after.host, 16);
    await cancelLate(new Date());
    expect((await status(on.id)).status).toBe('scheduled');
    expect((await status(after.id)).status).toBe('cancelled');
  });

  test('a tutor seen in the room is not cancelled although no webhook arrived', async () => {
    const m = await setup();
    await startsIn(m.id, '-16 minutes');
    const joinedAt = BigInt(Math.floor(Date.now() / 1000) - 3 * 60);
    room.listParticipants.mockImplementation(async (...args: unknown[]) => (args[0] === m.id ? [{ sid: 'PA_seen_host', identity: m.host, joinedAt }] : []));
    await cancelLate(new Date());
    expect((await status(m.id)).status).toBe('live');
  });

  test('when the video server cannot be asked, nobody is flagged', async () => {
    const m = await setup();
    await startsIn(m.id, '-16 minutes');
    room.listParticipants.mockImplementation(async () => {
      throw new Error('unreachable');
    });
    await cancelLate(new Date());
    expect((await status(m.id)).status).toBe('scheduled');
  });

  test('two runs at once give one cancellation, flag and email each', async () => {
    const m = await setup();
    await startsIn(m.id, '-16 minutes');
    await Promise.all([cancelLate(new Date()), cancelLate(new Date())]);
    expect(await flagged(m.id)).toHaveLength(1);
    expect(await emails(m.students)).toHaveLength(3);
  });

  test('poor turnout: cancel without flag from minute 15, and flag only the absent', async () => {
    const m = await setup(3);
    await startsIn(m.id, '-10 minutes');
    await arrived(m.id, m.host, 0);
    await arrived(m.id, m.students[0], 1);
    await expect(cancelForTurnout(m.host, m.id, 'Too few', [])).rejects.toThrow('15');
    await startsIn(m.id, '-16 minutes');
    await sql(`update attendance set joined_at = joined_at - interval '6 minutes' where meeting_id = $1`, [m.id]);
    await arrived(m.id, m.students[1], 15.5); // too late to count
    expect(await turnout(m.id)).toMatchObject({ allowed: true });
    await expect(cancelForTurnout(m.host, m.id, 'Too few', [m.students[0]])).rejects.toThrow('did arrive');
    await cancelForTurnout(m.host, m.id, 'Too few', [m.students[2]]);
    expect(await flagged(m.id)).toEqual([{ user_id: m.students[2], role: 'student', reason: 'student_no_show' }]);
  });

  test('enough turnout cannot be cancelled that way, and not after minute 30', async () => {
    const m = await setup(7);
    await startsIn(m.id, '-16 minutes');
    for (const s of m.students.slice(0, 5)) await arrived(m.id, s, 1); // 71%
    await expect(cancelForTurnout(m.host, m.id, 'x', [])).rejects.toThrow('70%');
    const late = await setup(3);
    await startsIn(late.id, '-31 minutes');
    await expect(cancelForTurnout(late.host, late.id, 'x', [])).rejects.toThrow('30');
  });

  test('removing tutor approval cancels their classes and tells the students', async () => {
    const m = await setup();
    await setTutorStatus((await createUser({ adminLevel: 'owner' })).id, m.host, 'none');
    expect((await status(m.id)).status).toBe('cancelled');
    expect(await emails(m.students)).toHaveLength(3);
  });

  test('a failed email stays queued and the log holds no key', async () => {
    await sql('update emails set sent_at = now()');
    const m = await setup();
    await cancelByTutor(m.host, m.id, 'Sick');
    process.env.RESEND_API_KEY = 're_test_secret_value';
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) =>
      String(url).includes('resend.com') ? new Response('no', { status: 429 }) : original(url, init)) as typeof fetch;
    await sendPendingMail();
    globalThis.fetch = original;
    delete process.env.RESEND_API_KEY;
    expect((await db().from('emails').select('sent_at, attempts').is('sent_at', null)).data).toEqual(Array(3).fill({ sent_at: null, attempts: 1 }));
    const logged = await sql(`select * from audit where action = 'email.failed'`);
    expect(logged).toHaveLength(3);
    expect(JSON.stringify(logged)).not.toContain('re_test_secret_value');
  });

  test('a linked person gets mail at both addresses, and one success is enough', async () => {
    await sql('update emails set sent_at = now()');
    await sql('truncate audit');
    const m = await setup(1);
    await sql(`update profiles set personal_email = 'graduate@gmail.com' where id = $1`, [m.students[0]]);
    await cancelByTutor(m.host, m.id, 'Sick');
    process.env.RESEND_API_KEY = 're_test';
    const to: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
      if (!String(url).includes('resend.com')) return original(url, init);
      const address: string = JSON.parse(String(init!.body)).to;
      to.push(address);
      return new Response('', { status: address.endsWith('@ntu.edu.vn') ? 500 : 200 });
    }) as typeof fetch;
    await sendPendingMail();
    globalThis.fetch = original;
    delete process.env.RESEND_API_KEY;
    expect(to).toEqual([expect.stringMatching(/@ntu\.edu\.vn$/), 'graduate@gmail.com']);
    expect((await db().from('emails').select('id').is('sent_at', null)).data).toEqual([]);
    expect(await sql(`select * from audit where action = 'email.failed'`)).toEqual([]);
  });
});
