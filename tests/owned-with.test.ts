import { expect, test } from 'vitest';
import { ownedWith, type Item, type Owned } from '@/lib/shop';

const item = (id: string, active = true): Item => ({ id, shop: 'student', type: 'hat', name: id, price: 10, look: '', active, rarity: 'normal', on_wheel: true, lucky_price: null, gift: false });
const owns = (it: Item): Owned => ({ item_id: it.id, equipped: false, items: it });

test('adds an owned item that is switched off, once', () => {
  const [a, b, off] = [item('a'), item('b'), item('off', false)];
  expect(ownedWith([a, b], [owns(off)]).map((i) => i.id)).toEqual(['a', 'b', 'off']);
});

test('does not repeat an owned item that is still for sale', () => {
  const [a, b] = [item('a'), item('b')];
  expect(ownedWith([a, b], [owns(a)]).map((i) => i.id)).toEqual(['a', 'b']);
});
