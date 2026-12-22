import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { addFlag } from '@/lib/flags';
import { createMeeting } from '@/lib/meetings';
import { buy, changeItems, createItem } from '@/lib/shop';
import { checkIn } from '@/lib/streak';
import { luckyBuy, spin } from '@/lib/wheel';
import { createUser, inHours, meetingInput, resetDb, sql } from './helpers';

type User = Awaited<ReturnType<typeof createUser>>;
let owner: User;
let user: User;

const make = async (shop = 'student') => createItem(owner.id, { shop, type: 'badge', name: `G${Math.random()}`, rarity: 'normal', look: '⭐' });
const gift = async (shop = 'student') => {
  const id = await make(shop);
  await changeItems(owner.id, [id], { gift: true });
  return id;
};
/** Puts the person `days` into a streak whose last day was `ago` Vietnam days back. */
const at = (days: number, ago: number, who = user) =>
  sql(`update profiles set streak = $2, streak_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date - $3::int where id = $1`, [who.id, days, ago]);
const streak = async (who = user) => (await sql('select streak from profiles where id = $1', [who.id]))[0].streak;
const held = async (who = user) => (await sql('select item_id from inventory where user_id = $1', [who.id])).map((r) => r.item_id);

describe('30-day gift', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    owner = await createUser({ adminLevel: 'owner' });
    user = await createUser();
  });

  test('a day counts once', async () => {
    expect(await checkIn(user.id)).toEqual({ counted: true, gift: null });
    expect(await checkIn(user.id)).toEqual({ counted: false, gift: null });
    expect(await streak()).toBe(1);
  });

  test('yesterday adds one, a gap starts again', async () => {
    await at(5, 1);
    await checkIn(user.id);
    expect(await streak()).toBe(6);
    await at(6, 2);
    await checkIn(user.id);
    expect(await streak()).toBe(1);
  });

  test('day 30 gives one gift not yet owned, and the count starts again', async () => {
    const [first, second] = [await gift(), await gift()];
    await sql('insert into inventory (user_id, item_id) values ($1, $2)', [user.id, first]);
    await at(29, 1);
    expect((await checkIn(user.id)).gift?.id).toBe(second);
    expect(await held()).toHaveLength(2);
    expect(await streak()).toBe(0);
    expect(await sql(`select 1 from audit where action = 'gift.streak'`)).not.toHaveLength(0);
  });

  test('two tabs at once count one day and give one gift', async () => {
    await gift();
    await gift();
    await at(29, 1);
    const both = await Promise.all([checkIn(user.id), checkIn(user.id)]);
    expect(both.filter((r) => r.gift)).toHaveLength(1);
    expect(await held()).toHaveLength(1);
  });

  test('with no gift ready it waits, even through missed days', async () => {
    await at(29, 1);
    expect((await checkIn(user.id)).gift).toBeNull();
    expect(await streak()).toBe(30);
    await at(30, 20);
    const id = await gift();
    expect((await checkIn(user.id)).gift?.id).toBe(id);
  });

  test('tutor gifts are for approved tutors, and a closed shop is skipped', async () => {
    const tutorGift = await gift('tutor');
    await at(29, 1);
    expect((await checkIn(user.id)).gift).toBeNull();

    const tutor = await createUser({ tutorStatus: 'approved' });
    const closed = await createUser({ tutorStatus: 'approved' });
    const host = await createUser({ tutorStatus: 'approved' });
    for (let i = 0; i < 3; i++) await addFlag(closed.id, 'tutor', await createMeeting(host.id, meetingInput({ startsAt: inHours(100 + i * 2) })), 'late_cancel');
    await at(29, 1, tutor);
    await at(29, 1, closed);
    expect((await checkIn(tutor.id)).gift?.id).toBe(tutorGift);
    expect((await checkIn(closed.id)).gift).toBeNull();
  });

  test('a gift cannot be bought, won or shown', async () => {
    const id = await gift();
    await changeItems(owner.id, [id], { onWheel: true, luckyPrice: 1 });
    await expect(buy(user.id, id)).rejects.toThrow('not for sale');
    await expect(luckyBuy(user.id, id)).rejects.toThrow('not in the lucky shop');
    await sql(`insert into ledger (user_id, role, amount, kind) values ($1, 'student', 1000, 'correction')`, [user.id]);
    await expect(spin(user.id, 'student')).rejects.toThrow();
    expect(await held()).toEqual([]);
    const plain = await make();
    await changeItems(owner.id, [plain], { active: false });
    await expect(changeItems(owner.id, [plain, id], { active: true })).rejects.toThrow('stays out of the shop');
    expect((await sql('select active from items where id = $1', [plain]))[0].active).toBe(false);
    await changeItems(owner.id, [id], { gift: false, active: true });
    expect((await sql('select active, gift from items where id = $1', [id]))[0]).toEqual({ active: true, gift: false });
  });

  test('priority booking cannot be a gift', async () => {
    const id = await createItem(owner.id, { shop: 'student', type: 'priority_booking', name: 'Early', rarity: 'normal', look: '' });
    await expect(changeItems(owner.id, [id], { gift: true })).rejects.toThrow('cannot be a 30-day gift');
  });
});
