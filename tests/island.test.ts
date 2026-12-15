import { expect, test } from 'vitest';
import { islandLine, tierFor } from '@/lib/island';

test('the island grows at 10, 30, 60, 100 and 150 points', () => {
  expect([0, 9, 10, 29, 30, 59, 60, 99, 100, 149, 150, 900].map(tierFor)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  expect(islandLine(45)).toBe('Island level 2 of 5 · 45 points · next at 60');
  expect(islandLine(150)).toBe('Island level 5 of 5 · 150 points');
});
