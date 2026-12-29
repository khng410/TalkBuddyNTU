import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { balance, createItem, owned, updateItem, type Role } from '@/lib/shop';
import { getWheelConfig, luckyBalance, luckyBuy, spin, updateWheelConfig } from '@/lib/wheel';
import { rpc } from '@/lib/db';
import { addFlag } from '@/lib/flags';
import { createMeeting } from '@/lib/meetings';
import { createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const give = async (userId: string, role: Role, amount: number) => {
  const { error } = await db().from('ledger').insert({ user_id: userId, role, amount, kind: 'correction' });
  if (error) throw error;
};
const only = (rarity: string) => sql(`update settings set odds_normal = $1, odds_rare = $2, odds_epic = 0, odds_legendary = 0, odds_mythic = $3`, [
  rarity === 'normal' ? 100 : 0, rarity === 'rare' ? 100 : 0, rarity === 'mythic' ? 100 : 0,
]);
let admin: Awaited<ReturnType<typeof createUser>>;
const prize = async (rarity: string, over: Record<string, unknown> = {}) =>
  createItem(admin.id, { shop: 'student', type: 'badge', name: `P${Math.random()}`, rarity, look: '⭐', ...over });

describe('lucky wheel spin', () => {
  beforeAll(async () => {
    await resetDb();
  });
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    await sql(`update settings set wheel_on = true, spin_cost = 200, odds_normal = 85, odds_rare = 10, odds_epic = 3, odds_legendary = 1.8, odds_mythic = 0.2,
      dup_normal = 1, dup_rare = 2, dup_epic = 5, dup_legendary = 10, dup_mythic = 20`);
    admin = await createUser({ adminLevel: 'owner' });
  });

  test('pick_rarity uses the cumulative odds', async () => {
    const at = async (roll: number) => (await sql('select public.pick_rarity($1::float8) as r', [roll]))[0].r;
    expect([await at(0), await at(84.99), await at(85), await at(94.99), await at(95)]).toEqual(['normal', 'normal', 'rare', 'rare', 'epic']);
    expect([await at(98), await at(99.79), await at(99.8), await at(99.99)]).toEqual(['legendary', 'legendary', 'mythic', 'mythic']);
  });

  test('a spin takes 200 points, gives the item and 1 lucky point', async () => {
    await only('rare');
    const [user, id] = [await createUser(), await prize('rare')];
    await give(user.id, 'student', 500);
    const r = await spin(user.id, 'student');
    expect(r).toMatchObject({ rarity: 'rare', duplicate: false, lucky_gained: 1, lucky: 1, points: 300 });
    expect(r.item.id).toBe(id);
    expect(await balance(user.id, 'student')).toBe(300);
    expect((await owned(user.id)).map((o) => o.item_id)).toEqual([id]);
  });

  test('the only item again is a duplicate and pays the rarity bonus', async () => {
    await only('rare');
    const [user] = [await createUser(), await prize('rare')];
    await give(user.id, 'student', 1000);
    await spin(user.id, 'student');
    const r = await spin(user.id, 'student');
    expect(r).toMatchObject({ duplicate: true, lucky_gained: 3, lucky: 4 });
    expect(await owned(user.id)).toHaveLength(1);
    expect(await luckyBalance(user.id, 'student')).toBe(4);
    const spent = await sql(`select item_id from ledger where user_id = $1 and kind = 'spend' order by id`, [user.id]);
    expect(spent.map((x) => x.item_id === null)).toEqual([false, true]);
  });

  test('every spin is a duplicate for someone who owns the whole wheel', async () => {
    await only('normal');
    const user = await createUser();
    await prize('normal');
    await give(user.id, 'student', 2000);
    await spin(user.id, 'student');
    for (let i = 0; i < 3; i++) expect((await spin(user.id, 'student')).duplicate).toBe(true);
    expect(await luckyBalance(user.id, 'student')).toBe(1 + 3 * 2);
  });

  test('199 points is refused and nothing changes', async () => {
    await only('rare');
    const [user] = [await createUser(), await prize('rare')];
    await give(user.id, 'student', 199);
    await expect(spin(user.id, 'student')).rejects.toThrow('points');
    expect(await balance(user.id, 'student')).toBe(199);
    expect(await luckyBalance(user.id, 'student')).toBe(0);
    expect(await owned(user.id)).toHaveLength(0);
  });

  test('two simultaneous spins with points for one: one succeeds', async () => {
    await only('rare');
    const [user] = [await createUser(), await prize('rare'), await prize('rare')];
    await give(user.id, 'student', 200);
    const results = await Promise.allSettled([spin(user.id, 'student'), spin(user.id, 'student')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await balance(user.id, 'student')).toBe(0);
    expect(await luckyBalance(user.id, 'student')).toBe(1);
  });

  test('falls back to the next lower rarity that has an item', async () => {
    await only('mythic');
    const [user] = [await createUser(), await prize('rare')];
    await give(user.id, 'student', 200);
    expect(await spin(user.id, 'student')).toMatchObject({ rarity: 'rare' });
  });

  test('nothing at or below the rolled rarity refuses and takes nothing', async () => {
    await only('normal');
    const [user] = [await createUser(), await prize('mythic')];
    await give(user.id, 'student', 200);
    await expect(spin(user.id, 'student')).rejects.toThrow('nothing was taken');
    expect(await balance(user.id, 'student')).toBe(200);
    expect(await luckyBalance(user.id, 'student')).toBe(0);
  });

  test('only active, on-wheel items of the right shop are drawn', async () => {
    await only('normal');
    const user = await createUser({ tutorStatus: 'approved' });
    const ok = await prize('normal');
    const off = await prize('normal');
    const hidden = await prize('normal');
    await prize('normal', { shop: 'tutor' });
    await sql('update items set active = false where id = $1', [off]);
    await sql('update items set on_wheel = false where id = $1', [hidden]);
    await give(user.id, 'student', 2000);
    for (let i = 0; i < 5; i++) expect((await spin(user.id, 'student')).item.id).toBe(ok);
  });

  test('wheel off, closed shop and a non-tutor in the tutor wheel are refused', async () => {
    await only('normal');
    const [user] = [await createUser(), await prize('normal'), await prize('normal', { shop: 'tutor' })];
    await give(user.id, 'student', 1000);
    await give(user.id, 'tutor', 1000);
    await expect(spin(user.id, 'tutor')).rejects.toThrow('tutor');
    await sql('update settings set wheel_on = false');
    await expect(spin(user.id, 'student')).rejects.toThrow('switched off');
    await sql('update settings set wheel_on = true');
    const host = await createUser({ tutorStatus: 'approved' });
    for (let i = 0; i < 3; i++) await addFlag(user.id, 'student', await createMeeting(host.id, meetingInput({ startsAt: inHours(100 + i) })), 'student_no_show');
    await expect(spin(user.id, 'student')).rejects.toThrow('closed');
    expect(await balance(user.id, 'student')).toBe(1000);
  });
});

