import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { addFlag, bannedUntil, listFlags, removeFlag } from '@/lib/flags';
import { book, createMeeting } from '@/lib/meetings';
import { balance, buy, createItem, equip, looksFor } from '@/lib/shop';
import { createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const admin = () => createUser({ adminLevel: 'owner' });
const tutor = () => createUser({ tutorStatus: 'approved' });
const meeting = async () => createMeeting((await tutor()).id, meetingInput({ startsAt: inHours(100) }));
const flag = async (userId: string, role: 'student' | 'tutor', times: number) => {
  for (let i = 0; i < times; i++) await addFlag(userId, role, await meeting(), 'late_cancel');
};
const at = (userId: string, iso: string) =>
  sql(`update flags set created_at = $2 where id = (select id from flags where user_id = $1 and created_at > '2030-01-01' limit 1)`, [userId, iso]);
/** Three flags at fixed times. */
const flaggedAt = async (userId: string, times: string[]) => {
  for (const time of times) {
    await addFlag(userId, 'student', await meeting(), 'student_no_show');
    await sql(`update flags set created_at = '2031-01-01' where user_id = $1 and created_at = (select max(created_at) from flags where user_id = $1)`, [userId]);
    await at(userId, time);
  }
};
const give = (userId: string, role: 'student' | 'tutor') =>
  db().from('ledger').insert({ user_id: userId, role, amount: 100, kind: 'correction' });
// a normal item's price is random, so these tests fix it at 50
const item = async (over: Record<string, unknown> = {}) => {
  const id = await createItem((await admin()).id, { shop: 'student', type: 'badge', name: 'Star', rarity: 'normal', look: '⭐', ...over });
  await sql(`update items set price = 50 where id = $1 and rarity = 'normal'`, [id]);
  return id;
};

describe('flags and shop bans', () => {
  beforeAll(resetDb);

  test('two flags change nothing, the third bans for 30 days', async () => {
    const user = await createUser();
    await flag(user.id, 'student', 2);
    expect(await bannedUntil(user.id, 'student')).toBeNull();
    await flag(user.id, 'student', 1);
    expect(Math.round(((await bannedUntil(user.id, 'student'))!.getTime() - Date.now()) / 86_400_000)).toBe(30);
  });

  test('flags split over two months do not ban, using Vietnam time', async () => {
    const user = await createUser();
    // 23:59 on 30 November and 00:00 on 1 December in Vietnam
    await flaggedAt(user.id, ['2026-11-30T16:58:00Z', '2026-11-30T16:59:00Z', '2026-11-30T17:00:00Z']);
    expect(await bannedUntil(user.id, 'student')).toBeNull();
  });

  test('a ban counts from the third flag', async () => {
    const user = await createUser();
    await flaggedAt(user.id, ['2026-12-01T00:00:00Z', '2026-12-02T00:00:00Z', '2026-12-03T00:00:00Z']);
    expect((await bannedUntil(user.id, 'student'))!.toISOString()).toBe('2027-01-02T00:00:00.000Z');
  });

  test('the same meeting flags a person once', async () => {
    const [user, id] = [await createUser(), await meeting()];
    await addFlag(user.id, 'student', id, 'student_no_show');
    await addFlag(user.id, 'student', id, 'student_no_show');
    expect((await db().from('flags').select('id').eq('user_id', user.id)).data).toHaveLength(1);
  });

  test('removing a flag lifts the ban, and only another admin can remove it', async () => {
    const [user, boss] = [await createUser(), await admin()];
    await flag(user.id, 'student', 3);
    const [first] = await listFlags(boss.id);
    await expect(removeFlag(user.id, first.id)).rejects.toThrow('admin');
    const mine = (await listFlags(boss.id)).find((f) => f.user_id === user.id)!;
    await removeFlag(boss.id, mine.id);
    expect(await bannedUntil(user.id, 'student')).toBeNull();
    await addFlag(boss.id, 'tutor', await meeting(), 'late_cancel');
    const own = (await listFlags(boss.id)).find((f) => f.user_id === boss.id)!;
    await expect(removeFlag(boss.id, own.id)).rejects.toThrow('yourself');
  });

  test('a banned tutor cannot use the tutor shop but can use the student shop', async () => {
    const user = await tutor();
    const [forTutor, forStudent] = [await item({ shop: 'tutor' }), await item()];
    await give(user.id, 'tutor');
    await give(user.id, 'student');
    await flag(user.id, 'tutor', 3);
    await expect(buy(user.id, forTutor)).rejects.toThrow('closed');
    await buy(user.id, forStudent);
    expect(await balance(user.id, 'tutor')).toBe(100);
  });

  test('a banned student loses priority booking and shop looks', async () => {
    const user = await createUser();
    const [badge, pass] = [await item(), await item({ type: 'priority_booking', look: '' })];
    await give(user.id, 'student');
    await buy(user.id, badge);
    await buy(user.id, pass);
    await equip(user.id, badge);
    expect((await looksFor([user.id]))[user.id]).toEqual({ badge: '⭐' });
    await flag(user.id, 'student', 3);
    expect((await looksFor([user.id]))[user.id]).toBeUndefined();
    await expect(book(user.id, await meeting())).rejects.toThrow('priority');
  });
});
