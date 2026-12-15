import { expect, test } from 'vitest';
import { inRange, RARITIES, rarityPrice, rarityRange } from '@/lib/rarity';

test('prices fall in each rarity range, at both ends, and legendary and mythic are fixed', () => {
  expect(RARITIES.map((r) => rarityPrice(r, () => 0))).toEqual([0, 400, 900, 5000, 10000]);
  expect(RARITIES.map((r) => rarityPrice(r, () => 0.999999))).toEqual([100, 500, 1000, 5000, 10000]);
  expect(inRange('rare', 450)).toBe(true);
  expect(inRange('rare', 300)).toBe(false);
  expect(rarityRange('normal')).toBe('0 to 100 points');
  expect(rarityRange('mythic')).toBe('10000 points');
});
