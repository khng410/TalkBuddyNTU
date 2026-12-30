// How rare a shop item is, and what it costs. Each rarity has a range; an item gets one random price from it
// when it is made, and keeps it. Legendary and mythic are one price each.
import { EN, type T } from './lang';

export const RARITIES = ['normal', 'rare', 'epic', 'legendary', 'mythic'] as const;
export type Rarity = (typeof RARITIES)[number];

const VI: Record<Rarity, string> = { normal: 'thường', rare: 'hiếm', epic: 'sử thi', legendary: 'huyền thoại', mythic: 'thần thoại' };
export const rarityName = (rarity: Rarity, t: T = EN) => t(rarity, VI[rarity]);

const ranges: Record<Rarity, [number, number]> = { normal: [0, 100], rare: [400, 500], epic: [900, 1000], legendary: [5000, 5000], mythic: [10000, 10000] };

/** "0 to 100 points", or "5000 points" when there is only one price. */
export const rarityRange = (rarity: Rarity) => {
  const [low, high] = ranges[rarity];
  return low === high ? `${low} points` : `${low} to ${high} points`;
};

/** A price for something of this rarity, picked at random from its range. */
export const rarityPrice = (rarity: Rarity, random: () => number = Math.random) => {
  const [low, high] = ranges[rarity];
  return low + Math.floor(random() * (high - low + 1));
};

export const inRange = (rarity: Rarity, price: number) => price >= ranges[rarity][0] && price <= ranges[rarity][1];
