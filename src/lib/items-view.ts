import { RARITIES, type Rarity } from './rarity';
import type { Item, ItemPatch, Role } from './shop';
import { SORTS, type Sort } from './shop-view';

/** What the owner has chosen on the admin items list. Runs in the browser, so it imports nothing that is server-only. */
export type ItemChoices = { rarity: string; shop: '' | Role; kind: string; shown: '' | 'shown' | 'hidden'; q: string; sort: Sort; page: number };

// the same kinds the shop can create (TYPES in shop.ts, which the browser cannot import)
export const ITEM_KINDS = [['hat', 'Hats'], ['avatar', 'Avatars'], ['frame', 'Frames'], ['badge', 'Badges'], ['priority_booking', 'Perks']] as const;

/** The choices an address (the part after "?") stands for; anything that makes no sense falls back to its default. */
export function readItemChoices(search: string): ItemChoices {
  const p = new URLSearchParams(search);
  const [shop, shown, page] = [p.get('shop'), p.get('shown'), p.get('page') ?? ''];
  return {
    rarity: RARITIES.find((r) => r === p.get('rarity')) ?? '',
    shop: shop === 'student' || shop === 'tutor' ? shop : '',
    kind: ITEM_KINDS.find(([k]) => k === p.get('kind'))?.[0] ?? 'all',
    shown: shown === 'shown' || shown === 'hidden' ? shown : '',
    q: p.get('q') ?? '',
    sort: SORTS.find(([s]) => s === p.get('sort'))?.[0] ?? 'price-asc',
    page: /^\d+$/.test(page) ? Math.max(1, Number(page)) : 1,
  };
}

/** The address (without "?") for some choices; defaults are left out. */
export function writeItemChoices(c: ItemChoices): string {
  const p = new URLSearchParams();
  const put = (key: string, value: string) => value && p.set(key, value);
  put('rarity', c.rarity);
  put('shop', c.shop);
  put('kind', c.kind === 'all' ? '' : c.kind);
  put('shown', c.shown);
  put('q', c.q.trim());
  put('sort', c.sort === 'price-asc' ? '' : c.sort);
  put('page', c.page > 1 ? String(c.page) : '');
  return p.toString();
}

/** What differs from the item as it was when its form was opened, so a save never undoes what changed in the meantime. */
export function changedFields(opened: Item, form: Required<ItemPatch>): ItemPatch {
  const was: Required<ItemPatch> = { name: opened.name, look: opened.look, rarity: opened.rarity, active: opened.active, onWheel: opened.on_wheel, luckyPrice: opened.lucky_price, gift: opened.gift };
  return Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== was[key as keyof ItemPatch]));
}

/** Everything that matches, in order, and the page of it to show. The rarity counts follow every filter but the rarity one. */
export function browseItems<T extends Item>(items: T[], c: ItemChoices, size = 20) {
  const word = c.q.trim().toLowerCase();
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const order: Record<Sort, (a: T, b: T) => number> = {
    'price-asc': (a, b) => a.price - b.price || byName(a, b),
    'price-desc': (a, b) => b.price - a.price || byName(a, b),
    'name-asc': byName,
    'name-desc': (a, b) => byName(b, a),
  };
  const anyRarity = items.filter(
    (i) =>
      (!c.shop || i.shop === c.shop) &&
      (c.kind === 'all' || i.type === c.kind) &&
      (!c.shown || i.active === (c.shown === 'shown')) &&
      i.name.toLowerCase().includes(word),
  );
  const counts = { all: anyRarity.length, ...Object.fromEntries(RARITIES.map((r) => [r, anyRarity.filter((i) => i.rarity === r).length])) } as Record<'all' | Rarity, number>;
  const matching = anyRarity.filter((i) => !c.rarity || i.rarity === c.rarity).sort(order[c.sort]);
  const pages = Math.max(1, Math.ceil(matching.length / size));
  const page = Math.min(pages, c.page);
  return { matching, rows: matching.slice((page - 1) * size, page * size), page, pages, counts };
}
