import { beforeAll, describe, expect, test, vi } from 'vitest';
import { db } from '@/lib/db';
import { createMeeting, listPastMeetings } from '@/lib/meetings';
import { attendanceReport, block, listBlocked, listReports, rate, ratingsFor, report, resolveReport, unblock } from '@/lib/safety';
import { createUser, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const room = vi.hoisted(() => ({ removeParticipant: vi.fn(async () => {}) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

/** A meeting with one student who signed up and attended for 40 minutes. */
async function setup(status = 'ended') {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const student = await createUser({ fullName: 'Hoa Pham' });
  const id = await createMeeting(tutor.id, meetingInput());
  await bookAndConfirm(student.id, id);
  await sql(`update meetings set status = $2, starts_at = now() - interval '1 hour' where id = $1`, [id, status]);
  await sql(`insert into attendance values ($1, $2, $3, now() - interval '50 minutes', now() - interval '10 minutes')`, [
    `PA_${student.id}`,
    id,
    student.id,
  ]);
  return { tutor, student, id };
}
const signups = async (meetingId: string) => (await db().from('signups').select('user_id').eq('meeting_id', meetingId)).data!;

describe('ratings', () => {
  beforeAll(resetDb);

  test('only an attendee rates, once, after the meeting ended', async () => {
    const live = await setup('live');
    await expect(rate(live.student.id, live.id, 5)).rejects.toThrow('after');
    const m = await setup();
    const absent = await createUser();
    await db().from('signups').insert({ meeting_id: m.id, user_id: absent.id });
    await expect(rate(absent.id, m.id, 5)).rejects.toThrow('attended');
    for (const stars of [0, 6, 2.5]) await expect(rate(m.student.id, m.id, stars)).rejects.toThrow('1 to 5');
    await rate(m.student.id, m.id, 4, ' Very patient ');
    await expect(rate(m.student.id, m.id, 1)).rejects.toThrow('already');
  });

  test('ratings are visible, without names, to that tutor and admins only', async () => {
    const m = await setup();
    await rate(m.student.id, m.id, 4, 'Very patient');
    const admin = await createUser({ adminLevel: 'owner' });
    for (const viewer of [m.tutor.id, admin.id]) expect(await ratingsFor(viewer, m.id)).toEqual([{ stars: 4, comment: 'Very patient' }]);
    const otherTutor = await createUser({ tutorStatus: 'approved' });
    for (const viewer of [m.student.id, otherTutor.id]) await expect(ratingsFor(viewer, m.id)).rejects.toThrow('tutor');
  });

  test('a rating changes no points', async () => {
    const m = await setup();
    await rate(m.student.id, m.id, 1);
    expect(await sql('select * from ledger')).toHaveLength(0);
  });

  test('the tutor sees who attended and for how long', async () => {
    const m = await setup();
    expect(await attendanceReport(m.tutor.id, m.id)).toEqual([{ id: m.student.id, name: 'Hoa Pham', minutes: 40 }]);
    await expect(attendanceReport(m.student.id, m.id)).rejects.toThrow('your meeting');
  });

  test('past meetings are listed for the tutor and the students, not for others', async () => {
    const m = await setup();
    for (const user of [m.tutor.id, m.student.id]) expect((await listPastMeetings(user)).map((x) => x.id)).toEqual([m.id]);
    expect(await listPastMeetings((await createUser()).id)).toEqual([]);
  });
});

describe('reports and blocks', () => {
  beforeAll(resetDb);

  test('only the meeting tutor reports, with a reason, about someone who signed up', async () => {
    const m = await setup();
    await expect(report(m.student.id, m.id, m.tutor.id, 'rude')).rejects.toThrow('your meeting');
    await expect(report(m.tutor.id, m.id, m.student.id, '   ')).rejects.toThrow('reason');
    await expect(report(m.tutor.id, m.id, (await createUser()).id, 'rude')).rejects.toThrow('this meeting');
    await report(m.tutor.id, m.id, m.student.id, 'Shouting');
  });

  test('an admin reads and resolves reports', async () => {
    const admin = await createUser({ adminLevel: 'owner' });
    const [open] = await listReports(admin.id);
    expect(open).toMatchObject({ reason: 'Shouting', status: 'open' });
    await expect(resolveReport((await createUser()).id, open.id)).rejects.toThrow('admin');
    await resolveReport(admin.id, open.id);
    expect((await listReports(admin.id))[0].status).toBe('resolved');
  });

  test('block removes future sign-ups with that tutor, disconnects a live room, and can be undone', async () => {
    const m = await setup('live');
    const later = await createMeeting(m.tutor.id, meetingInput());
    await bookAndConfirm(m.student.id, later);
    await block(m.tutor.id, m.student.id);
    expect(await signups(later)).toEqual([]);
    expect(room.removeParticipant).toHaveBeenCalledWith(m.id, m.student.id);
    await expect(bookAndConfirm(m.student.id, later)).rejects.toThrow('cannot join');
    expect(await listBlocked(m.tutor.id)).toEqual([{ id: m.student.id, name: 'Hoa Pham' }]);
    await unblock(m.tutor.id, m.student.id);
    await expect(bookAndConfirm(m.student.id, later)).resolves.toBeUndefined();
  });

  test('a tutor can only block someone who signed up for one of their meetings', async () => {
    const m = await setup();
    await expect(block(m.tutor.id, (await createUser()).id)).rejects.toThrow('your meetings');
  });
});