describe('lucky shop', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    admin = await createUser({ adminLevel: 'owner' });
  });
  const lucky = (userId: string, role: Role, points: number) =>
    sql('insert into lucky (user_id, role, points) values ($1, $2, $3) on conflict (user_id, role) do update set points = $3', [userId, role, points]);
  const luckyItem = async (price: number | null = 50, over: Record<string, unknown> = {}) => {
    const id = await prize('legendary', over);
    await sql('update items set lucky_price = $2 where id = $1', [id, price]);
    return id;
  };

  test('buying takes the lucky price and adds the item, not points', async () => {
    const [user, id] = [await createUser(), await luckyItem()];
    await lucky(user.id, 'student', 60);
    await give(user.id, 'student', 30);
    await luckyBuy(user.id, id);
    expect(await luckyBalance(user.id, 'student')).toBe(10);
    expect(await balance(user.id, 'student')).toBe(30);
    expect((await owned(user.id)).map((o) => o.item_id)).toEqual([id]);
  });

  test('not enough lucky points, no lucky price, already owned, inactive: all refused', async () => {
    const user = await createUser();
    await lucky(user.id, 'student', 49);
    const [dear, plain, off] = [await luckyItem(), await luckyItem(null), await luckyItem()];
    await sql('update items set active = false where id = $1', [off]);
    await expect(luckyBuy(user.id, dear)).rejects.toThrow('lucky points');
    await lucky(user.id, 'student', 500);
    await expect(luckyBuy(user.id, plain)).rejects.toThrow('not in the lucky shop');
    await expect(luckyBuy(user.id, off)).rejects.toThrow('not in the lucky shop');
    await luckyBuy(user.id, dear);
    await expect(luckyBuy(user.id, dear)).rejects.toThrow('already have');
    expect(await luckyBalance(user.id, 'student')).toBe(450);
  });

  test('a closed shop is refused, and a tutor-shop item needs an approved tutor', async () => {
    const [student, tutorItem] = [await createUser(), await luckyItem(50, { shop: 'tutor' })];
    await lucky(student.id, 'tutor', 100);
    await expect(luckyBuy(student.id, tutorItem)).rejects.toThrow('tutor');
    const banned = await createUser();
    const host = await createUser({ tutorStatus: 'approved' });
    const item = await luckyItem();
    await lucky(banned.id, 'student', 100);
    for (let i = 0; i < 3; i++) await addFlag(banned.id, 'student', await createMeeting(host.id, meetingInput({ startsAt: inHours(100 + i) })), 'student_no_show');
    await expect(luckyBuy(banned.id, item)).rejects.toThrow('closed');
  });

  test('two simultaneous buys with lucky points for one: one succeeds', async () => {
    const [user, a, b] = [await createUser(), await luckyItem(), await luckyItem()];
    await lucky(user.id, 'student', 50);
    const results = await Promise.allSettled([luckyBuy(user.id, a), luckyBuy(user.id, b)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await luckyBalance(user.id, 'student')).toBe(0);
  });

  test('an item can be in the lucky shop without being on the wheel', async () => {
    await sql('update settings set odds_normal = 0, odds_rare = 0, odds_epic = 0, odds_legendary = 0, odds_mythic = 100, wheel_on = true');
    const [user, id] = [await createUser(), await luckyItem()];
    await sql('update items set on_wheel = false where id = $1', [id]);
    await lucky(user.id, 'student', 50);
    await give(user.id, 'student', 200);
    await expect(spin(user.id, 'student')).rejects.toThrow('nothing was taken');
    await luckyBuy(user.id, id);
    expect(await owned(user.id)).toHaveLength(1);
  });
});

