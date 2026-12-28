import { expect, test } from 'vitest';
import { coral, coralState, isDue, known, wordReef, type Memory, type Word } from '@/lib/word-reef';

const today = '2026-12-28';
const word = (key: string, step = 0, due: string | null = null): Word => ({ key, kind: 'word', front: key, back: '', step, due });
const cls = (id: string, ...words: Word[]) => ({ id, topic: id, words });

test('a word known at once comes back after 3, 7, 21 and 60 days, then rests', () => {
  let w: Memory = { step: 0, due: null };
  const days = Array.from({ length: 5 }, () => (w = known(w, true, today)).due);
  expect(days).toEqual(['2026-12-31', '2027-01-04', '2027-01-18', '2027-02-26', null]);
  expect(isDue(w, '2030-01-01')).toBe(false);
});

test('after "Again" it starts over at 3 days', () => {
  expect(known({ step: 4, due: today }, false, today)).toEqual({ step: 1, due: '2026-12-31' });
  expect(known({ step: 0, due: null }, false, today)).toEqual({ step: 1, due: '2026-12-31' });
});

test('due on its day, not before', () => {
  expect([isDue({ step: 1, due: '2026-12-29' }, today), isDue({ step: 1, due: today }, today), isDue({ step: 0, due: null }, today)]).toEqual([false, true, true]);
});

test('a round: new words from the newest class first, then those waiting longest, 10 at most', () => {
  const classes = [cls('new', word('a'), word('b', 1, '2026-12-20')), cls('old', word('c', 2, '2026-12-01'), word('d'), word('later', 1, '2026-12-30'), word('rests', 5))];
  const reef = wordReef(classes, today);
  expect(reef.round.map((c) => c.key)).toEqual(['a', 'd', 'c', 'b']);
  expect(reef.round[1]).toEqual({ key: 'd', kind: 'word', front: 'd', back: '', classId: 'old', topic: 'old' });
  expect(reef.next).toEqual({ day: '2026-12-30', words: 1 });
  expect(wordReef([cls('x', ...Array.from({ length: 20 }, (_, i) => word(`w${i}`)))], today)).toMatchObject({ round: { length: 10 }, next: null });
});

test('a coral grows with the share of words known once, and waiting words do not shrink it', () => {
  const size = (knownOnes: number, of: number) => coral(cls('c', ...Array.from({ length: of }, (_, i) => word(`${i}`, i < knownOnes ? 1 : 0, i < knownOnes ? '2026-12-31' : null))), today).size;
  expect([size(0, 8), size(1, 8), size(3, 8), size(4, 8), size(7, 8), size(8, 8), size(1, 1)]).toEqual([0, 1, 1, 2, 2, 3, 3]);
  const back = coral(cls('c', word('a', 1, '2026-01-01'), word('b', 5)), today);
  expect(back).toMatchObject({ size: 3, full: true, due: 1 });
});

test('the state in words', () => {
  const state = (...words: Word[]) => coralState(coral(cls('c', ...words), today));
  expect(state(word('a'), word('b'))).toBe('2 new');
  expect(state(word('a'), word('b', 1, today))).toBe('2 today');
  expect(state(word('a', 1, '2026-12-31'), word('b', 5))).toBe('all known');
});
