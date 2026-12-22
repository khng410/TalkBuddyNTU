import 'server-only';
import sharp from 'sharp';
import { db } from './db';
import { AppError } from './errors';

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/** Re-encodes a picture as webp. Anything that is not a real picture is refused, and nothing of the original (such as its metadata) is kept. */
async function reencode(bytes: Buffer, size: import('sharp').ResizeOptions) {
  if (bytes.length === 0) throw new AppError('Choose a photo first');
  if (bytes.length > MAX_PHOTO_BYTES) throw new AppError('The photo is too big: use one under 3 MB');
  try {
    return await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().resize(size).webp({ quality: 80 }).toBuffer();
  } catch {
    throw new AppError('That file is not a photo we can use: try a JPG, PNG or WebP');
  }
}

/** A small square, for an avatar. */
export const shrink = (bytes: Buffer) => reencode(bytes, { width: 160, height: 160, fit: 'cover' });

/** Whole and still readable, for a certificate. */
export const readable = (bytes: Buffer) => reencode(bytes, { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });

/** Saves a picture uploaded for a shop item and gives back its id. */
export async function savePicture(bytes: Buffer) {
  const image = (await reencode(bytes, { width: 256, height: 256, fit: 'inside', withoutEnlargement: true })).toString('base64');
  // ponytail: a picture that is replaced or never used stays in the table; clear those out if it ever grows big
  const { data, error } = await db().from('item_pictures').insert({ image }).select('id').single();
  if (error) throw error;
  return data.id as string;
}

export async function pictureOf(id: string) {
  const { data, error } = await db().from('item_pictures').select('image').eq('id', id).maybeSingle();
  if (error) throw error;
  return data?.image as string | undefined;
}

/** Saves a new photo and starts using it as the avatar. Any shop avatar comes off. */
export async function savePhoto(userId: string, bytes: Buffer) {
  const image = (await shrink(bytes)).toString('base64');
  const { error } = await db().from('profile_photos').upsert({ user_id: userId, image, in_use: true, updated_at: new Date().toISOString() });
  if (error) throw error;
  await dropShopAvatars(userId);
}

async function dropShopAvatars(userId: string) {
  const { data, error } = await db().from('inventory').select('item_id, items!inner(type)').eq('user_id', userId).eq('equipped', true).eq('items.type', 'avatar');
  if (error) throw error;
  if (!data.length) return;
  const off = await db().from('inventory').update({ equipped: false }).eq('user_id', userId).in('item_id', data.map((r) => r.item_id));
  if (off.error) throw off.error;
}

/** Wears the photo as the avatar (taking any shop avatar off), or stops wearing it. */
export async function usePhoto(userId: string, on: boolean) {
  const { data, error } = await db().from('profile_photos').update({ in_use: on }).eq('user_id', userId).select('user_id');
  if (error) throw error;
  if (!data.length) throw new AppError('Upload a photo first');
  if (on) await dropShopAvatars(userId);
}

export async function removePhoto(userId: string) {
  const { error } = await db().from('profile_photos').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function photoOf(userId: string) {
  const { data, error } = await db().from('profile_photos').select('image, in_use, updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export { photoUrl } from './photo-url';
