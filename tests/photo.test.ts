import sharp from 'sharp';
import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { MAX_PHOTO_BYTES, photoOf, pictureOf, removePhoto, savePhoto, savePicture, usePhoto } from '@/lib/photo';
import { buy, createItem, equip, looksFor } from '@/lib/shop';
import { createUser, resetDb, sql } from './helpers';

const picture = (width = 400, height = 300) => sharp({ create: { width, height, channels: 3, background: '#3bbfcb' } }).png().toBuffer();
const avatar = async () => {
  const boss = await createUser({ adminLevel: 'owner' });
  const id = await createItem(boss.id, { shop: 'student', type: 'avatar', name: `Fish ${Math.random()}`, rarity: 'normal', look: '🐠' });
  await sql(`update items set price = 0 where id = $1`, [id]);
  return id;
};

describe('profile photo', () => {
  beforeAll(resetDb);

  test('a photo is cut to a small square and used as the avatar', async () => {
    const user = await createUser();
    await savePhoto(user.id, await picture());
    const saved = await photoOf(user.id);
    expect(saved?.in_use).toBe(true);
    const meta = await sharp(Buffer.from(saved!.image, 'base64')).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 160, 160]);
    expect((await looksFor([user.id]))[user.id]?.photo).toMatch(new RegExp(`^/api/photo/${user.id}\\?v=\\d+$`));
  });

  test('something that is not a picture, an empty file or a huge one is refused', async () => {
    const user = await createUser();
    await expect(savePhoto(user.id, Buffer.from('<script>alert(1)</script>'))).rejects.toThrow('not a photo');
    await expect(savePhoto(user.id, Buffer.alloc(0))).rejects.toThrow('Choose');
    await expect(savePhoto(user.id, Buffer.alloc(MAX_PHOTO_BYTES + 1))).rejects.toThrow('too big');
    expect(await photoOf(user.id)).toBeNull();
  });

  test('an item picture is kept small and see-through; anything else is refused', async () => {
    const clear = await sharp({ create: { width: 600, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    const id = await savePicture(clear);
    const meta = await sharp(Buffer.from((await pictureOf(id))!, 'base64')).metadata();
    expect([meta.format, meta.width, meta.height, meta.hasAlpha]).toEqual(['webp', 256, 128, true]);
    await expect(savePicture(Buffer.from('<svg/onload=alert(1)>'))).rejects.toThrow('not a photo');
  });

  test('a shop avatar and the photo take turns', async () => {
    const [user, item] = [await createUser(), await avatar()];
    await buy(user.id, item);
    await equip(user.id, item);
    await savePhoto(user.id, await picture());
    let look = (await looksFor([user.id]))[user.id];
    expect([look.avatar, !!look.photo]).toEqual([undefined, true]);
    await equip(user.id, item);
    look = (await looksFor([user.id]))[user.id];
    expect([look.avatar, look.photo]).toEqual(['🐠', undefined]);
    await usePhoto(user.id, true);
    look = (await looksFor([user.id]))[user.id];
    expect([look.avatar, !!look.photo]).toEqual([undefined, true]);
    await usePhoto(user.id, false);
    expect((await looksFor([user.id]))[user.id]).toBeUndefined();
  });

  test('using a photo needs one, and deleting it removes it', async () => {
    const user = await createUser();
    await expect(usePhoto(user.id, true)).rejects.toThrow('Upload');
    await savePhoto(user.id, await picture(50, 90));
    await removePhoto(user.id);
    expect(await photoOf(user.id)).toBeNull();
    const { data } = await db().from('profile_photos').select('user_id').eq('user_id', user.id);
    expect(data).toHaveLength(0);
  });
});
