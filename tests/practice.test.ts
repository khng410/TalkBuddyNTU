import { beforeAll, describe, expect, test, vi } from 'vitest';
import { saveTutorNotes } from '@/lib/memo';
import { createMeeting } from '@/lib/meetings';
import { endMeeting } from '@/lib/points';
import { markPractised, practiceCards, toPractise } from '@/lib/practice';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return { createRoom: vi.fn(async () => {}), removeParticipant: vi.fn(async () => {}) };
  }),
}));

describe('practice cards', () => {
  const words = (text: string) => practiceCards({ words: text, mistakes: '' }).map((c) => [c.front, c.back]);

  test('a line splits at its first separator', () => {
    expect(words('boarding pass = thẻ lên máy bay')).toEqual([['boarding pass', 'thẻ lên máy bay']]);
    expect(words('I go yesterday -> I went yesterday')).toEqual([['I go yesterday', 'I went yesterday']]);
    expect(words('I go → I went')).toEqual([['I go', 'I went']]);
    expect(words('I go => I went')).toEqual([['I go', 'I went']]);
    expect(words('I go --> I went\nI go ==> I went')).toEqual([['I go', 'I went'], ['I go', 'I went']]);
    expect(words('bargain: mặc cả')).toEqual([['bargain', 'mặc cả']]);
    expect(words('bargain - mặc cả\nbill – hoá đơn')).toEqual([['bargain', 'mặc cả'], ['bill', 'hoá đơn']]);
  });

  test('an arrow wins over a colon or a dash inside the sentence', () => {
    expect(words('At 3:30: I go - now -> At 3:30 I went')).toEqual([['At 3:30: I go - now', 'At 3:30 I went']]);
  });

  test('hyphenated words, times and links stay whole', () => {
    expect(words('well-known\n10:30\nhttps://example.com')).toEqual([['well-known', ''], ['10:30', ''], ['https://example.com', '']]);
  });

  test('bullets and numbers go, empty lines are no cards, half a pair hides nothing', () => {
    expect(words('- menu = thực đơn\r\n• tip\n1. bill\n\n  \n---\nPhrases:\n= x')).toEqual([['menu', 'thực đơn'], ['tip', ''], ['bill', ''], ['Phrases', ''], ['x', '']]);
    expect(words('-5 degrees')).toEqual([['-5 degrees', '']]);
    expect(practiceCards(null)).toEqual([]);
  });

  test('at most 20 cards, and long word lists leave room for the mistakes', () => {
    const lines = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}${i}`).join('\n');
    const kinds = (w: number, m: number) => {
      const cards = practiceCards({ words: lines('w', w), mistakes: lines('m', m) });
      return [cards.filter((c) => c.kind === 'word').length, cards.filter((c) => c.kind === 'mistake').length];
    };
    expect(kinds(30, 3)).toEqual([17, 3]);
    expect(kinds(30, 30)).toEqual([10, 10]);
    expect(kinds(2, 30)).toEqual([2, 18]);
  });
});

/** An ended class with notes; the third student booked but never came. */
async function ended(notes = { words: 'menu = thực đơn', mistakes: '', practise: '' }) {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const students = [await createUser(), await createUser(), await createUser()];
  const id = await createMeeting(tutor.id, meetingInput());
  for (const s of students) await bookAndConfirm(s.id, id);
  await sql(`update meetings set starts_at = now() - interval '40 minutes', status = 'live' where id = $1`, [id]);
  for (const user of [tutor, students[0], students[1]]) {
    await sql(`insert into attendance values ($1, $2, $3, now() - interval '40 minutes', now())`, [`PA_${id}_${user.id}`, id, user.id]);
  }
  await saveTutorNotes(tutor.id, id, notes);
  await endMeeting(id, Date.now());
  return { id, tutor, students };
}

describe('the practice reminder', () => {
  beforeAll(resetDb);

  test('it shows to a student who came, until they finish', async () => {
    const m = await ended();
    const [came, other, absent] = m.students;
    expect(await toPractise(came.id)).toEqual({ id: m.id, topic: 'Travel stories', cards: 1 });
    expect(await toPractise(absent.id)).toBeNull();
    expect(await toPractise(m.tutor.id)).toBeNull();
    await markPractised(came.id, m.id);
    expect(await toPractise(came.id)).toBeNull();
    expect(await toPractise(other.id)).not.toBeNull();
    await expect(markPractised(absent.id, m.id)).rejects.toThrow('took part');
  });

  test('not after 7 days, not without cards, not for a removed student', async () => {
    const old = await ended();
    await sql(`update meetings set ended_at = now() - interval '8 days' where id = $1`, [old.id]);
    expect(await toPractise(old.students[0].id)).toBeNull();
    const bare = await ended({ words: '', mistakes: '', practise: 'speak more' });
    expect(await toPractise(bare.students[0].id)).toBeNull();
    const gone = await ended();
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [gone.id, gone.students[0].id]);
    expect(await toPractise(gone.students[0].id)).toBeNull();
  });

  test('the newest class comes first; one without cards is passed over', async () => {
    const older = await ended();
    const newer = await ended();
    const bare = await ended({ words: '', mistakes: '', practise: '' });
    const me = older.students[0];
    for (const m of [newer, bare]) {
      await sql(`insert into signups (meeting_id, user_id, status) values ($1, $2, 'joined')`, [m.id, me.id]);
      await sql(`insert into attendance values ($1, $2, $3, now() - interval '40 minutes', now())`, [`PA_${m.id}_${me.id}`, m.id, me.id]);
    }
    await sql(`update meetings set ended_at = now() - interval '2 days' where id = $1`, [older.id]);
    expect((await toPractise(me.id))?.id).toBe(newer.id);
    await markPractised(me.id, newer.id);
    expect((await toPractise(me.id))?.id).toBe(older.id);
  });
});