describe('wheel admin', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    await sql('truncate public.audit');
    await sql(`update settings set wheel_on = true, spin_cost = 200, odds_normal = 85, odds_rare = 10, odds_epic = 3, odds_legendary = 1.8, odds_mythic = 0.2`);
  });
  const config = async () => ({ ...(await getWheelConfig()) });

  test('an owner changes the settings and the change is audited as owner-only', async () => {
    const owner = await createUser({ adminLevel: 'owner' });
    const c = await config();
    await updateWheelConfig(owner.id, { ...c, on: false, cost: 150, odds: { ...c.odds, normal: 84, rare: 11 } });
    expect(await getWheelConfig()).toMatchObject({ on: false, cost: 150, odds: { normal: 84, rare: 11, legendary: 1.8, mythic: 0.2 } });
    const rows = await sql(`select owner_only from audit where action = 'wheel.settings'`);
    expect(rows).toEqual([{ owner_only: true }]);
  });

  test('a moderator or a plain user cannot change them', async () => {
    const c = await config();
    await expect(updateWheelConfig((await createUser({ adminLevel: 'moderator' })).id, c)).rejects.toThrow('owner');
    await expect(updateWheelConfig((await createUser()).id, c)).rejects.toThrow('admin');
  });

  test('odds totalling 99 are refused by the database even when the TypeScript check is skipped', async () => {
    const owner = await createUser({ adminLevel: 'owner' });
    const c = await config();
    await expect(rpc('update_wheel_settings', { p_actor: owner.id, p_config: { ...c, odds: { ...c.odds, normal: 84 } } })).rejects.toThrow('100');
    expect((await getWheelConfig()).odds.normal).toBe(85);
    await expect(updateWheelConfig(owner.id, { ...c, odds: { ...c.odds, normal: 84 } })).rejects.toThrow('100');
  });

  test('update_item stores on_wheel and the lucky price, refuses 0, and logs the change', async () => {
    const owner = await createUser({ adminLevel: 'owner' });
    admin = owner;
    const id = await prize('legendary');
    await updateItem(owner.id, id, { rarity: 'legendary', active: true, onWheel: false, luckyPrice: 50 });
    expect(await sql('select on_wheel, lucky_price from items where id = $1', [id])).toEqual([{ on_wheel: false, lucky_price: 50 }]);
    await expect(updateItem(owner.id, id, { rarity: 'legendary', active: true, onWheel: true, luckyPrice: 0 })).rejects.toThrow('above 0');
    await updateItem(owner.id, id, { rarity: 'legendary', active: true, onWheel: true, luckyPrice: null });
    expect(await sql('select lucky_price from items where id = $1', [id])).toEqual([{ lucky_price: null }]);
    expect((await sql(`select 1 from audit where action = 'item.change'`)).length).toBe(2);
  });
});
