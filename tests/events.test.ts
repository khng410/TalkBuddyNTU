import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { allEvents, comingEvents, deleteEvent, saveEvent } from '@/lib/events';
import { dayVN } from '@/lib/time';
import { createUser, resetDb, sql } from './helpers';

const day = (n: number) => dayVN(new Date(Date.now() + n * 86_400_000));
const input = (title: string, from = 0, to = 1) => ({ title, body: 'Come along', startsOn: day(from), endsOn: day(to) });
let owner: Awaited<ReturnType<typeof createUser>>;

describe('events', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.events');
    owner = await createUser({ adminLevel: 'owner' });
  });

  test('current and coming events, soonest first; ended ones are hidden', async () => {
    await saveEvent(owner.id, input('later', 5, 6));
    await saveEvent(owner.id, input('ended', -3, -1));
    await saveEvent(owner.id, input('last day', -3, 0));
    await saveEvent(owner.id, input('first day', 0, 0));
    expect((await comingEvents()).map((e) => e.title)).toEqual(['last day', 'first day', 'later']);
    expect(await allEvents()).toHaveLength(4);
  });

  test('an owner changes and deletes, and both are logged', async () => {
    await saveEvent(owner.id, input('  Speaking week  '));
    const [made] = await allEvents();
    expect(made.title).toBe('Speaking week');
    await saveEvent(owner.id, input('Speaking month'), made.id);
    expect((await allEvents()).map((e) => e.title)).toEqual(['Speaking month']);
    await deleteEvent(owner.id, made.id);
    expect(await allEvents()).toEqual([]);
    const actions = (await sql("select action from audit where action like 'event.%' and actor_id = $1 order by id", [owner.id])).map((r) => r.action);
    expect(actions).toEqual(['event.add', 'event.change', 'event.delete']);
  });

  test('bad titles, texts and dates are refused', async () => {
    for (const bad of [input('  '), input('x'.repeat(121)), { ...input('t'), body: '' }, { ...input('t'), body: 'x'.repeat(2001) }, input('t', 2, 1), { ...input('t'), startsOn: '' }, { ...input('t'), endsOn: '2027-02-30' }])
      await expect(saveEvent(owner.id, bad)).rejects.toMatchObject({ name: expect.any(String), message: expect.stringMatching(/title|text|day/i) });
    expect(await allEvents()).toEqual([]);
  });

  test('only an owner may write', async () => {
    await saveEvent(owner.id, input('kept'));
    const [kept] = await allEvents();
    for (const other of [await createUser(), await createUser({ adminLevel: 'moderator' })]) {
      await expect(saveEvent(other.id, input('mine'))).rejects.toThrow('Only an owner');
      await expect(deleteEvent(other.id, kept.id)).rejects.toThrow('Only an owner');
    }
    expect((await allEvents()).map((e) => e.title)).toEqual(['kept']);
  });
});
