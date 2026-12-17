import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { addFlag, shopClosed } from '@/lib/flags';
import { createMeeting } from '@/lib/meetings';
import { balance, buy, createItem, owned, shopState } from '@/lib/shop';
import { createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const give = async (userId: string, role: 'student' | 'tutor', amount: number) => {
  const { error } = await db().from('ledger').insert({ user_id: userId, role, amount, kind: 'correction' });
  if (error) throw error;
};

describe('the shop state in one call', () => {
  beforeAll(resetDb);

  test('says the same as the three separate reads: owned items, points and closed, for both shops', async () => {
    const [user, admin, tutor] = [await createUser(), await createUser({ adminLevel: 'owner' }), await createUser({ tutorStatus: 'approved' })];
    const id = await createItem(admin.id, { shop: 'student', type: 'badge', name: 'Star', rarity: 'normal', look: '⭐' });
    await sql(`update items set price = 50 where id = $1`, [id]);
    await give(user.id, 'student', 120);
    await give(user.id, 'tutor', 30);
    await buy(user.id, id);
    for (let i = 0; i < 3; i++) await addFlag(user.id, 'student', await createMeeting(tutor.id, meetingInput({ startsAt: inHours(100 + i) })), 'late_cancel');

    const state = await shopState(user.id);
    expect(state).toEqual({
      owned: await owned(user.id),
      student: { points: await balance(user.id, 'student'), closed: await shopClosed(user.id, 'student') },
      tutor: { points: await balance(user.id, 'tutor'), closed: await shopClosed(user.id, 'tutor') },
    });
    // guard against comparing two empty answers
    expect(state.owned).toHaveLength(1);
    expect(state.student).toEqual({ points: 70, closed: true });
    expect(state.tutor).toEqual({ points: 30, closed: false });
  });

  test('is empty and open for someone with nothing', async () => {
    const user = await createUser();
    expect(await shopState(user.id)).toEqual({ owned: [], student: { points: 0, closed: false }, tutor: { points: 0, closed: false } });
  });
});
