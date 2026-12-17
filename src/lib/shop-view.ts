import { RARITIES } from './rarity';

export const SORTS = [
  ['price-asc', 'Price, low to high'],
  ['price-desc', 'Price, high to low'],
  ['name-asc', 'Name, A to Z'],
  ['name-desc', 'Name, Z to A'],
] as const;
export type Sort = (typeof SORTS)[number][0];

/** What the address says, as typed. */
export type ShopQuery = { kind?: string; rarity?: string; min?: string; max?: string; q?: string; sort?: string; page?: string };

/** A price bound only counts when it is a whole number of points, 0 or more. */
const bound = (text?: string) => (text && /^\d+$/.test(text) ? Number(text) : undefined);

/** The query with anything it cannot use left out, so the database is only asked sensible things. */
export function shopFilters(query: ShopQuery) {
  return {
    kind: query.kind && query.kind !== 'all' ? query.kind : undefined,
    rarity: RARITIES.find((r) => r === query.rarity),
    min: bound(query.min),
    max: bound(query.max),
    word: (query.q ?? '').trim(),
    sort: SORTS.find(([s]) => s === query.sort)?.[0] ?? 'price-asc',
  };
}
