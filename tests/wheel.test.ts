import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { balance, createItem, owned, type Role } from '@/lib/shop';
import { luckyBalance, spin } from '@/lib/wheel';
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
    for (let i = 0; i < 3; i++) await addFlag(user.id, 'student', await createMeeting(host.id, meetingInput({ startsAt: inHours(100) })), 'student_no_show');
    await expect(spin(user.id, 'student')).rejects.toThrow('closed');
    expect(await balance(user.id, 'student')).toBe(1000);
  });
});
