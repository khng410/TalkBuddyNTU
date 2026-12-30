import { beforeAll, describe, expect, test, vi } from 'vitest';
import { handleEvent } from '@/lib/attendance';
import { saveTutorNotes } from '@/lib/memo';
import { book, createMeeting } from '@/lib/meetings';
import { confirmParticipants, endMeeting, payOverdue, pointsFrom } from '@/lib/points';
import { markPractised } from '@/lib/practice';
import { progressOf } from '@/lib/progress';
import { addSpeech } from '@/lib/room';
import { cardKey, knowWord, learnedWords, practisedAll } from '@/lib/word-memory';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return {};
  }),
}));

const min = 60_000;
type Stays = [from: number, to: number][];

/** A class that began `ago` minutes ago. Each person's stays are in minutes from its start. */
async function held(tutorStays: Stays, studentStays: Stays[], ago = 61) {
  const tutor = (await createUser({ tutorStatus: 'approved' })).id;
  const students: string[] = [];
  const id = await createMeeting(tutor, meetingInput());
  for (let i = 0; i < studentStays.length; i++) students.push((await createUser()).id);
  for (const s of students) await bookAndConfirm(s, id);
  const start = Date.now() - ago * min;
  await sql(`update meetings set starts_at = $2, status = 'live' where id = $1`, [id, new Date(start)]);
  for (const [user, stays] of [[tutor, tutorStays], ...students.map((s, i) => [s, studentStays[i]])] as [string, Stays][]) {
    for (const [i, [from, to]] of stays.entries()) await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${id}_${user}_${i}`, id, user, new Date(start + from * min), new Date(start + to * min)]);
  }
  return { id, tutor, students, at: (m: number) => start + m * min };
}
const paid = (m: { id: string; students: string[] }) => Promise.all(m.students.map((s) => pointsFrom(s, m.id)));
const emptied = (id: string, at: number) => handleEvent({ event: 'room_finished', room: { name: id }, createdAt: BigInt(Math.floor(at / 1000)) } as never);
const status = async (id: string) => (await sql('select status, counted from meetings where id = $1', [id]))[0];
const all: Stays = [[0, 40]];

beforeAll(resetDb);

describe('points when a connection fails', () => {
  test('a student who drops and comes back is paid from 75% of the tutor’s time on', async () => {
    const m = await held(all, [[[0, 15], [25, 40]], [[0, 14], [25, 40]], all, all]); // 30 and 29 of 40 minutes
    await endMeeting(m.id, m.at(40));
    await confirmParticipants(m.tutor, m.id, m.students);
    expect(await paid(m)).toEqual([10, 0, 10, 10]);
  });

  test('a tutor gone for good at minute 20: nobody is paid', async () => {
    const m = await held([[0, 20]], [[[0, 60]], [[0, 60]], [[0, 60]]]);
    await endMeeting(m.id, m.at(60));
    expect(await status(m.id)).toEqual({ status: 'ended', counted: false });
    await payOverdue(new Date(m.at(60) + 25 * 60 * min));
    expect(await paid(m)).toEqual([0, 0, 0]);
  });

  test('a tutor gone for good at minute 40: students are judged on those 40', async () => {
    const m = await held(all, [[[0, 60]], [[0, 60]], [[0, 60]], [[20, 60]]]);
    await endMeeting(m.id, m.at(60));
    await confirmParticipants(m.tutor, m.id, m.students);
    expect(await paid(m)).toEqual([10, 10, 10, 0]);
    expect(await pointsFrom(m.tutor, m.id)).toBe(20);
  });

  test('a tutor who drops and comes back needs 30 minutes in all', async () => {
    const m = await held([[0, 20], [30, 40]], [[[0, 40]], [[0, 40]], [[0, 40]]]);
    await endMeeting(m.id, m.at(40));
    await confirmParticipants(m.tutor, m.id, m.students);
    expect(await paid(m)).toEqual([10, 10, 10]);
  });

  test('everyone drops at minute 26: the class stays open, and counts once they came back', async () => {
    const m = await held([[0, 26]], [[[0, 26]], [[0, 26]], [[0, 26]]], 45);
    await emptied(m.id, m.at(31));
    expect((await status(m.id)).status).toBe('live');
    for (const u of [m.tutor, ...m.students]) await sql('insert into attendance values ($1, $2, $3, $4, $5)', [`PA_${m.id}_${u}_back`, m.id, u, new Date(m.at(33)), new Date(m.at(40))]);
    await emptied(m.id, m.at(45));
    expect(await status(m.id)).toEqual({ status: 'ended', counted: true });
  });

  test('an empty room closes once the planned time is over, also when the tutor came late', async () => {
    const m = await held([[2, 30]], [[[0, 30]], [[0, 30]], [[0, 30]]], 36);
    await sql('update meetings set length_min = 30 where id = $1', [m.id]);
    await emptied(m.id, m.at(29));
    expect((await status(m.id)).status).toBe('live');
    await emptied(m.id, m.at(35));
    expect(await status(m.id)).toEqual({ status: 'ended', counted: false });
  });

  test('a class nobody came back to ended when the last person left, not at minute 60', async () => {
    const ran = async (id: string) => Number((await sql('select extract(epoch from ended_at - starts_at) / 60 as ran from meetings where id = $1', [id]))[0].ran);
    const broke = await held([[0, 26]], [[[0, 26]], [[0, 24]], [[0, 27]]]);
    await endMeeting(broke.id, broke.at(60));
    expect(await ran(broke.id)).toBeCloseTo(27);
    // someone still in the room: it ends when it is closed
    const open = await held(all, [all, all, all]);
    await sql('update attendance set left_at = null where meeting_id = $1 and user_id = $2', [open.id, open.students[0]]);
    await endMeeting(open.id, open.at(60));
    expect(await ran(open.id)).toBeCloseTo(60);
    // everyone looked in early and left before the start
    const never = await held([[-5, -2]], [[[-5, -3]]]);
    await endMeeting(never.id, never.at(60));
    expect(await ran(never.id)).toBeCloseTo(0);
  });
});

test('ten students want the last seat: one gets it', async () => {
  const id = await createMeeting((await createUser({ tutorStatus: 'approved' })).id, meetingInput({ seats: 3 }));
  for (let i = 0; i < 2; i++) await book((await createUser()).id, id);
  const ten = await Promise.all(Array.from({ length: 10 }, () => createUser()));
  const tries = await Promise.allSettled(ten.map((u) => book(u.id, id)));
  expect(tries.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  for (const r of tries) if (r.status === 'rejected') expect(r.reason.message).toContain('full');
});

describe('seconds of speech', () => {
  const seconds = async (id: string, user: string) => (await sql('select spoken_seconds from signups where meeting_id = $1 and user_id = $2', [id, user]))[0].spoken_seconds;

  test('add up, at most 60 at a time and never more than the class has run', async () => {
    const m = await held(all, [all], 2);
    const [me] = m.students;
    expect(await seconds(m.id, me)).toBeNull();
    expect(await addSpeech(me, m.id, 0)).toBe(true);
    expect(await seconds(m.id, me)).toBe(0);
    await addSpeech(me, m.id, -5);
    await addSpeech(me, m.id, 9);
    await addSpeech(me, m.id, 5000);
    expect(await seconds(m.id, me)).toBe(69);
    await addSpeech(me, m.id, 60);
    await addSpeech(me, m.id, 60);
    expect(await seconds(m.id, me)).toBeGreaterThanOrEqual(120);
    expect(await seconds(m.id, me)).toBeLessThan(140);
  });

  test('only from a booked student, from the start until shortly after the end; the tutor need not be there', async () => {
    const m = await held(all, [all], 5);
    const [me] = m.students;
    for (const u of [m.tutor, (await createUser()).id]) expect(await addSpeech(u, m.id, 5)).toBe(false);
    await sql(`update meetings set status = 'scheduled', starts_at = now() + interval '1 minute' where id = $1`, [m.id]);
    expect(await addSpeech(me, m.id, 5)).toBe(false);
    await sql(`update meetings set starts_at = now() - interval '5 minutes' where id = $1`, [m.id]);
    expect(await addSpeech(me, m.id, 5)).toBe(true);
    await sql(`update meetings set status = 'ended', ended_at = now() - interval '1 minute' where id = $1`, [m.id]);
    expect(await addSpeech(me, m.id, 5)).toBe(true);
    await sql(`update meetings set ended_at = now() - interval '3 minutes' where id = $1`, [m.id]);
    expect(await addSpeech(me, m.id, 5)).toBe(false);
    await sql(`update meetings set ended_at = now() where id = $1`, [m.id]);
    await sql(`update signups set status = 'removed' where meeting_id = $1`, [m.id]);
    expect(await addSpeech(me, m.id, 5)).toBe(false);
  });

  test('decide nothing: a silent student is paid when ticked, not when unticked, and after 24 hours', async () => {
    const [first, second] = [await held(all, [all, all, all, all]), await held(all, [all, all, all])];
    for (const m of [first, second]) {
      await sql('update signups set spoken_seconds = 0 where meeting_id = $1', [m.id]);
      await endMeeting(m.id, m.at(40));
    }
    await confirmParticipants(first.tutor, first.id, first.students.slice(1));
    expect(await paid(first)).toEqual([0, 10, 10, 10]);
    await payOverdue(new Date(second.at(40) + 25 * 60 * min));
    expect(await paid(second)).toEqual([10, 10, 10]);
  });
});

describe('the day a word was learned', () => {
  const key = (front: string) => cardKey({ kind: 'word', front, back: '' });
  async function ended() {
    const m = await held(all, [all, all, all]);
    await saveTutorNotes(m.tutor, m.id, { words: 'tip\nbill\nmenu', mistakes: 'he go → he goes', practise: '' });
    await endMeeting(m.id, m.at(40));
    return { ...m, me: m.students[0] };
  }
  const days = async (user: string) => (await learnedWords(user)).map((d) => d && new Date(d).toISOString()).sort();

  test('is kept when the word comes back, and mistakes are not words', async () => {
    const m = await ended();
    expect(await learnedWords(m.me)).toEqual([]);
    const [then, later] = [new Date('2026-12-01T03:00:00Z'), new Date('2026-12-20T03:00:00Z')];
    await knowWord(m.me, m.id, key('tip'), true, then);
    await knowWord(m.me, m.id, key('tip'), true, later);
    expect(await days(m.me)).toEqual([then.toISOString()]);
    await practisedAll(m.me, m.id, later);
    expect(await days(m.me)).toEqual([then.toISOString(), later.toISOString(), later.toISOString()]);
    expect((await progressOf(m.me))!.total).toMatchObject({ classes: 1, words: 3, minutes: 40 });
  });

  test('is the day of practising for a class from before the reef, also once its rows are written', async () => {
    const m = await ended();
    await markPractised(m.me, m.id);
    await sql(`update signups set practised_at = '2026-12-01T03:00:00Z' where meeting_id = $1 and user_id = $2`, [m.id, m.me]);
    const old = Array(3).fill('2026-12-01T03:00:00.000Z');
    expect(await days(m.me)).toEqual(old);
    await knowWord(m.me, m.id, key('tip'), true);
    expect(await days(m.me)).toEqual(old);
  });

  test('stays unknown for a word from before days were kept', async () => {
    const m = await ended();
    await knowWord(m.me, m.id, key('tip'), true);
    await sql('update word_memory set learned_at = null where user_id = $1', [m.me]);
    await practisedAll(m.me, m.id);
    expect((await learnedWords(m.me)).filter((d) => d === null)).toHaveLength(1);
  });

  test('over more than 50 classes every word counts, and one met twice counts once, from its first day', async () => {
    const [tutor, me] = [(await createUser({ tutorStatus: 'approved' })).id, (await createUser()).id];
    const [first, again] = ['2026-10-01T03:00:00.000Z', '2026-12-20T03:00:00.000Z'];
    // class 0 is the newest, so class 50 is read in the second group
    for (let i = 0; i <= 50; i++) {
      const [{ id }] = await sql(`insert into meetings (tutor_id, topic, language, level, starts_at, ended_at, length_min, seats, status) values ($1, 'Past', 'English', 'B1', now() - $2 * interval '1 day', now() - $2 * interval '1 day' + interval '45 minutes', 45, 5, 'ended') returning id`, [tutor, i + 1]);
      await sql(`insert into signups (meeting_id, user_id, status) values ($1, $2, 'joined')`, [id, me]);
      await sql('insert into attendance select $1, id, $3, starts_at, ended_at from meetings where id = $2', [`PA_${id}`, id, me]);
      await sql(`insert into tutor_notes (meeting_id, words, mistakes, practise) values ($1, $2, '', '')`, [id, i % 50 ? `own ${i}` : `own ${i}\ntip`]);
      await sql('insert into word_memory (user_id, meeting_id, card, step, due, learned_at) values ($1, $2, $3, 1, current_date, $4)', [me, id, key(`own ${i}`), again]);
      if (i % 50 === 0) await sql('insert into word_memory (user_id, meeting_id, card, step, due, learned_at) values ($1, $2, $3, 1, current_date, $4)', [me, id, key('tip'), i ? first : again]);
    }
    expect(await days(me)).toEqual([first, ...Array(51).fill(again)]);
  });
});
