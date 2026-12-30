import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { cancelByTutor } from '@/lib/cancel';
import { joinToken } from '@/lib/room-access';
import { book, confirmBooking, createMeeting, getMeeting, removeStudent, restoreStudent, updateMeeting, withdraw } from '@/lib/meetings';
import { endMeeting } from '@/lib/points';
import { shoalWords } from '@/lib/request-rules';
import { askableTutors, askClass, getRequest, hostRequest, joinRequest, leaveRequest, listRequests, missedRequests, removeRequest } from '@/lib/requests';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({ listParticipants: vi.fn(async (): Promise<unknown[]> => []), deleteRoom: vi.fn(async () => {}) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

const tutor = () => createUser({ tutorStatus: 'approved' });
const wish = (over: Record<string, unknown> = {}) => ({ topic: 'Ordering food', language: 'English', level: 'B1', startsAt: inHours(48), tutorId: null, ...over });
const details = { about: 'Bring a menu', lengthMin: 45, seats: 4 };
const move = (id: string, hours: number) => sql(`update class_requests set starts_at = now() + make_interval(mins => $2) where id = $1`, [id, hours * 60]);
const moveClass = (id: string, hours: number) => sql(`update meetings set starts_at = now() + make_interval(mins => $2) where id = $1`, [id, hours * 60]);
const flags = (userId: string) => sql('select reason from flags where user_id = $1', [userId]).then((r) => r.map((f) => f.reason));
const mails = (userId: string) => sql('select subject from emails where to_user = $1 order by id', [userId]).then((r) => r.map((m) => m.subject as string));
const attend = (meetingId: string, userId: string) =>
  sql(`insert into attendance values (gen_random_uuid()::text, $1, $2, now(), null)`, [meetingId, userId]);

/** The tutor was there from the start (hours, as in moveClass) until now. */
const teach = (meetingId: string, userId: string, from = -0.5) =>
  sql(`insert into attendance values (gen_random_uuid()::text, $1, $2, now() + make_interval(mins => $3), null)`, [meetingId, userId, from * 60]);

/** A request with `n` students in it, and the class a tutor made of it. */
async function hosted(n = 1) {
  const students = await Promise.all(Array.from({ length: n }, () => createUser()));
  const id = await askClass(students[0].id, wish());
  for (const s of students.slice(1)) await joinRequest(s.id, id);
  const host = await tutor();
  return { id, host, students, meeting: await hostRequest(host.id, id, details) };
}

describe('asking', () => {
  beforeAll(resetDb);

  test('the person who asks is the first in it, and a named tutor is told', async () => {
    const [me, wanted] = [await createUser(), await tutor()];
    const id = await askClass(me.id, wish({ tutorId: wanted.id }));
    expect(await getRequest(id)).toMatchObject({ topic: 'Ordering food', people: [me.id], wanted_tutor: wanted.id, meeting_id: null });
    expect(await mails(wanted.id)).toEqual(['A student asks for you: Ordering food']);
    // the named tutor sees it before one that starts sooner
    await askClass((await createUser()).id, wish({ startsAt: inHours(30) }));
    expect((await listRequests(wanted.id))[0].id).toBe(id);
    expect((await listRequests(me.id))[0].id).not.toBe(id);
  });

  test('24 hours to 30 days ahead, with everything filled in', async () => {
    const me = await createUser();
    await expect(askClass(me.id, wish({ startsAt: inHours(23) }))).rejects.toThrow('at least 24 hours');
    await expect(askClass(me.id, wish({ startsAt: inHours(24 * 31) }))).rejects.toThrow('next 30 days');
    await expect(askClass(me.id, wish({ startsAt: new Date(NaN) }))).rejects.toThrow('start time');
    await expect(askClass(me.id, wish({ topic: ' ' }))).rejects.toThrow('Enter a topic');
  });

  test('two open requests at most; leaving one makes room', async () => {
    const me = await createUser();
    const first = await askClass(me.id, wish({ startsAt: inHours(30) }));
    await askClass(me.id, wish({ startsAt: inHours(40) }));
    await expect(askClass(me.id, wish({ startsAt: inHours(50) }))).rejects.toThrow('2 open requests');
    await leaveRequest(me.id, first);
    expect(await getRequest(first)).toBeNull();
    await askClass(me.id, wish({ startsAt: inHours(50) }));
  });

  test('two quick taps make one request', async () => {
    const me = await createUser();
    const tries = await Promise.allSettled([askClass(me.id, wish()), askClass(me.id, wish())]);
    expect(tries.map((t) => t.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  test('only a real tutor who has not blocked you can be named', async () => {
    const [me, plain, blocker] = [await createUser(), await createUser(), await tutor()];
    await sql('insert into blocks values ($1, $2)', [blocker.id, me.id]);
    for (const tutorId of [plain.id, blocker.id, me.id]) await expect(askClass(me.id, wish({ tutorId }))).rejects.toThrow('cannot ask for this tutor');
    expect((await askableTutors(me.id)).map((t) => t.id)).not.toContain(blocker.id);
  });

  test('a tutor is emailed at most 3 times a day by one person, also when they leave each time', async () => {
    const [me, wanted] = [await createUser(), await tutor()];
    for (let i = 0; i < 3; i++) await leaveRequest(me.id, await askClass(me.id, wish({ tutorId: wanted.id })));
    await expect(askClass(me.id, wish({ tutorId: wanted.id }))).rejects.toThrow('3 times a day');
    await askClass(me.id, wish());
    expect(await mails(wanted.id)).toHaveLength(3);
  });

  test('a blocked account cannot ask or join', async () => {
    const id = await askClass((await createUser()).id, wish());
    const me = await createUser({ isActive: false });
    await expect(askClass(me.id, wish())).rejects.toThrow('cannot do this');
    await expect(joinRequest(me.id, id)).rejects.toThrow('cannot do this');
  });
});

describe('joining', () => {
  beforeAll(resetDb);

  test('joining twice counts once, and seven is the most', async () => {
    const id = await askClass((await createUser()).id, wish());
    const again = await createUser();
    await joinRequest(again.id, id);
    await joinRequest(again.id, id);
    for (let i = 0; i < 4; i++) await joinRequest((await createUser()).id, id);
    const last = await Promise.allSettled([joinRequest((await createUser()).id, id), joinRequest((await createUser()).id, id)]);
    expect(last.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await getRequest(id))!.people).toHaveLength(7);
  });

  test('not at a time you already gave away', async () => {
    const id = await askClass((await createUser()).id, wish());
    const near = await askClass((await createUser()).id, wish({ startsAt: inHours(48.5) }));
    const after = await askClass((await createUser()).id, wish({ startsAt: inHours(49.1) }));
    const me = await createUser();
    await joinRequest(me.id, id);
    await expect(joinRequest(me.id, near)).rejects.toThrow('already in a request');
    await joinRequest(me.id, after);

    const [booked, host] = [await createUser(), await tutor()];
    await bookAndConfirm(booked.id, await createMeeting(host.id, meetingInput({ startsAt: inHours(47.5) })));
    for (const busy of [booked, host]) await expect(joinRequest(busy.id, id)).rejects.toThrow('already have a class');
  });

  test('closed 12 hours before; then those in it are told nobody took it', async () => {
    const me = await createUser();
    const id = await askClass(me.id, wish());
    await move(id, 11.9);
    await expect(joinRequest((await createUser()).id, id)).rejects.toThrow('too late');
    await expect(hostRequest((await tutor()).id, id, details)).rejects.toThrow('too late');
    expect((await listRequests(me.id)).map((r) => r.id)).not.toContain(id);
    expect((await missedRequests(me.id)).map((r) => r.id)).toEqual([id]);
    await move(id, -24 * 8);
    expect(await missedRequests(me.id)).toEqual([]);
  });

  test('the request outlives the one who asked, and ends with the last one', async () => {
    const [me, other] = [await createUser(), await createUser()];
    const id = await askClass(me.id, wish());
    await joinRequest(other.id, id);
    await leaveRequest(me.id, id);
    expect(await getRequest(id)).toMatchObject({ asked_by: null, people: [other.id] });
    await leaveRequest(other.id, id);
    expect(await getRequest(id)).toBeNull();
  });

  test('closing an account takes it out of its requests', async () => {
    const [me, owner] = [await createUser(), await createUser({ adminLevel: 'owner' })];
    const id = await askClass(me.id, wish());
    await sql('select set_active($1, $2, false)', [owner.id, me.id]);
    expect(await getRequest(id)).toBeNull();
  });

  test('admins can remove a request, others cannot', async () => {
    const id = await askClass((await createUser()).id, wish());
    await expect(removeRequest((await createUser()).id, id)).rejects.toThrow();
    await removeRequest((await createUser({ adminLevel: 'moderator' })).id, id);
    expect(await getRequest(id)).toBeNull();
    await expect(joinRequest((await createUser()).id, 'nonsense')).rejects.toThrow('gone');
  });
});

describe('hosting', () => {
  beforeAll(resetDb);

  test('everyone is booked at once and told; priority booking only guards the seats left', async () => {
    await sql(`insert into items (name, type, price, shop) values ('Early', 'priority_booking', 5, 'student')`);
    const { id, host, students, meeting } = await hosted(2);
    expect(await getMeeting(meeting)).toMatchObject({ topic: 'Ordering food', tutor_id: host.id, requested: true, seats: 4, about: 'Bring a menu' });
    const seats = await sql('select user_id, status, from_request from signups where meeting_id = $1', [meeting]);
    expect(seats).toHaveLength(2);
    for (const s of students) {
      expect(seats).toContainEqual({ user_id: s.id, status: 'joined', from_request: true });
      expect(await mails(s.id)).toEqual(['You are booked: Ordering food']);
    }
    await expect(book((await createUser()).id, meeting)).rejects.toThrow('priority');
    await expect(leaveRequest(students[0].id, id)).rejects.toThrow('already taken');
    await sql('truncate items cascade');
  });

  test('two tutors at once: one gets it', async () => {
    const id = await askClass((await createUser()).id, wish());
    const tries = await Promise.allSettled([hostRequest((await tutor()).id, id, details), hostRequest((await tutor()).id, id, details)]);
    expect(tries.map((t) => t.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await sql('select count(*)::int as n from meetings where id = (select meeting_id from class_requests where id = $1)', [id])).toEqual([{ n: 1 }]);
  });

  test('one tutor, two requests at the same time: one class', async () => {
    const ids = [await askClass((await createUser()).id, wish()), await askClass((await createUser()).id, wish())];
    const me = await tutor();
    const tries = await Promise.allSettled(ids.map((id) => hostRequest(me.id, id, details)));
    expect(tries.map((t) => t.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  test('a seat held elsewhere cannot be confirmed beside a requested class', async () => {
    const me = await createUser();
    const id = await askClass(me.id, wish());
    const other = await createMeeting((await tutor()).id, meetingInput());
    await book(me.id, other);
    const meeting = await hostRequest((await tutor()).id, id, details);
    await expect(confirmBooking(me.id, other)).rejects.toThrow('same time');
    await withdraw(me.id, meeting);
    await confirmBooking(me.id, other);
  });

  test('the tutor adds questions while hosting and can change them later; a bad list leaves the request open', async () => {
    const id = await askClass((await createUser()).id, wish());
    const host = await tutor();
    await expect(hostRequest(host.id, id, { ...details, questions: 'x'.repeat(201) })).rejects.toThrow('200');
    const meeting = await hostRequest(host.id, id, { ...details, questions: 'What do you order?' });
    expect((await getMeeting(meeting))?.questions).toEqual(['What do you order?']);
    await updateMeeting(host.id, meeting, meetingInput({ questions: 'Who pays?' }));
    expect((await getMeeting(meeting))?.questions).toEqual(['Who pays?']);
  });

  test('confirming a held seat while the request is being hosted never gives two classes', async () => {
    const me = await createUser();
    const id = await askClass(me.id, wish());
    const other = await createMeeting((await tutor()).id, meetingInput());
    await book(me.id, other);
    await Promise.allSettled([confirmBooking(me.id, other), hostRequest((await tutor()).id, id, details)]);
    expect(await sql(`select count(*)::int as n from signups where user_id = $1 and status = 'joined'`, [me.id])).toEqual([{ n: 1 }]);
  });

  test('an account closed while its request is being hosted keeps no seat', async () => {
    const [me, owner, host] = [await createUser(), await createUser({ adminLevel: 'owner' }), await tutor()];
    const id = await askClass(me.id, wish());
    await Promise.allSettled([hostRequest(host.id, id, details), sql('select set_active($1, $2, false)', [owner.id, me.id])]);
    expect(await sql('select 1 from signups where user_id = $1', [me.id])).toEqual([]);
  });

  test('only a tutor, with a seat for everyone', async () => {
    const id = await askClass((await createUser()).id, wish());
    for (let i = 0; i < 3; i++) await joinRequest((await createUser()).id, id);
    await expect(hostRequest((await createUser()).id, id, details)).rejects.toThrow('approved tutor');
    await expect(hostRequest((await tutor()).id, id, { ...details, seats: 3 })).rejects.toThrow('everyone who is waiting');
    const busy = await tutor();
    await createMeeting(busy.id, meetingInput());
    await expect(hostRequest(busy.id, id, details)).rejects.toThrow('already have a class');
    await expect(hostRequest((await tutor()).id, id, { ...details, seats: 8 })).rejects.toThrow('3 to 7');
  });

  test('left out, and told: busy since, or blocked by this tutor. A tutor in their own request is not a student', async () => {
    const [busy, blocked, fine, host] = [await createUser(), await createUser(), await createUser(), await tutor()];
    const id = await askClass(host.id, wish());
    for (const s of [busy, blocked, fine]) await joinRequest(s.id, id);
    await bookAndConfirm(busy.id, await createMeeting((await tutor()).id, meetingInput()));
    await sql('insert into blocks values ($1, $2)', [host.id, blocked.id]);
    const meeting = await hostRequest(host.id, id, details);
    expect(await sql('select user_id from signups where meeting_id = $1', [meeting])).toEqual([{ user_id: fine.id }]);
    for (const s of [busy, blocked]) expect(await mails(s.id)).toEqual(['No seat for you: Ordering food']);
    expect(await mails(host.id)).toEqual([]);
  });

  test('editing keeps what the students agreed to', async () => {
    const { host, meeting } = await hosted();
    const before = await getMeeting(meeting);
    await updateMeeting(host.id, meeting, meetingInput({ topic: 'Other', language: 'French', level: 'C2', startsAt: inHours(90), lengthMin: 60, seats: 6, about: 'New' }));
    expect(await getMeeting(meeting)).toEqual({ ...before, length_min: 60, seats: 6, about: 'New' });
  });
});

describe('flags on requested seats', () => {
  beforeAll(resetDb);
  beforeEach(() => void room.listParticipants.mockReset().mockResolvedValue([]));

  test('no flag for someone the video server sees, or when it cannot be asked', async () => {
    const lost = await hosted();
    await moveClass(lost.meeting, -0.5);
    await teach(lost.meeting, lost.host.id);
    room.listParticipants.mockResolvedValue([{ sid: 'PA_lost', identity: lost.students[0].id, joinedAt: BigInt(Math.floor(Date.now() / 1000) - 60) }]);
    await endMeeting(lost.meeting, Date.now());
    const silent = await hosted();
    await moveClass(silent.meeting, -0.5);
    await teach(silent.meeting, silent.host.id);
    room.listParticipants.mockRejectedValue(new Error('unreachable'));
    await endMeeting(silent.meeting, Date.now());
    for (const c of [lost, silent]) expect(await flags(c.students[0].id)).toEqual([]);
  });

  test('no flag for someone who came to a locked room', async () => {
    const { host, students: [came, absent, leaves], meeting } = await hosted(3);
    await moveClass(meeting, -0.5);
    await teach(meeting, host.id);
    await sql('update meetings set locked = true where id = $1', [meeting]);
    for (const s of [came, leaves]) await expect(joinToken(s, meeting)).rejects.toThrow('locked');
    await withdraw(leaves.id, meeting);
    expect(await flags(leaves.id)).toEqual([]);
    await endMeeting(meeting, Date.now());
    expect(await flags(came.id)).toEqual([]);
    expect(await flags(absent.id)).toEqual(['student_no_show']);
  });

  test('a late-release flag goes when the class is cancelled after all', async () => {
    const { host, students: [me], meeting } = await hosted();
    await moveClass(meeting, 5);
    await withdraw(me.id, meeting);
    await cancelByTutor(host.id, meeting, 'Ill');
    expect(await sql('select removed_at is not null as gone from flags where user_id = $1', [me.id])).toEqual([{ gone: true }]);
    expect((await mails(me.id)).at(-1)).toBe('Your flag is removed: Ordering food');
  });

  test('giving up the seat is free until 6 hours before', async () => {
    const { students: [early, late], meeting } = await hosted(2);
    await moveClass(meeting, 6.1);
    await withdraw(early.id, meeting);
    expect(await flags(early.id)).toEqual([]);
    await moveClass(meeting, 5.9);
    await withdraw(late.id, meeting);
    await withdraw(late.id, meeting);
    expect(await flags(late.id)).toEqual(['late_release']);
    expect((await mails(late.id)).at(-1)).toBe('You got a flag: Ordering food');
  });

  test('a normal booking is never flagged by itself', async () => {
    const { host, students: [me], meeting } = await hosted();
    const [normal, stays] = [await createUser(), await createUser()];
    for (const s of [normal, stays]) await bookAndConfirm(s.id, meeting);
    await moveClass(meeting, 1);
    await withdraw(normal.id, meeting);
    await attend(meeting, me.id);
    await moveClass(meeting, -0.5);
    await teach(meeting, host.id);
    await endMeeting(meeting, Date.now());
    for (const s of [normal, stays, me]) expect(await flags(s.id)).toEqual([]);
  });

  test('not coming brings one flag; leaving after coming, or being removed, none', async () => {
    const { host, students: [absent, came, left, removed], meeting } = await hosted(4);
    await moveClass(meeting, -0.5);
    await teach(meeting, host.id);
    for (const s of [came, left]) await attend(meeting, s.id);
    await withdraw(left.id, meeting);
    await removeStudent(host.id, meeting, removed.id);
    await endMeeting(meeting, Date.now());
    await endMeeting(meeting, Date.now());
    expect(await flags(absent.id)).toEqual(['student_no_show']);
    expect((await mails(absent.id)).filter((m) => m.startsWith('You got a flag'))).toHaveLength(1);
    for (const s of [came, left, removed]) expect(await flags(s.id)).toEqual([]);
  });

  test('no flag when the tutor dropped out early, however late the class is closed', async () => {
    const { host, students: [me], meeting } = await hosted();
    await moveClass(meeting, -1);
    await sql(`insert into attendance values (gen_random_uuid()::text, $1, $2, now() - interval '62 minutes', now() - interval '58 minutes')`, [meeting, host.id]);
    await endMeeting(meeting, Date.now());
    expect(await flags(me.id)).toEqual([]);
  });

  test('a seat the tutor gave back after removing someone brings no flag', async () => {
    const { host, students: [me], meeting } = await hosted();
    await removeStudent(host.id, meeting, me.id);
    await restoreStudent(host.id, meeting, me.id);
    await moveClass(meeting, -0.5);
    await teach(meeting, host.id);
    await endMeeting(meeting, Date.now());
    expect(await flags(me.id)).toEqual([]);
  });

  test('no flag when the class ran under 15 minutes or was cancelled', async () => {
    const short = await hosted();
    await moveClass(short.meeting, -0.2);
    await teach(short.meeting, short.host.id, -0.2);
    await endMeeting(short.meeting, Date.now());
    expect(await flags(short.students[0].id)).toEqual([]);
    const off = await hosted();
    await cancelByTutor(off.host.id, off.meeting, 'Ill');
    await withdraw(off.students[0].id, off.meeting);
    expect(await flags(off.students[0].id)).toEqual([]);
  });
});

test('the count in words', () => {
  expect([1, 2, 3, 7].map((n) => shoalWords(n))).toEqual([
    '1 person. 2 more make a class.',
    '2 people. 1 more makes a class.',
    '3 people. Enough for a class.',
    '7 people. This request is full.',
  ]);
});
