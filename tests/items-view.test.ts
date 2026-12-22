import { describe, expect, test } from 'vitest';
import { browseItems, changedFields, readItemChoices, writeItemChoices } from '@/lib/items-view';
import type { Item } from '@/lib/shop';

let n = 0;
const item = (over: Partial<Item> = {}): Item => ({
  id: String(++n), shop: 'student', type: 'badge', name: `Item ${n}`, price: n, look: '⭐', active: true, rarity: 'normal', on_wheel: true, lucky_price: null, gift: false, ...over,
});
const none = readItemChoices('');

describe('admin items list', () => {
  test('each filter narrows the list', () => {
    const items = [item(), item({ shop: 'tutor' }), item({ type: 'hat' }), item({ active: false }), item({ name: 'Top hat' }), item({ rarity: 'epic' })];
    const found = (query: string) => browseItems(items, readItemChoices(query)).matching.length;
    expect(found('')).toBe(6);
    expect(found('shop=tutor')).toBe(1);
    expect(found('kind=hat')).toBe(1);
    expect(found('shown=hidden')).toBe(1);
    expect(found('shown=shown')).toBe(5);
    expect(found('q=+TOP+')).toBe(1);
    expect(found('rarity=epic')).toBe(1);
  });

  test('the rarity counts follow the other filters, not the rarity one', () => {
    const items = [item(), item({ rarity: 'rare' }), item({ rarity: 'rare', shop: 'tutor' })];
    expect(browseItems(items, readItemChoices('rarity=normal&shop=student')).counts).toEqual({ all: 2, normal: 1, rare: 1, epic: 0, legendary: 0, mythic: 0 });
  });

  test('20 a page, and a page past the end shows the last one', () => {
    const items = Array.from({ length: 45 }, () => item());
    const view = browseItems(items, { ...none, page: 9 });
    expect([view.pages, view.page, view.rows.length, view.matching.length]).toEqual([3, 3, 5, 45]);
  });

  test('sorts by price or name', () => {
    const items = [item({ name: 'b', price: 1 }), item({ name: 'a', price: 2 })];
    const names = (sort: string) => browseItems(items, readItemChoices(`sort=${sort}`)).rows.map((i) => i.name);
    expect(names('price-desc')).toEqual(['a', 'b']);
    expect(names('name-asc')).toEqual(['a', 'b']);
    expect(names('price-asc')).toEqual(['b', 'a']);
  });

  test('a nonsense address falls back to the defaults', () => {
    expect(readItemChoices('page=x&rarity=gold&kind=zzz&sort=no&shop=both&shown=maybe')).toEqual(none);
  });

  test('the address round-trips and leaves defaults out', () => {
    expect(writeItemChoices(none)).toBe('');
    const c = { rarity: 'rare', shop: 'tutor', kind: 'priority_booking', shown: 'hidden', q: 'fox', sort: 'name-desc', page: 3 } as const;
    expect(readItemChoices(writeItemChoices(c))).toEqual(c);
  });

  test('saving sends only what was typed since the form opened', () => {
    const opened = item({ name: 'Fox', rarity: 'normal', active: true, on_wheel: true });
    const form = { name: 'Red fox', look: opened.look, rarity: 'normal', active: true, onWheel: true, luckyPrice: null, gift: false };
    expect(changedFields(opened, form)).toEqual({ name: 'Red fox' });
    expect(changedFields(opened, { ...form, name: 'Fox' })).toEqual({});
  });
});
