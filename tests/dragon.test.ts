import { expect, test } from 'vitest';
import { LENGTH, LOOP } from '@/components/dragon';

test('the dragon climbs out of the top of the scene', () => {
  // the scene shows about two wheel radii above the wheel's middle
  expect(Math.min(...LOOP.map((s) => s.y))).toBeLessThan(-3);
});

test('she is all back at rest around the wheel when the flight ends', () => {
  const rest = LOOP.slice(-LENGTH);
  expect(rest.length).toBe(LENGTH);
  for (const s of rest) {
    expect(s.y).toBeGreaterThan(-1.6);
    expect(Math.abs(s.x)).toBeLessThan(1.6);
  }
});
