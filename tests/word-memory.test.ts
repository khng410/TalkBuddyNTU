import { beforeAll, expect, test } from 'vitest';
import { saveTutorNotes } from '@/lib/memo';
import { createMeeting } from '@/lib/meetings';
import { markPractised, toPractise } from '@/lib/practice';
import { againWord, anyDue, cardKey, knowWord, practisedAll, reefFor } from '@/lib/word-memory';
import { anon, bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

beforeAll(resetDb);

const DAY = 24 * 3600_000;
const now = new Date();
const later = (days: number) => new Date(now.getTime() + days * DAY);
const word = (front: string, back = '') => cardKey({ kind: 'word', front, back });
const notes = (words: string) => ({ words, mistakes: '', practise: '' });

/** An ended class two students came to; the third booked and stayed away. */
async function ended(words = 'menu = thực đơn\ntip\nbill') {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const [an, binh, absent] = [await createUser(), await createUser(), await createUser()];
  const id = await createMeeting(tutor.id, meetingInput());
  for (const s of [an, binh, absent]) await bookAndConfirm(s.id, id);
  await saveTutorNotes(tutor.id, id, notes(words));
  await sql(`update meetings set starts_at = now() - interval '50 minutes', ended_at = now(), status = 'ended' where id = $1`, [id]);
  for (const u of [tutor, an, binh]) await sql(`insert into attendance values ($1, $2, $3, now() - interval '50 minutes', now())`, [`PA_${id}_${u.id}`, id, u.id]);
  return { id, tutor, an, binh, absent };
}
const rows = (userId: string) => sql('select card, step, due::text from word_memory where user_id = $1 order by card', [userId]);

test('a word is saved at once, a repeated tap changes nothing, and students do not mix', async () => {
  const m = await ended();
  expect((await reefFor(m.an.id, now))!.corals).toEqual([{ id: m.id, topic: 'Travel stories', size: 0, full: false, due: 0, fresh: 3 }]);
  expect(await knowWord(m.an.id, m.id, word('tip'), true, now)).toMatchObject({ size: 1, fresh: 2 });
  const saved = await rows(m.an.id);
  expect(saved).toHaveLength(1);
  expect(await knowWord(m.an.id, m.id, word('tip'), true, now)).toMatchObject({ size: 1, fresh: 2 });
  expect(await rows(m.an.id)).toEqual(saved);
  expect((await reefFor(m.an.id, now))!.round.map((c) => c.front)).toEqual(['menu', 'bill']);
  expect((await reefFor(m.binh.id, now))!.round).toHaveLength(3);
  // two taps in the same moment on a word that came back count once
  await Promise.all([1, 2].map(() => knowWord(m.an.id, m.id, word('tip'), true, later(3))));
  expect((await rows(m.an.id))[0].step).toBe(2);
});

test('only a student who came can save, and only a card that is there', async () => {
  const m = await ended();
  const stranger = await createUser();
  for (const u of [m.absent, stranger]) await expect(knowWord(u.id, m.id, word('tip'), true)).rejects.toThrow('took part');
  await expect(knowWord(m.tutor.id, m.id, word('tip'), true)).rejects.toThrow('as a student');
  await expect(practisedAll(m.tutor.id, m.id)).rejects.toThrow('as a student');
  await expect(knowWord(m.an.id, m.id, word('nothing'), true)).rejects.toThrow('changed this line');
  expect(await sql('select 1 from word_memory where meeting_id = $1', [m.id])).toEqual([]);
  expect(await reefFor(m.tutor.id)).toBeNull();
  expect(await reefFor(m.absent.id)).toBeNull();
  expect((await anon().from('word_memory').select('*')).error).not.toBeNull();
});

test('no reef without words in the notes', async () => {
  const m = await ended('');
  expect(await reefFor(m.an.id)).toBeNull();
});

test('when every word is known, the reminder on the Classes page goes away', async () => {
  const m = await ended('tip\nbill');
  await knowWord(m.an.id, m.id, word('tip'), true, now);
  expect(await toPractise(m.an.id)).not.toBeNull();
  expect(await knowWord(m.an.id, m.id, word('bill'), false, now)).toMatchObject({ size: 3, full: true });
  expect(await toPractise(m.an.id)).toBeNull();
  expect(await reefFor(m.an.id, now)).toMatchObject({ round: [], next: { words: 2 } });
});

test('a class practised before the reef counts as known from that day, also after one of its words is saved', async () => {
  const m = await ended();
  await markPractised(m.an.id, m.id);
  expect(await reefFor(m.an.id, now)).toMatchObject({ corals: [{ size: 3, due: 0 }], round: [], next: { words: 3 } });
  expect((await reefFor(m.an.id, later(3)))!.round).toHaveLength(3);
  expect(await knowWord(m.an.id, m.id, word('tip'), true, later(3))).toMatchObject({ size: 3, fresh: 0, due: 2 });
  expect((await rows(m.an.id)).map((r) => r.step).sort()).toEqual([1, 1, 2]);
});

test('a line the tutor changes is a new word; the others are still known', async () => {
  const m = await ended();
  await practisedAll(m.an.id, m.id, now);
  await saveTutorNotes(m.tutor.id, m.id, notes('menu = thực đơn\ntip = tiền boa\nbill'));
  expect(await reefFor(m.an.id, now)).toMatchObject({ corals: [{ size: 2, fresh: 1 }], round: [{ front: 'tip', back: 'tiền boa' }] });
});

test('practising on the class page: new words are known, a word that came back waits the same time again', async () => {
  const m = await ended('tip\nbill\ntip');
  await knowWord(m.an.id, m.id, word('tip'), true, later(-10));
  await knowWord(m.an.id, m.id, word('tip'), true, later(-7)); // step 2, back today
  await practisedAll(m.an.id, m.id, now);
  await practisedAll(m.an.id, m.id, now);
  expect((await rows(m.an.id)).map((r) => r.step).sort()).toEqual([1, 2]);
  expect((await reefFor(m.an.id, now))!.round).toEqual([]);
  expect((await reefFor(m.an.id, later(6)))!.round.map((c) => c.front)).toEqual(['bill']);
  expect(await toPractise(m.an.id)).toBeNull();
});

test('"Again" is kept when the student leaves: a word that came back starts over, and nothing else changes', async () => {
  const m = await ended('tip\nbill');
  await knowWord(m.an.id, m.id, word('tip'), true, now);
  await againWord(m.an.id, m.id, word('bill'), now);
  expect(await rows(m.an.id)).toHaveLength(1); // a new word stays new
  await knowWord(m.an.id, m.id, word('tip'), true, later(3)); // step 2, back on day 10
  await againWord(m.an.id, m.id, word('tip'), later(4));
  expect((await rows(m.an.id))[0].step).toBe(2); // not due yet
  await againWord(m.an.id, m.id, word('tip'), later(10));
  expect((await rows(m.an.id))[0].step).toBe(1);
  expect((await reefFor(m.an.id, later(10)))!.round.map((c) => c.front)).toEqual(['bill', 'tip']);
  await expect(againWord(m.absent.id, m.id, word('tip'))).rejects.toThrow('took part');
});

test('the class page shows its cards again once a word comes back', async () => {
  const m = await ended();
  await practisedAll(m.an.id, m.id, now);
  expect([await anyDue(m.an.id, m.id, now), await anyDue(m.an.id, m.id, later(2)), await anyDue(m.an.id, m.id, later(3))]).toEqual([false, false, true]);
});
