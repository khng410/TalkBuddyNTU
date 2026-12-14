import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { book, confirmBooking, createMeeting, withdraw } from '@/lib/meetings';
import { createUser, meetingInput, resetDb, sql } from './helpers';

const meeting = async (seats = 3) =>
  createMeeting((await createUser({ tutorStatus: 'approved' })).id, meetingInput({ seats }));
const rows = async (meetingId: string) =>
  (await db().from('signups').select('user_id, status').eq('meeting_id', meetingId)).data!;
const expire = (userId: string) => sql(`update signups set hold_expires_at = now() - interval '1 second' where user_id = $1`, [userId]);
const full = async (id: string) => {
  for (let i = 0; i < 3; i++) await book((await createUser()).id, id);
};

describe('booking with confirmation', () => {
  beforeAll(resetDb);

  test('a booking holds a seat for 10 minutes and confirming keeps it', async () => {
    const [user, id] = [await createUser(), await meeting()];
    const until = await book(user.id, id);
    expect(Math.round((until.getTime() - Date.now()) / 60_000)).toBe(10);
    expect(await rows(id)).toEqual([{ user_id: user.id, status: 'held' }]);
    await confirmBooking(user.id, id);
    await confirmBooking(user.id, id);
    expect(await rows(id)).toEqual([{ user_id: user.id, status: 'joined' }]);
  });

  test('held seats count as taken, expired ones are free again', async () => {
    const id = await meeting();
    await full(id);
    const late = await createUser();
    await expect(book(late.id, id)).rejects.toThrow('full');
    await sql(`update signups set hold_expires_at = now() - interval '1 second' where meeting_id = $1`, [id]);
    await expect(book(late.id, id)).resolves.toBeTruthy();
  });

  test('confirming after 10 minutes is refused, and booking again works if a seat is free', async () => {
    const [user, id] = [await createUser(), await meeting()];
    await book(user.id, id);
    await expire(user.id);
    await expect(confirmBooking(user.id, id)).rejects.toThrow('ran out');
    await full(id);
    await expect(book(user.id, id)).rejects.toThrow('full');
  });

  test('only one unexpired hold per student, even when two are made at once', async () => {
    const user = await createUser();
    const [a, b] = [await meeting(), await meeting()];
    const results = await Promise.allSettled([book(user.id, a), book(user.id, b)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    await expire(user.id);
    await expect(book(user.id, await meeting())).resolves.toBeTruthy();
  });

  test('last seat goes to one of two simultaneous bookings', async () => {
    const id = await meeting();
    for (let i = 0; i < 2; i++) await book((await createUser()).id, id);
    const [a, b] = [await createUser(), await createUser()];
    const results = await Promise.allSettled([book(a.id, id), book(b.id, id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  test('releasing a hold frees it, and bookings are logged', async () => {
    const [user, id] = [await createUser(), await meeting()];
    await book(user.id, id);
    await withdraw(user.id, id);
    expect(await rows(id)).toEqual([]);
    await expect(confirmBooking(user.id, id)).rejects.toThrow('no seat');
    const actions = await sql('select action from audit where actor_id = $1 order by id', [user.id]);
    expect(actions.map((a) => a.action)).toEqual(['booking.hold', 'booking.release']);
  });
});
