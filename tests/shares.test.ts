import sharp from 'sharp';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/win/[id]/picture/route';
import { finishChallenge, quizOf } from '@/lib/challenge';
import { deleteShare, publicShare, setShare, sharesOf, shareWin } from '@/lib/shares';
import { savePhoto, savePicture } from '@/lib/photo';
import { changeItems, createItem } from '@/lib/shop';
import { checkIn } from '@/lib/streak';
import { dayVN } from '@/lib/time';
import { spin } from '@/lib/wheel';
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
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(async () => {
    owner = await createUser({ adminLevel: 'owner' });
    user = await createUser({ fullName: 'Nguyễn Thị Phượng' });
  });

  // won for real, so a change in what the database writes down fails here
  test('each kind of win can be shared, and says what it was for', async () => {
    await sql('truncate public.items cascade');
    await sql('update settings set odds_normal = 0, odds_rare = 0, odds_epic = 0, odds_legendary = 100, odds_mythic = 0');
    await sql(`insert into ledger (user_id, role, amount, kind) values ($1, 'student', 1000, 'correction')`, [user.id]);
    const wheelItem = await make();
    await changeItems(owner.id, [wheelItem], { onWheel: true });
    expect((await spin(user.id, 'student')).item.id).toBe(wheelItem);

    const challengeItem = await make();
    await sql(`update profiles set ticks = 6 where id = $1`, [user.id]);
    const day = dayVN(new Date());
    const ticked = await finishChallenge(user.id, { task: 'quiz', answers: quizOf(day, true).map((q) => q.answer!) }, day);
    expect('gift' in ticked && ticked.gift?.id).toBe(challengeItem);

    const giftItem = await make();
    await changeItems(owner.id, [giftItem], { gift: true });
    await sql(`update profiles set streak = 29, streak_day = $2::date - 1 where id = $1`, [user.id, day]);
    expect((await checkIn(user.id)).gift?.id).toBe(giftItem);

    for (const [item, win] of [[wheelItem, 'wheel'], [challengeItem, 'challenge'], [giftItem, 'streak']]) {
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

  test('the avatar is read when the page is opened: a photo put on later shows, which the switch says', async () => {
    const item = await make();
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await setShare(user.id, id, { name: false, avatar: true });
    expect((await publicShare(id))?.look?.photo).toBeUndefined();
    await savePhoto(user.id, await picture());
    expect((await publicShare(id))?.look?.photo).toBeDefined();
  });

  const open = (id: string, query: string) => GET(new Request(`http://site/win/${id}/picture${query}`), { params: Promise.resolve({ id }) });

  test('the picture has one address: others lead to it and are not kept', async () => {
    const item = await make();
    await spun(item);
    const { id } = await shareWin(user.id, item);
    await setShare(user.id, id, { name: true, avatar: false });
    const right = await open(id, '?shape=wide&v=10');
    expect(right.status).toBe(200);
    expect(right.headers.get('cache-control')).toContain('max-age=300');
    for (const [asked, query] of [[id, '?shape=wide&v=00'], [id, '?shape=wide&v=10&n=1'], [id.toUpperCase(), '?shape=wide&v=10']]) {
      const other = await open(asked, query);
      expect([other.status, other.headers.get('location'), other.headers.get('cache-control')]).toEqual([307, `/win/${id}/picture?shape=wide&v=10`, 'no-store']);
    }
    await deleteShare(user.id, id);
    const gone = await open(id, '?shape=wide&v=10');
    expect([gone.status, gone.headers.get('cache-control')]).toEqual([404, 'no-store']);
  });

  test('an emoji that cannot be fetched stops the picture, and works once it can', async () => {
    const share = { win: 'wheel' as const, item: { name: 'Goose', look: '🪿', type: 'avatar', rarity: 'epic' as const }, pics: {} };
    vi.stubGlobal('fetch', async () => new Response('slow down', { status: 429 }));
    await expect(winPicture(share, 'wide')).rejects.toThrow('429');
    const red = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" fill="#ff0000"/></svg>`;
    vi.stubGlobal('fetch', async () => new Response(red));
    const made = Buffer.from(await (await winPicture(share, 'wide')).arrayBuffer());
    // the middle of the plate, where the prize goes
    const [r, g, b] = await sharp(made).extract({ left: 244, top: 247, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
    expect([r, g, b]).toEqual([255, 0, 0]);
  });

  test('a name with loose accents is joined up, and a very long one leaves room for the prize', () => {
    const item = { name: 'Golden Dolphin', look: '', type: 'avatar', rarity: 'epic' as const };
    expect(headline({ name: 'Nguyễn'.normalize('NFD'), item })).toBe('Nguyễn won Golden Dolphin'.normalize('NFC'));
    expect(headline({ name: 'Anh '.repeat(20).trim(), item })).toMatch(/^.{40,48}… won Golden Dolphin$/);
  });
});
