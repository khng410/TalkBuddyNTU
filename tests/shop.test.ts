import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { createMeeting } from '@/lib/meetings';
import { balance, buy, createItem, equip, looksFor, owned, updateItem, updateSettings } from '@/lib/shop';
import { createUser, inHours, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const give = async (userId: string, role: 'student' | 'tutor', amount: number) => {
  const { error } = await db().from('ledger').insert({ user_id: userId, role, amount, kind: 'correction' });
  if (error) throw error;
};
const admin = () => createUser({ adminLevel: 'owner' });
const item = async (over: Record<string, unknown> = {}) =>
  createItem((await admin()).id, { shop: 'student', type: 'badge', name: 'Star', price: 10, look: '⭐', ...over });

describe('shops', () => {
  beforeAll(resetDb);

  test('buy deducts the price and adds the item', async () => {
    const [user, id] = [await createUser(), await item()];
    await give(user.id, 'student', 25);
    await buy(user.id, id);
    expect(await balance(user.id, 'student')).toBe(15);
    expect((await owned(user.id)).map((o) => o.item_id)).toEqual([id]);
  });

  test('not enough points is rejected', async () => {
    const [user, id] = [await createUser(), await item()];
    await give(user.id, 'student', 9);
    await expect(buy(user.id, id)).rejects.toThrow('points');
    expect(await owned(user.id)).toHaveLength(0);
  });

  test('two simultaneous buys with points for one: one succeeds', async () => {
    const [user, a, b] = [await createUser(), await item(), await item({ name: 'Moon' })];
    await give(user.id, 'student', 10);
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
    await updateItem(boss.id, off, { price: 10, active: false });
    await expect(buy(user.id, off)).rejects.toThrow('not for sale');
  });

  test('only an admin manages items and settings, and future-phase types cannot be created', async () => {
    const [user, boss] = [await createUser(), await admin()];
    await expect(createItem(user.id, { shop: 'student', type: 'badge', name: 'x', price: 1, look: '' })).rejects.toThrow('admin');
    await expect(updateSettings(user.id, { studentPoints: 99, tutorPoints: 99, dailyCap: 99 })).rejects.toThrow('admin');
    await expect(item({ type: 'study_benefit' })).rejects.toThrow('yet');
    await expect(item({ type: 'priority_booking', shop: 'tutor' })).rejects.toThrow('student shop');
    await expect(item({ price: -1 })).rejects.toThrow('price');
    await expect(updateSettings(boss.id, { studentPoints: -1, tutorPoints: 20, dailyCap: 2 })).rejects.toThrow('whole');
  });

  test('only one item of each kind is worn, and only an owned one', async () => {
    const user = await createUser();
    const [a, b] = [await item({ look: '🌙' }), await item({ look: '🔥' })];
    await give(user.id, 'student', 20);
    await buy(user.id, a);
    await expect(equip(user.id, b)).rejects.toThrow('own');
    await buy(user.id, b);
    await equip(user.id, a);
    await equip(user.id, b);
    expect((await looksFor([user.id]))[user.id]).toEqual({ badge: '🔥' });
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
    await give(holder.id, 'student', 10);
    await buy(holder.id, pass);
    await expect(bookAndConfirm(other.id, id)).rejects.toThrow('priority');
    await expect(bookAndConfirm(holder.id, id)).resolves.toBeUndefined();
    await sql(`update meetings set created_at = now() - interval '25 hours' where id = $1`, [id]);
    await expect(bookAndConfirm(other.id, id)).resolves.toBeUndefined();
  });

  test('a meeting announced at short notice opens to everyone halfway to its start', async () => {
    const id = await meeting(10);
    await sql(`update meetings set created_at = now() - interval '11 hours' where id = $1`, [id]);
    await expect(bookAndConfirm((await createUser()).id, id)).resolves.toBeUndefined();
  });
});
