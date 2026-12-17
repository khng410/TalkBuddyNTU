import { beforeAll, describe, expect, test } from 'vitest';
import { searchItems } from '@/lib/shop';
import { resetDb, sql } from './helpers';

const add = (shop: string, type: string, name: string, price: number, rarity = 'normal', active = true) =>
  sql(`insert into items (shop, type, name, price, look, rarity, active) values ($1, $2, $3, $4, '', $5, $6) returning id`, [shop, type, name, price, rarity, active]);
let owned: string;

describe('searching the shop', () => {
  beforeAll(async () => {
    await resetDb();
    await add('student', 'hat', 'Dragon', 450, 'rare');
    await add('student', 'badge', 'apple (red)', 5);
    await add('student', 'frame', 'Zebra', 950, 'epic');
    await add('student', 'hat', 'Cap', 50);
    await add('student', 'hat', 'Gone', 60, 'normal', false);
    owned = (await add('student', 'hat', 'Kept', 70, 'normal', false))[0].id;
    await add('tutor', 'hat', 'Tutor hat', 10);
  });
  const names = async (q: Parameters<typeof searchItems>[2], ids: string[] = []) => (await searchItems('student', ids, q)).rows.map((i) => i.name);

  test('lists the shop by price, low to high, with its active items and the ones the person owns', async () => {
    expect(await names({})).toEqual(['apple (red)', 'Cap', 'Dragon', 'Zebra']);
    expect(await names({}, [owned])).toEqual(['apple (red)', 'Cap', 'Kept', 'Dragon', 'Zebra']);
  });

  test('sorts names Z to A without minding capitals, and price high to low', async () => {
    expect(await names({ sort: 'name-desc' })).toEqual(['Zebra', 'Dragon', 'Cap', 'apple (red)']);
    expect(await names({ sort: 'name-asc' })).toEqual(['apple (red)', 'Cap', 'Dragon', 'Zebra']);
    expect(await names({ sort: 'price-desc' })).toEqual(['Zebra', 'Dragon', 'Cap', 'apple (red)']);
  });

  test('filters by kind, rarity, price and name', async () => {
    expect(await names({ kind: 'hat' })).toEqual(['Cap', 'Dragon']);
    expect(await names({ rarity: 'epic' })).toEqual(['Zebra']);
    expect(await names({ min: '10', max: '500' })).toEqual(['Cap', 'Dragon']);
    expect(await names({ q: '  DRA ' })).toEqual(['Dragon']);
  });

  test('reads %, _ and brackets in the name search as plain text', async () => {
    expect(await names({ q: '(' })).toEqual(['apple (red)']);
    expect(await names({ q: '%' })).toEqual([]);
    expect(await names({ q: '_' })).toEqual([]);
  });

  test('shows nothing when min is above max', async () => {
    expect(await searchItems('student', [], { min: '500', max: '10' })).toMatchObject({ rows: [], total: 0 });
  });

  test('ignores a bad number, rarity, sort or kind', async () => {
    expect(await names({ min: 'x', max: '-3', rarity: 'bogus', sort: 'bogus', kind: 'all' })).toEqual(['apple (red)', 'Cap', 'Dragon', 'Zebra']);
  });

  test('cuts a page, and pulls a far page back to the last one', async () => {
    expect(await searchItems('student', [], {}, 3)).toMatchObject({ page: 1, pages: 2, total: 4 });
    expect((await searchItems('student', [], { page: '2' }, 3)).rows.map((i) => i.name)).toEqual(['Zebra']);
    expect(await searchItems('student', [], { page: '99' }, 3)).toMatchObject({ page: 2, pages: 2 });
    expect(await searchItems('student', [], { min: '9999' })).toMatchObject({ rows: [], page: 1, pages: 1, total: 0 });
  });
});
