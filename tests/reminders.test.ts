import { beforeEach, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { book, createMeeting } from '@/lib/meetings';
import { queueReminders, setRemindByEmail } from '@/lib/reminders';
import { toInputVN } from '@/lib/time';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

const tutor = () => createUser({ tutorStatus: 'approved' });
const mailsFor = async (userId: string) => (await db().from('emails').select('subject, body').eq('to_user', userId)).data!;

/** A class made yesterday that starts in `minutes`; the id of a meeting booked 48 hours ahead is moved into the window. */
async function due(meetingId: string, minutes: number) {
  await sql(`update meetings set starts_at = now() + $2::int * interval '1 minute', created_at = now() - interval '1 day' where id = $1`, [meetingId, minutes]);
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

  test('the mail names the topic, the Vietnam time and the room link; both copies end with the profile line', async () => {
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
    expect(studentMail.body).toContain('{site}/profile');
    expect(tutorMail.body).toContain('{site}/profile');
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
    const started = await createMeeting(t.id, meetingInput());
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

  test('setRemindByEmail switches the choice off and on, and the reminder follows it', async () => {
    const t = await tutor();
    const s = await createUser();
    const first = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, first);
    await due(first, 8);
    await setRemindByEmail(s.id, false);
    await queueReminders();
    expect(await mailsFor(s.id)).toHaveLength(0);

    await setRemindByEmail(s.id, true);
    const second = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(s.id, second);
    await due(second, 8);
    await queueReminders();
    expect(await mailsFor(s.id)).toHaveLength(1);
  });
});
