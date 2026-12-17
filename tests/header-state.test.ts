import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { myWarnings } from '@/lib/integrity';
import { buy, createItem, equip, headerState, looksFor } from '@/lib/shop';
import { createUser, resetDb, sql } from './helpers';

/** warnings need a meeting and a report; the header only counts rows, so skip those links for this one statement */
const warn = (userId: string, removed = false) =>
  sql(`do $$ begin set local session_replication_role = replica;
    insert into warnings (user_id, meeting_id, report_id, reason, issued_by, removed_at)
    values ('${userId}', gen_random_uuid(), gen_random_uuid(), 'x', gen_random_uuid(), ${removed ? 'now()' : 'null'}); end $$`);

async function wearing(userId: string, type: 'hat' | 'badge') {
  const admin = await createUser({ adminLevel: 'owner' });
  const id = await createItem(admin.id, { shop: 'student', type, name: type, rarity: 'normal', look: type === 'hat' ? '🎩' : '⭐' });
  await sql('update items set price = 10 where id = $1', [id]);
  await db().from('ledger').insert({ user_id: userId, role: 'student', amount: 100, kind: 'correction' });
  await buy(userId, id);
  await equip(userId, id);
}

describe('the header state in one call', () => {
  beforeAll(resetDb);

  test('a person with nothing: no warnings, nothing worn', async () => {
    const user = await createUser();
    expect(await headerState(user.id)).toEqual({ warnings: false, look: {} });
  });

  test('says the same as myWarnings and looksFor: worn items, photo, alumnus, and a removed warning still counts', async () => {
    const user = await createUser();
    await wearing(user.id, 'hat');
    await wearing(user.id, 'badge');
    await sql(`insert into profile_photos (user_id, image, in_use) values ($1, 'data', true)`, [user.id]);
    await sql('update profiles set alumni = true where id = $1', [user.id]);
    await warn(user.id, true);

    const state = await headerState(user.id);
    expect(state.look).toEqual((await looksFor([user.id]))[user.id]);
    expect(state.warnings).toBe((await myWarnings(user.id)).length > 0);
    // guard against comparing two empty answers
    expect(state).toMatchObject({ warnings: true, look: { hat: '🎩', badge: '⭐', alumni: true } });
    expect(state.look.photo).toMatch(/^\/api\/photo\//);
  });

  test('nothing worn from a closed shop shows (two live warnings close it), as in looksFor', async () => {
    const user = await createUser();
    await wearing(user.id, 'hat');
    await warn(user.id);
    await warn(user.id);
    const state = await headerState(user.id);
    expect(state.look).toEqual((await looksFor([user.id]))[user.id] ?? {});
    expect(state.look.hat).toBeUndefined();
  });
});
