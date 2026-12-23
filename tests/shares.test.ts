import sharp from 'sharp';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { deleteShare, publicShare, setShare, sharesOf, shareWin } from '@/lib/shares';
import { savePhoto, savePicture } from '@/lib/photo';
import { createItem } from '@/lib/shop';
import { headline, winPicture } from '@/lib/win-picture';
import { createUser, resetDb, sql } from './helpers';

type User = Awaited<ReturnType<typeof createUser>>;
let owner: User;
let user: User;

const make = (look = '🐬') => createItem(owner.id, { shop: 'student', type: 'avatar', name: 'Golden Dolphin', rarity: 'legendary', look });
/** The log line a win leaves behind. */
const log = (action: string, item: string, more = {}, who = user) =>
  sql('select public.log_event($1, $2, $1, null, null, $3)', [who.id, action, JSON.stringify({ item, ...more })]);
const spun = (item: string, rarity = 'legendary', duplicate = false) => log('wheel.spin', item, { rarity, duplicate });
const picture = () => sharp({ create: { width: 20, height: 20, channels: 3, background: '#c63' } }).png().toBuffer();

describe('sharing a win', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    owner = await createUser({ adminLevel: 'owner' });
    user = await createUser({ fullName: 'Nguyễn Thị Phượng' });
  });

  test('each kind of win can be shared, and says what it was for', async () => {
    for (const [action, win] of [['wheel.spin', 'wheel'], ['gift.challenge', 'challenge'], ['gift.streak', 'streak']]) {
      const item = await make();
      await log(action, item, { rarity: 'epic', duplicate: false });
      const share = await shareWin(user.id, item);
      expect(share).toMatchObject({ showName: false, showAvatar: false });
      expect((await publicShare(share.id))?.win).toBe(win);
    }
  });

  test('what is not a big win of your own is refused', async () => {
    const item = await make();
    await sql('insert into inventory (user_id, item_id) values ($1, $2)', [user.id, item]); // bought
    await spun(item, 'legendary', true);
    await spun(item, 'rare');
    await log('gift.streak', item, {}, owner);
    await expect(shareWin(user.id, item)).rejects.toThrow('Only a big win of your own');
    await expect(shareWin(user.id, 'nonsense')).rejects.toThrow('not found');
  });

  test('sharing twice, even at once, gives the same link', async () => {
    const item = await make();
    await spun(item);
    const [a, b] = await Promise.all([shareWin(user.id, item), shareWin(user.id, item)]);
    expect(a.id).toBe(b.id);
    expect((await shareWin(user.id, item)).id).toBe(a.id);
  });

  test('name and avatar show only when switched on, and never anything else about the person', async () => {
    const item = await make();
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await savePhoto(user.id, await picture());
    let seen = (await publicShare(id))!;
    expect(seen.name).toBeUndefined();
    expect(seen.look).toBeUndefined();
    expect(headline(seen)).toBe('An NTU student won Golden Dolphin');

    await setShare(user.id, id, { name: true, avatar: false });
    seen = (await publicShare(id))!;
    expect(headline(seen)).toBe('Nguyễn Thị Phượng won Golden Dolphin');
    expect(seen.look).toBeUndefined();

    await setShare(user.id, id, { name: false, avatar: true });
    seen = (await publicShare(id))!;
    expect(seen.name).toBeUndefined();
    expect(seen.look?.photo).toMatch(/^data:image\/png/);
    expect(JSON.stringify(seen)).not.toContain(user.email);
    expect(JSON.stringify(seen)).not.toContain(user.id);
  });

  test('a blocked or deactivated person is hidden', async () => {
    const item = await make();
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await setShare(user.id, id, { name: true, avatar: true });
    await sql(`update profiles set blocked_until = now() + interval '1 day' where id = $1`, [user.id]);
    expect(await publicShare(id)).toMatchObject({ name: undefined, look: undefined });
    await sql('update profiles set blocked_until = null, is_active = false where id = $1', [user.id]);
    expect(await publicShare(id)).toMatchObject({ name: undefined, look: undefined });
  });

  test('only its owner can change or delete a link; deleted, it is gone', async () => {
    const item = await make();
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await expect(setShare(owner.id, id, { name: true, avatar: true })).rejects.toThrow('no longer exists');
    await deleteShare(owner.id, id);
    expect(await sharesOf(user.id)).toEqual([{ id, showName: false, showAvatar: false, item: 'Golden Dolphin' }]);
    await deleteShare(user.id, id);
    expect(await sharesOf(user.id)).toEqual([]);
    expect(await publicShare(id)).toBeNull();
    expect(await publicShare('nonsense')).toBeNull();
  });

  test('an uploaded item picture and a photo are drawn into both shapes', async () => {
    const item = await make(JSON.stringify({ pic: await savePicture(await picture()), bg: '#223355' }));
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await savePhoto(user.id, await picture());
    await setShare(user.id, id, { name: true, avatar: true });
    const share = (await publicShare(id))!;
    expect(Object.keys(share.pics)).toHaveLength(1);
    for (const [shape, width, height] of [['tall', 1080, 1350], ['wide', 1200, 630]] as const) {
      const made = Buffer.from(await (await winPicture(share, shape)).arrayBuffer());
      expect(await sharp(made).metadata()).toMatchObject({ format: 'png', width, height });
    }
  });
});
