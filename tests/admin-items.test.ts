import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { namesOf } from '@/lib/audit';
import { db } from '@/lib/db';
import { adminItems, buy, changeItems, createItem, deleteItems } from '@/lib/shop';
import { luckyBuy } from '@/lib/wheel';
import { anon, createUser, resetDb, sql } from './helpers';

type User = Awaited<ReturnType<typeof createUser>>;
let owner: User;
const make = (over: Record<string, string> = {}) =>
  createItem(owner.id, { shop: 'student', type: 'badge', name: `P${Math.random()}`, rarity: 'normal', look: '⭐', ...over });
const row = async (id: string) => (await sql('select * from items where id = $1', [id]))[0];
const hold = (userId: string, itemId: string) => sql('insert into inventory (user_id, item_id) values ($1, $2)', [userId, itemId]);
const paid = async (userId: string, itemId: string) => {
  const { error } = await db().from('ledger').insert({ user_id: userId, role: 'student', amount: -1, kind: 'spend', item_id: itemId });
  if (error) throw error;
};
const logged = async (action: string) => (await sql('select 1 from audit where action = $1', [action])).length;

describe('admin items', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    await sql('truncate public.audit');
    owner = await createUser({ adminLevel: 'owner' });
  });

  test('only an owner may edit or delete', async () => {
    const id = await make();
    const mod = await createUser({ adminLevel: 'moderator' });
    await expect(changeItems(mod.id, [id], { active: false })).rejects.toThrow('Only an owner can do this');
    await expect(deleteItems(mod.id, [id])).rejects.toThrow('Only an owner can do this');
    expect((await row(id)).active).toBe(true);
  });

  test('an unowned item is deleted, an owned one is hidden and kept', async () => {
    const [free, held] = [await make(), await make()];
    const user = await createUser();
    await hold(user.id, held);
    expect(await deleteItems(owner.id, [free, held])).toEqual({ deleted: 1, hidden: 1 });
    expect(await row(free)).toBeUndefined();
    expect((await row(held)).active).toBe(false);
    expect(await sql('select 1 from inventory where item_id = $1', [held])).toHaveLength(1);
    expect(await logged('item.delete')).toBe(1);
    expect(await logged('item.change')).toBe(1);
  });

  test('an item only in the ledger is hidden', async () => {
    const id = await make();
    await paid((await createUser()).id, id);
    expect(await deleteItems(owner.id, [id])).toEqual({ deleted: 0, hidden: 1 });
  });

  test('repeated and unknown ids', async () => {
    const a = await make();
    expect(await deleteItems(owner.id, [a, a, randomUUID()])).toEqual({ deleted: 1, hidden: 0 });
    await expect(deleteItems(owner.id, [])).rejects.toThrow('Choose at least one item');
    await expect(changeItems(owner.id, [], { active: false })).rejects.toThrow('Choose at least one item');
  });

  test('a bulk edit changes only the named fields', async () => {
    const ids = [await make({ rarity: 'rare' }), await make({ rarity: 'epic' })];
    await sql('update items set lucky_price = 7');
    const before = [await row(ids[0]), await row(ids[1])];
    expect(await changeItems(owner.id, ids, { active: false })).toBe(2);
    expect([await row(ids[0]), await row(ids[1])]).toEqual(before.map((b) => ({ ...b, active: false })));
    expect(await logged('item.change')).toBe(2);
    await changeItems(owner.id, ids, { onWheel: false });
    expect((await row(ids[0])).on_wheel).toBe(false);
  });

  test('a new rarity gives each item a price in its range', async () => {
    const ids = [await make(), await make()];
    await changeItems(owner.id, ids, { rarity: 'rare' });
    for (const id of ids) {
      const { price, rarity } = await row(id);
      expect(rarity).toBe('rare');
      expect(price).toBeGreaterThanOrEqual(400);
      expect(price).toBeLessThanOrEqual(500);
    }
  });

  test('a whole shop at once', async () => {
    await sql(`insert into items (shop, type, name, price, look) select 'student', 'badge', 'B' || n, 1, '⭐' from generate_series(1, 1100) n`);
    const ids = (await adminItems()).map((i) => i.id);
    expect(await changeItems(owner.id, ids, { rarity: 'mythic' })).toBe(1100);
    expect((await sql('select count(*)::int as n from items where price = 10000'))[0].n).toBe(1100);
  });

  test('the log can name people after a change to hundreds of items', async () => {
    const ids = Array.from({ length: 1100 }, () => randomUUID());
    expect(await namesOf([...ids, owner.id])).toEqual({ [owner.id]: owner.fullName });
  });

  test('saving an item that was deleted meanwhile is refused', async () => {
    const id = await make();
    await deleteItems(owner.id, [id]);
    await expect(changeItems(owner.id, [id], { active: false })).rejects.toThrow('That item no longer exists');
    await expect(changeItems(owner.id, [id], { rarity: 'rare' })).rejects.toThrow('That item no longer exists');
  });

  test('buying at the instant of a delete says so, and takes nothing', async () => {
    const id = await make();
    await sql('update items set price = 0, lucky_price = 1 where id = $1', [id]);
    const user = await createUser();
    await sql(`insert into lucky (user_id, role, points) values ($1, 'student', 5)`, [user.id]);
    for (const purchase of [() => buy(user.id, id), () => luckyBuy(user.id, id)]) {
      const deleting = new pg.Client({ connectionString: process.env.DATABASE_URL });
      await deleting.connect();
      await deleting.query('begin');
      await deleting.query('delete from items where id = $1', [id]);
      // the purchase still sees the item, then waits for the delete to finish
      const bought = expect(purchase()).rejects.toThrow('This item is no longer for sale');
      await new Promise((r) => setTimeout(r, 1000));
      await deleting.query('commit');
      await deleting.end();
      await bought;
      await sql(`insert into items (id, shop, type, name, price, lucky_price) values ($1, 'student', 'badge', 'Back', 0, 1)`, [id]);
    }
    expect(await sql('select points from lucky where user_id = $1', [user.id])).toEqual([{ points: 5 }]);
  });

  test('name and look, one item only', async () => {
    const [a, b] = [await make(), await make()];
    await changeItems(owner.id, [a], { name: ' New ', look: '🐙' });
    expect(await row(a)).toMatchObject({ name: 'New', look: '🐙' });
    await expect(changeItems(owner.id, [a], { name: '  ' })).rejects.toThrow('Enter a name (up to 60 characters)');
    await expect(changeItems(owner.id, [a], { name: 'x'.repeat(61) })).rejects.toThrow('Enter a name (up to 60 characters)');
    await expect(changeItems(owner.id, [a, b], { name: 'Same' })).rejects.toThrow('Rename one item at a time');
    await expect(changeItems(owner.id, [a, b], { look: '🐙' })).rejects.toThrow('Rename one item at a time');
  });

  test('lucky price', async () => {
    const id = await make();
    await changeItems(owner.id, [id], { luckyPrice: 50 });
    expect((await row(id)).lucky_price).toBe(50);
    await changeItems(owner.id, [id], { luckyPrice: null });
    expect((await row(id)).lucky_price).toBeNull();
    await expect(changeItems(owner.id, [id], { luckyPrice: 0 })).rejects.toThrow('The lucky-shop price must be a whole number above 0');
  });

  test('owners are counted once each', async () => {
    const [held, free] = [await make(), await make()];
    const user = await createUser();
    await hold(user.id, held);
    await paid(user.id, held);
    const owners = Object.fromEntries((await adminItems()).map((i) => [i.id, i.owners]));
    expect(owners).toEqual({ [held]: 1, [free]: 0 });
  });

  test('a visitor cannot call the functions', async () => {
    const id = await make();
    const calls = [
      anon().rpc('admin_items'),
      anon().rpc('edit_items', { p_actor: owner.id, p_ids: [id], p_patch: { active: false }, p_prices: {} }),
      anon().rpc('delete_items', { p_actor: owner.id, p_ids: [id] }),
    ];
    for (const { error } of await Promise.all(calls)) expect(error?.code).toBe('42501');
  });
});
