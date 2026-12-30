import { expect, test } from 'vitest';
import { weekly } from '@/lib/progress';

// Wednesday 30 December 2026, in Vietnam
const now = new Date('2026-12-30T10:00:00+07:00');
const held = (startsAt: string, spokenSeconds: number | null = null) => ({ startsAt, turns: 2, minutes: 40, spokenSeconds });

test('weeks run from Monday to Sunday in Vietnam, the last 8 of them, across the new year', () => {
  const p = weekly([held('2026-12-28T00:10:00+07:00'), held('2026-12-27T23:50:00+07:00'), held('2026-10-01T10:00:00+07:00')], [], now);
  expect(p.weeks.map((w) => w.week)).toEqual(['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  expect(p.weeks.map((w) => w.classes)).toEqual([0, 0, 0, 0, 0, 0, 1, 1]);
  expect(p.total).toMatchObject({ classes: 3, turns: 6, minutes: 120 });
  expect(weekly([], [], new Date('2027-01-04T00:30:00+07:00')).weeks.at(-1)!.week).toBe('2027-01-04');
});

test('not measured is not the same as silent', () => {
  const p = weekly([held('2026-12-29T10:00:00+07:00', 0), held('2026-12-22T10:00:00+07:00'), held('2026-12-15T10:00:00+07:00'), held('2026-12-16T10:00:00+07:00', 90)], [], now);
  expect(p.weeks.slice(-4).map((w) => w.speaking)).toEqual([0, 90, null, 0]);
  expect(p.total.speaking).toBe(90);
  expect(p.unmeasured).toBe(true);
  expect(weekly([held('2026-12-29T10:00:00+07:00')], [], now).total.speaking).toBeNull();
});

test('a word with no known day counts in all, in no week', () => {
  const p = weekly([], ['2026-12-29T03:00:00+00:00', null], now);
  expect(p.total.words).toBe(2);
  expect(p.weeks.map((w) => w.words)).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
});
