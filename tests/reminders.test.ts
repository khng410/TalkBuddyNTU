import pg from 'pg';
import { beforeEach, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { book, createMeeting } from '@/lib/meetings';
import { queueReminders, setReminder } from '@/lib/reminders';
import { toInputVN } from '@/lib/time';
import { inHours, bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

const tutor = () => createUser({ tutorStatus: 'approved' });
const mailsFor = async (userId: string) => (await db().from('emails').select('subject, body').eq('to_user', userId)).data!;

/** A class made and booked yesterday that starts in `minutes`; the id of a meeting booked 48 hours ahead is moved into the window. */
async function due(meetingId: string, minutes: number) {
  await sql(`update meetings set starts_at = now() + $2::int * interval '1 minute', created_at = now() - interval '1 day' where id = $1`, [meetingId, minutes]);
  await sql(`update signups set confirmed_at = now() - interval '1 day' where meeting_id = $1 and status = 'joined'`, [meetingId]);
}
/** Time passes: the class is now `minutes` away. Not a change of plan, so the trigger that re-arms reminders stays out of it. */
async function wait(meetingId: string, minutes: number) {
  await sql('alter table meetings disable trigger meetings_rearm_reminder');
  try {
    await sql(`update meetings set starts_at = now() + $2::int * interval '1 minute' where id = $1`, [meetingId, minutes]);
  } finally {
    await sql('alter table meetings enable trigger meetings_rearm_reminder');
  }
}
const startsAt = async (id: string) => new Date((await sql('select starts_at from meetings where id = $1', [id]))[0].starts_at);

describe('class reminder emails', () => {
  beforeEach(resetDb);

  test('a class starting in 8 minutes queues one mail for the tutor and each joined student, none for held, removed or opted-out', async () => {
    const t = await tutor();
    const [a, b, held, removed, off] = await Promise.all([createUser(), createUser(), createUser(), createUser(), createUser()]);
    const id = await createMeeting(t.id, meetingInput());
    for (const s of [a, b, removed, off]) await bookAndConfirm(s.id, id);
    await book(held.id, id);
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [id, removed.id]);
    await sql('update profiles set remind_by_email = false where id = $1', [off.id]);
    await due(id, 8);

    expect(await queueReminders()).toBe(3);
    for (const who of [t, a, b]) expect(await mailsFor(who.id)).toHaveLength(1);
    for (const who of [held, removed, off]) expect(await mailsFor(who.id)).toHaveLength(0);
  });

  test('the mail names the topic, the Vietnam time and the room link; both copies link to the settings', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput({ topic: 'Night markets' }));
    await bookAndConfirm(s.id, id);
    await due(id, 8);
    await queueReminders();

    const local = toInputVN(await startsAt(id)); // YYYY-MM-DDTHH:MM, as read in Vietnam
    const [tutorMail] = await mailsFor(t.id);
    const [studentMail] = await mailsFor(s.id);
    for (const mail of [tutorMail, studentMail]) {
      expect(mail.subject).toBe('Your class starts soon: Night markets');
      expect(mail.body).toContain(`{site}/meetings/${id}/room`);
      expect(mail.body).toContain(local.slice(11, 16));
      expect(mail.body).toContain(`${local.slice(8, 10)} `);
    }
    expect(studentMail.body).toContain('{site}/settings');
    expect(tutorMail.body).toContain('{site}/settings');
  });

  test('a second run queues nothing', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 8);
    expect(await queueReminders()).toBe(1);
    expect(await queueReminders()).toBe(0);
  });

  test('a class starting in 15 minutes is skipped, and so is one that already started', async () => {
    const t = await tutor();
    const later = await createMeeting(t.id, meetingInput());
    const started = await createMeeting(t.id, meetingInput({ startsAt: inHours(72) }));
    await due(later, 15);
    await due(started, -5);
    expect(await queueReminders()).toBe(0);
  });

  test('a class created 5 minutes before its start gets no reminder', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 5);
    await sql('update meetings set created_at = now() - interval \'1 minute\' where id = $1', [id]);
    expect(await queueReminders()).toBe(0);
  });

  test('a tutor with no students still gets the reminder', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 8);
    expect(await queueReminders()).toBe(1);
    expect(await mailsFor(t.id)).toHaveLength(1);
  });

  test('a tutor who switched reminders off gets nothing, and the students still do', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, id);
    await sql('update profiles set remind_by_email = false where id = $1', [t.id]);
    await due(id, 8);
    expect(await queueReminders()).toBe(1);
    expect(await mailsFor(t.id)).toHaveLength(0);
    expect(await mailsFor(s.id)).toHaveLength(1);
  });

  test('a cancelled class gets nothing', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 8);
    await sql(`update meetings set status = 'cancelled' where id = $1`, [id]);
    expect(await queueReminders()).toBe(0);
  });

  test('a student who books after the reminder went out gets nothing, and nothing is resent', async () => {
    const t = await tutor();
    const late = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 8);
    await queueReminders();
    await bookAndConfirm(late.id, id);
    expect(await queueReminders()).toBe(0);
    expect(await mailsFor(late.id)).toHaveLength(0);
  });

  test('changing starts_at re-arms the reminder, saving a new topic does not', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput());
    await due(id, 8);
    await queueReminders();

    await sql(`update meetings set topic = 'Fixed typo' where id = $1`, [id]);
    expect(await queueReminders()).toBe(0);

    await sql(`update meetings set starts_at = now() + interval '9 minutes' where id = $1`, [id]);
    expect(await queueReminders()).toBe(1);
  });

  test('setReminder switches the mail off and on, and refuses a time that is not offered', async () => {
    const t = await tutor();
    const s = await createUser();
    const first = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, first);
    await due(first, 8);
    await setReminder(s.id, null);
    await queueReminders();
    expect(await mailsFor(s.id)).toHaveLength(0);

    await setReminder(s.id, 10);
    expect(await queueReminders()).toBe(1);
    expect(await mailsFor(s.id)).toHaveLength(1);
    for (const bad of [0, 15, NaN]) await expect(setReminder(s.id, bad)).rejects.toThrow('Choose 10, 30 or 60 minutes');
  });

  test('each person is mailed once, at their own time', async () => {
    const t = await tutor();
    const [ten, thirty, sixty] = await Promise.all([createUser(), createUser(), createUser()]);
    const id = await createMeeting(t.id, meetingInput());
    for (const s of [ten, thirty, sixty]) await bookAndConfirm(s.id, id);
    await setReminder(t.id, 30);
    await setReminder(thirty.id, 30);
    await setReminder(sixty.id, 60);
    const counts = async () => Promise.all([t, ten, thirty, sixty].map(async (p) => (await mailsFor(p.id)).length));

    await due(id, 61);
    expect(await queueReminders()).toBe(0);
    await wait(id, 59);
    expect(await queueReminders()).toBe(1);
    expect(await counts()).toEqual([0, 0, 0, 1]);
    await wait(id, 29);
    expect(await queueReminders()).toBe(2);
    expect(await counts()).toEqual([1, 0, 1, 1]);
    await wait(id, 9);
    expect(await queueReminders()).toBe(1);
    expect(await counts()).toEqual([1, 1, 1, 1]);
    expect(await queueReminders()).toBe(0);
  });

  test('changing the time after the mail went out sends no second one', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, id);
    await setReminder(s.id, 60);
    await due(id, 50);
    expect(await queueReminders()).toBe(1);
    await setReminder(s.id, 10);
    await wait(id, 8);
    await queueReminders();
    expect(await mailsFor(s.id)).toHaveLength(1);
  });

  test('a class moved to a new time reminds the tutor and the students again', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, id);
    await due(id, 8);
    expect(await queueReminders()).toBe(2);
    await sql(`update meetings set starts_at = now() + interval '9 minutes' where id = $1`, [id]);
    expect(await queueReminders()).toBe(2);
  });

  test('a class moved while the reminders run is not announced at its old time', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, id);
    await due(id, 8);
    const mover = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await mover.connect();
    try {
      await mover.query('begin');
      await mover.query(`update meetings set starts_at = now() + interval '1 day' where id = $1`, [id]);
      const run = queueReminders();
      await new Promise((done) => setTimeout(done, 700)); // long enough for the run to reach the row being moved
      await mover.query('commit');
      expect(await run).toBe(0);
    } finally {
      await mover.end();
    }
    // and it is still due at the new time
    await due(id, 8);
    expect(await queueReminders()).toBe(2);
  });

  test('a booking, or a class, made after the chosen time is reminded 10 minutes before', async () => {
    const t = await tutor();
    const s = await createUser();
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, id);
    await setReminder(t.id, 60);
    await setReminder(s.id, 60);
    await due(id, 40);
    await sql('update meetings set created_at = now() where id = $1', [id]);
    await sql('update signups set confirmed_at = now() where meeting_id = $1', [id]);
    expect(await queueReminders()).toBe(0);
    // half an hour later
    await wait(id, 9);
    await sql(`update meetings set created_at = now() - interval '31 minutes' where id = $1`, [id]);
    await sql(`update signups set confirmed_at = now() - interval '31 minutes' where meeting_id = $1`, [id]);
    expect(await queueReminders()).toBe(2);
  });
});
