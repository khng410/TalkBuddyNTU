import { beforeAll, describe, expect, test } from 'vitest';
import { createItem, listItems } from '@/lib/shop';
import { addFlag } from '@/lib/flags';
import { createMeeting } from '@/lib/meetings';
import { wheelState } from '@/lib/wheel';
import { createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const active = async () => (await listItems()).filter((i) => i.active);

describe('wheelState', () => {
  beforeAll(resetDb);

  test('a student has one wheel, an approved tutor has two', async () => {
    const [student, tutor] = [await createUser(), await createUser({ tutorStatus: 'approved' })];
    expect((await wheelState(student.id, false, await active())).roles.map((r) => r.role)).toEqual(['student']);
    expect((await wheelState(tutor.id, true, await active())).roles.map((r) => r.role)).toEqual(['student', 'tutor']);
  });

  test('the lucky shop lists items with a lucky price that the person does not own, cheapest first', async () => {
    const boss = await createUser({ adminLevel: 'owner' });
    const user = await createUser();
    const make = async (name: string, lucky: number | null) => {
      const id = await createItem(boss.id, { shop: 'student', type: 'badge', name, rarity: 'legendary', look: '⭐' });
      await sql('update items set lucky_price = $2 where id = $1', [id, lucky]);
      return id;
    };
    const [dear, cheap, , mine] = [await make('dear', 100), await make('cheap', 50), await make('plain', null), await make('mine', 70)];
    await sql('insert into inventory (user_id, item_id) values ($1, $2)', [user.id, mine]);
    const state = await wheelState(user.id, false, await active());
    expect(state.luckyItems.map((i) => i.id)).toEqual([cheap, dear]);
    expect(state.config.cost).toBe(200);
  });

  test('a banned role shows as closed', async () => {
    const host = await createUser({ tutorStatus: 'approved' });
    const user = await createUser();
    for (let i = 0; i < 3; i++) await addFlag(user.id, 'student', await createMeeting(host.id, meetingInput({ startsAt: inHours(100 + i) })), 'student_no_show');
    expect((await wheelState(user.id, false, await active())).roles[0]).toMatchObject({ role: 'student', closed: true });
  });
});
