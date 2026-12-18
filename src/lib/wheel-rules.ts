// The wheel's rules that need no database, so they can be tested alone and shown on the admin page.
import { RARITIES, type Rarity } from './rarity';
import type { Item, Role } from './shop';

export type WheelConfig = { on: boolean; cost: number; odds: Record<Rarity, number>; dup: Record<Rarity, number> };

const whole = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

/** A plain sentence for the first thing wrong with these settings, or null when they are fine. */
export function checkWheel(c: WheelConfig): string | null {
  if (!whole(c.cost)) return 'The spin cost must be a whole number, zero or more';
  if (RARITIES.some((r) => !whole(c.dup[r]))) return 'The duplicate bonuses must be whole numbers, zero or more';
  if (RARITIES.some((r) => !Number.isFinite(c.odds[r]) || c.odds[r] < 0 || c.odds[r] > 100)) return 'Each chance must be between 0 and 100';
  // the database keeps hundredths, so a finer chance would be rounded there and could change the total
  if (RARITIES.some((r) => Math.abs(c.odds[r] * 100 - Math.round(c.odds[r] * 100)) > 1e-6)) return 'Chances can have at most two decimals';
  // in hundredths, because 1.8 + 0.2 and the like are not exact as floating point
  const total = RARITIES.reduce((sum, r) => sum + Math.round(c.odds[r] * 100), 0);
  if (total !== 10000) return `The chances must add up to 100, they add up to ${total / 100}`;
  return null;
}

/** For each shop, the rarities that have no active item on the wheel: a roll landing there falls back to a lower one. */
export function missingRarities(items: Item[]): { shop: Role; rarity: Rarity }[] {
  return (['student', 'tutor'] as const).flatMap((shop) =>
    RARITIES.filter((rarity) => !items.some((i) => i.shop === shop && i.rarity === rarity && i.active && i.on_wheel)).map((rarity) => ({ shop, rarity })),
  );
}
