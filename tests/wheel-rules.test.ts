import { describe, expect, test } from 'vitest';
import type { Item } from '@/lib/shop';
import { checkWheel, missingRarities, type WheelConfig } from '@/lib/wheel-rules';

const fine: WheelConfig = {
  on: true,
  cost: 200,
  odds: { normal: 85, rare: 10, epic: 3, legendary: 1.8, mythic: 0.2 },
  dup: { normal: 1, rare: 2, epic: 5, legendary: 10, mythic: 20 },
};
const odds = (over: Partial<WheelConfig['odds']>) => ({ ...fine, odds: { ...fine.odds, ...over } });

describe('checkWheel', () => {
  test('the starting numbers are fine, decimals included', () => {
    expect(checkWheel(fine)).toBeNull();
  });
  test('odds that total 99 or 101 are refused with the total in the sentence', () => {
    expect(checkWheel(odds({ normal: 84 }))).toMatch(/99/);
    expect(checkWheel(odds({ normal: 86 }))).toMatch(/101/);
  });
  test('a chance with more than two decimals is refused, since the database keeps hundredths and the total could change', () => {
    expect(checkWheel(odds({ normal: 50.005, rare: 49.995, epic: 0, legendary: 0, mythic: 0 }))).toMatch(/two decimals/);
  });
  test('a negative odd, a negative or fractional cost or bonus are refused', () => {
    expect(checkWheel(odds({ normal: 95, mythic: -10 }))).not.toBeNull();
    expect(checkWheel({ ...fine, cost: -1 })).not.toBeNull();
    expect(checkWheel({ ...fine, cost: 1.5 })).not.toBeNull();
    expect(checkWheel({ ...fine, dup: { ...fine.dup, rare: 0.5 } })).not.toBeNull();
    expect(checkWheel({ ...fine, cost: Number.NaN })).not.toBeNull();
  });
});

const item = (over: Partial<Item>): Item =>
  ({ id: 'x', shop: 'student', type: 'badge', name: 'n', price: 1, look: '', active: true, rarity: 'normal', on_wheel: true, lucky_price: null, ...over }) as Item;

describe('missingRarities', () => {
  test('lists every rarity with no active on-wheel item, per shop, in order', () => {
    const missing = missingRarities([item({})]);
    expect(missing.filter((m) => m.shop === 'student').map((m) => m.rarity)).toEqual(['rare', 'epic', 'legendary', 'mythic']);
    expect(missing.filter((m) => m.shop === 'tutor')).toHaveLength(5);
  });
  test('inactive and off-wheel items do not count', () => {
    const missing = missingRarities([item({ active: false }), item({ on_wheel: false, rarity: 'rare' })]);
    expect(missing.filter((m) => m.shop === 'student')).toHaveLength(5);
  });
});
