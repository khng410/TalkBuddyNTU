import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { createMeeting } from '@/lib/meetings';
import { balance, buy, createItem, equip, listItems, looksFor, owned, takeOff, updateItem, updateSettings } from '@/lib/shop';
import { createUser, inHours, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const give = async (userId: string, role: 'student' | 'tutor', amount: number) => {
  const { error } = await db().from('ledger').insert({ user_id: userId, role, amount, kind: 'correction' });
  if (error) throw error;
};
const admin = () => createUser({ adminLevel: 'owner' });
// a normal item's price is random, so these tests fix it at 50
const item = async (over: Record<string, unknown> = {}) => {
  const id = await createItem((await admin()).id, { shop: 'student', type: 'badge', name: 'Star', rarity: 'normal', look: '⭐', ...over });
  await sql(`update items set price = 50 where id = $1 and rarity = 'normal'`, [id]);
  return id;
};

describe('shops', () => {
  beforeAll(resetDb);

  test('buy deducts the price and adds the item', async () => {
    const [user, id] = [await createUser(), await item()];
    await give(user.id, 'student', 75);
    await buy(user.id, id);
    expect(await balance(user.id, 'student')).toBe(25);
    expect((await owned(user.id)).map((o) => o.item_id)).toEqual([id]);
  });

  test('not enough points is rejected', async () => {
    const [user, id] = [await createUser(), await item()];
    await give(user.id, 'student', 49);
    await expect(buy(user.id, id)).rejects.toThrow('points');
    expect(await owned(user.id)).toHaveLength(0);
  });

  test('two simultaneous buys with points for one: one succeeds', async () => {
    const [user, a, b] = [await createUser(), await item(), await item({ name: 'Moon' })];
    await give(user.id, 'student', 50);
    const results = await Promise.allSettled([buy(user.id, a), buy(user.id, b)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await balance(user.id, 'student')).toBe(0);
  });

  test('student points cannot buy in the tutor shop, and non-tutors cannot use it', async () => {
    const id = await item({ shop: 'tutor' });
    const tutor = await createUser({ tutorStatus: 'approved' });
    await give(tutor.id, 'student', 50);
    await expect(buy(tutor.id, id)).rejects.toThrow('points');
    const student = await createUser();
    await give(student.id, 'tutor', 50);
    await expect(buy(student.id, id)).rejects.toThrow('tutors');
  });

  test('an item already owned or switched off is rejected', async () => {
    const [user, boss, id] = [await createUser(), await admin(), await item()];
    await give(user.id, 'student', 100);
    await buy(user.id, id);
    await expect(buy(user.id, id)).rejects.toThrow('already');
    const off = await item({ name: 'Gone' });
    await updateItem(boss.id, off, { rarity: 'normal', active: false, onWheel: true, luckyPrice: null });
    await expect(buy(user.id, off)).rejects.toThrow('not for sale');
  });

  test('only an admin manages items and settings, and future-phase types cannot be created', async () => {
    const [user, boss] = [await createUser(), await admin()];
    await expect(createItem(user.id, { shop: 'student', type: 'badge', name: 'x', rarity: 'normal', look: '' })).rejects.toThrow('admin');
    await expect(updateSettings(user.id, { studentPoints: 99, tutorPoints: 99, dailyCap: 99 })).rejects.toThrow('admin');
    await expect(item({ type: 'study_benefit' })).rejects.toThrow('yet');
    await expect(item({ type: 'priority_booking', shop: 'tutor' })).rejects.toThrow('student shop');
    await expect(item({ rarity: 'shiny' })).rejects.toThrow('rare');
    await expect(updateSettings(boss.id, { studentPoints: -1, tutorPoints: 20, dailyCap: 2 })).rejects.toThrow('whole');
  });

  test('only one thing of each kind is worn: wearing another takes the first off', async () => {
    const user = await createUser();
    const [a, b, hat] = [await item({ look: '🌙' }), await item({ look: '🔥' }), await item({ type: 'hat', look: '🎩' })];
    await give(user.id, 'student', 150);
    await buy(user.id, a);
    await expect(equip(user.id, b)).rejects.toThrow('own');
    await buy(user.id, b);
    await buy(user.id, hat);
    await equip(user.id, a);
    await equip(user.id, hat);
    expect((await looksFor([user.id]))[user.id]).toEqual({ badge: '🌙', hat: '🎩' });
    await equip(user.id, b);
    expect((await looksFor([user.id]))[user.id]).toEqual({ badge: '🔥', hat: '🎩' });
    await takeOff(user.id, hat);
    expect((await looksFor([user.id]))[user.id]).toEqual({ badge: '🔥' });
  });

  test('an alumnus carries the tag, others do not', async () => {
    const [graduate, student] = [await createUser(), await createUser()];
    await sql(`update profiles set alumni = true where id = $1`, [graduate.id]);
    const looks = await looksFor([graduate.id, student.id]);
    expect(looks[graduate.id]).toEqual({ alumni: true });
    expect(looks[student.id]).toBeUndefined();
  });

  test('the price is picked from the rarity range, and a rarity change picks a new one', async () => {
    const boss = await admin();
    const made: string[] = [];
    for (const rarity of ['normal', 'rare', 'epic', 'legendary', 'mythic']) made.push(await item({ rarity, name: `R-${rarity}` }));
    const prices = (await listItems()).filter((i) => made.includes(i.id)).map((i) => i.price);
    const within = (price: number, low: number, high: number) => price >= low && price <= high;
    expect(within(prices[0], 0, 100) && within(prices[1], 400, 500) && within(prices[2], 900, 1000)).toBe(true);
    expect(prices.slice(3).sort()).toEqual([10000, 5000].sort());
    await updateItem(boss.id, made[0], { rarity: 'legendary', active: true, onWheel: true, luckyPrice: null });
    expect((await listItems()).find((i) => i.id === made[0])).toMatchObject({ rarity: 'legendary', price: 5000 });
  });
});

describe('priority booking', () => {
  beforeAll(resetDb);
  const meeting = async (startsInHours = 100) =>
    createMeeting((await createUser({ tutorStatus: 'approved' })).id, meetingInput({ startsAt: inHours(startsInHours) }));

  test('with no priority item on sale, anyone signs up at once', async () => {
    await expect(bookAndConfirm((await createUser()).id, await meeting())).resolves.toBeUndefined();
  });

  test('holders get the first 24 hours', async () => {
    const pass = await item({ type: 'priority_booking', look: '' });
    const [holder, other, id] = [await createUser(), await createUser(), await meeting()];
    await give(holder.id, 'student', 50);
    await buy(holder.id, pass);
    await expect(bookAndConfirm(other.id, id)).rejects.toThrow('priority');
    await expect(bookAndConfirm(holder.id, id)).resolves.toBeUndefined();
    await sql(`update meetings set created_at = now() - interval '25 hours' where id = $1`, [id]);
    await expect(bookAndConfirm(other.id, id)).resolves.toBeUndefined();
  });

  test('a hidden perk still works for the people who bought it', async () => {
    await sql(`update items set active = false where type = 'priority_booking'`);
    const [holder] = await sql(`select v.user_id from inventory v join items i on i.id = v.item_id where i.type = 'priority_booking'`);
    const id = await meeting(200);
    await expect(bookAndConfirm((await createUser()).id, id)).rejects.toThrow('priority');
    await expect(bookAndConfirm(holder.user_id, id)).resolves.toBeUndefined();
  });

  test('a hidden perk whose only owner cannot use it holds no one back', async () => {
    const [{ user_id }] = await sql(`select v.user_id from inventory v join items i on i.id = v.item_id where i.type = 'priority_booking'`);
    for (let n = 0; n < 3; n++) await sql(`select add_flag($1, 'student', $2, 'tutor_late')`, [user_id, await meeting(200)]);
    await expect(bookAndConfirm((await createUser()).id, await meeting(200))).resolves.toBeUndefined();
  });

  test('a hidden perk that nobody bought holds no one back', async () => {
    await sql(`delete from inventory using items where items.id = inventory.item_id and items.type = 'priority_booking'`);
    await expect(bookAndConfirm((await createUser()).id, await meeting(200))).resolves.toBeUndefined();
  });

  test('a meeting announced at short notice opens to everyone halfway to its start', async () => {
    const id = await meeting(10);
    await sql(`update meetings set created_at = now() - interval '11 hours' where id = $1`, [id]);
    await expect(bookAndConfirm((await createUser()).id, id)).resolves.toBeUndefined();
  });
});
