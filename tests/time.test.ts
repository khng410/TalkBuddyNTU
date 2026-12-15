import { expect, test } from 'vitest';
import { ranMinutes } from '@/lib/time';

test('a class ran from its start until it ended, however long it was booked for', () => {
  expect(ranMinutes('2026-12-15T05:30:00Z', '2026-12-15T05:30:40Z')).toBe(1);
  expect(ranMinutes('2026-12-15T05:30:00Z', '2026-12-15T06:20:00Z')).toBe(50);
  // ended before it was due to start
  expect(ranMinutes('2026-12-15T05:30:00Z', '2026-12-15T05:10:00Z')).toBe(0);
});
