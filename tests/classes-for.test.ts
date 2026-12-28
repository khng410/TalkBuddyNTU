import { beforeAll, expect, test } from 'vitest';
import { book, classesFor, createMeeting } from '@/lib/meetings';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

beforeAll(resetDb);

test('open classes are those this student could book', async () => {
  const [tutor, unfriendly, me, ...others] = await Promise.all([
    createUser({ tutorStatus: 'approved' }), createUser({ tutorStatus: 'approved' }), createUser({ tutorStatus: 'approved' }),
    createUser(), createUser(), createUser(),
  ]);
  const make = (by: string, topic: string, hours: number) => createMeeting(by, meetingInput({ topic, seats: 3, startsAt: inHours(hours) }));
  const free = await make(tutor.id, 'free', 10);
  const emptied = await make(tutor.id, 'seats given back', 11);
  const booked = await make(tutor.id, 'booked', 12);
  const full = await make(tutor.id, 'full', 13);
  const removed = await make(tutor.id, 'removed', 14);
  const over = await make(tutor.id, 'over', 15);
  await make(unfriendly.id, 'blocked', 16);
  await make(me.id, 'my own', 17);

  await bookAndConfirm(me.id, booked);
  await bookAndConfirm(me.id, removed);
  await sql(`update signups set status = 'removed' where meeting_id = $1`, [removed]);
  await sql('insert into blocks (tutor_id, student_id) values ($1, $2)', [unfriendly.id, me.id]);
  await sql(`update meetings set starts_at = now() - interval '50 minutes', status = 'live' where id = $1`, [over]);
  await bookAndConfirm(others[0].id, full);
  await bookAndConfirm(others[1].id, full);
  await book(others[2].id, full); // a held seat counts too
  for (const s of others) await sql(`insert into signups (meeting_id, user_id, status, hold_expires_at) values ($1, $2, 'removed', null)`, [emptied, s.id]);

  const mine = await classesFor(me.id);
  expect(mine.open.map((m) => m.id)).toEqual([free, emptied]);
  expect(mine.booked.map((m) => m.id)).toEqual([booked]);

  await sql(`update signups set hold_expires_at = now() - interval '1 minute' where meeting_id = $1 and status = 'held'`, [full]);
  expect((await classesFor(me.id)).open.map((m) => m.id)).toEqual([free, emptied, full]);
});
