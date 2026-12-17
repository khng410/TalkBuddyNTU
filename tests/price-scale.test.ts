import { expect, test } from 'vitest';
import { pointsAt, positionOf, TOP } from '@/lib/price-scale';

test('the slider runs from 0 to the dearest price', () => {
  expect([pointsAt(0), pointsAt(100)]).toEqual([0, TOP]);
  expect(TOP).toBe(10000);
});

test('cheap prices are spread out: 100 points sits well along the track', () => {
  expect(positionOf(100)).toBeGreaterThan(8);
  expect(positionOf(500)).toBeLessThan(positionOf(1000));
});

test('every position maps to points and back to the same position', () => {
  for (let p = 0; p <= 100; p++) expect(positionOf(pointsAt(p))).toBe(p);
});

test('points never go down as the handle moves right', () => {
  for (let p = 1; p <= 100; p++) expect(pointsAt(p)).toBeGreaterThan(pointsAt(p - 1));
});

test('points outside 0 to the top are pulled in', () => {
  expect([positionOf(-5), positionOf(99999)]).toEqual([0, 100]);
});
