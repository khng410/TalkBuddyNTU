import 'server-only';
import { unstable_cache } from 'next/cache';
import { db, rpc, stillForSale } from './db';
import { AppError } from './errors';
import { shopClosed } from './flags';
import { cleanLook } from './look';
import { photoUrl } from './photo';
import { inRange, RARITIES, rarityPrice, type Rarity } from './rarity';

export type Role = 'student' | 'tutor';
export type Item = { id: string; shop: Role; type: string; name: string; price: number; look: string; active: boolean; rarity: Rarity; on_wheel: boolean; lucky_price: number | null; gift: boolean };
export type Look = { avatar?: string; frame?: string; badge?: string; hat?: string; photo?: string; alumni?: boolean };

export const TYPES = ['avatar', 'frame', 'badge', 'hat', 'priority_booking'] as const;

const whole = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

function soundLook(look: string) {
  const clean = cleanLook(look);
  if (clean === null) throw new AppError('That look design cannot be saved');
  return clean;
}

export const balance = (userId: string, role: Role) => rpc<number>('balance', { p_user: userId, p_role: role });

export const buy = (userId: string, itemId: string) => stillForSale(rpc<void>('buy_item', { p_user: userId, p_item: itemId }));

export async function listItems() {
  const { data, error } = await db().from('items').select('*').order('price').order('id');
  if (error) throw error;
  return data as Item[];
}

/**
 * Every item that is for sale, the same for everyone, so it is read once and kept for 5 minutes (or until an admin changes an item,
 * which clears the tag). Items switched on or off by a migration or the database directly show up within those 5 minutes.
 */
export const activeItems = unstable_cache(
  async () => {
    const { data, error } = await db().from('items').select('*').eq('active', true).order('price');
    if (error) throw error;
    return data as Item[];
  },
  ['active-items'],
  { tags: ['items'], revalidate: 300 },
);

export type Owned = { item_id: string; equipped: boolean; items: Item };

export async function owned(userId: string) {
  const { data, error } = await db().from('inventory').select('item_id, equipped, items(*)').eq('user_id', userId);
  if (error) throw error;
  return data as unknown as Owned[];
}

/** What the shop page needs about a person, in one call: what they own, and each shop's points and whether it is closed to them. */
export type ShopState = { owned: Owned[]; student: { points: number; closed: boolean }; tutor: { points: number; closed: boolean } };

export const shopState = (userId: string) => rpc<ShopState>('shop_state', { p_user: userId });

/** The items for sale plus the ones the person owns that are switched off, which they keep seeing; none twice. */
export function ownedWith(active: Item[], mine: Owned[]): Item[] {
  const forSale = new Set(active.map((i) => i.id));
  return [...active, ...mine.map((o) => o.items).filter((i) => !forSale.has(i.id))];
}

/** Puts something on. Only one thing of each kind is worn, so whatever of that kind was on comes off. */
export async function equip(userId: string, itemId: string) {
  const mine = await owned(userId);
  const chosen = mine.find((o) => o.item_id === itemId);
  if (!chosen) throw new AppError('You do not own this item');
  // a shop avatar and the person's own photo cannot both be the avatar
  if (chosen.items.type === 'avatar') {
    const photo = await db().from('profile_photos').update({ in_use: false }).eq('user_id', userId);
    if (photo.error) throw photo.error;
  }
  const sameKind = mine.filter((o) => o.items.type === chosen.items.type).map((o) => o.item_id);
  const off = await db().from('inventory').update({ equipped: false }).eq('user_id', userId).in('item_id', sameKind);
  if (off.error) throw off.error;
  const on = await db().from('inventory').update({ equipped: true }).eq('user_id', userId).eq('item_id', itemId);
  if (on.error) throw on.error;
}

export async function takeOff(userId: string, itemId: string) {
  const { error } = await db().from('inventory').update({ equipped: false }).eq('user_id', userId).eq('item_id', itemId);
  if (error) throw error;
}

/** What each of these people is wearing, and who is an alumnus, for showing next to their names. Nothing from a closed shop shows. */
export async function looksFor(userIds: string[]) {
  const [{ data, error }, photos, alumni] = await Promise.all([
    db().from('inventory').select('user_id, items(type, look, shop)').eq('equipped', true).in('user_id', userIds),
    db().from('profile_photos').select('user_id, updated_at').eq('in_use', true).in('user_id', userIds),
    db().from('profiles').select('id').eq('alumni', true).in('id', userIds),
  ]);
  if (error) throw error;
  if (photos.error) throw photos.error;
  if (alumni.error) throw alumni.error;
  const rows = data as unknown as { user_id: string; items: { type: 'avatar' | 'frame' | 'badge' | 'hat'; look: string; shop: Role } }[];
  const keys = [...new Set(rows.map((r) => `${r.user_id} ${r.items.shop}`))];
  const closed = new Set<string>();
  await Promise.all(
    keys.map(async (key) => {
      const [userId, role] = key.split(' ') as [string, Role];
      if (await shopClosed(userId, role)) closed.add(key);
    }),
  );
  const looks: Record<string, Look> = {};
  for (const row of rows) {
    if (!closed.has(`${row.user_id} ${row.items.shop}`)) (looks[row.user_id] ??= {})[row.items.type] = row.items.look;
  }
  for (const p of photos.data) (looks[p.user_id] ??= {}).photo = photoUrl(p.user_id, p.updated_at);
  for (const a of alumni.data) (looks[a.id] ??= {}).alumni = true;
  return looks;
}

/** What the page header shows about the signed-in person, from one database call: any warning, and what they wear. */
export async function headerState(userId: string) {
  const row = await rpc<{ warnings: boolean; worn: { type: 'avatar' | 'frame' | 'badge' | 'hat'; look: string }[]; photo: string | null; alumni: boolean }>(
    'header_state',
    { p_user: userId },
  );
  const look: Look = {};
  for (const w of row.worn) look[w.type] = w.look;
  if (row.photo) look.photo = photoUrl(userId, row.photo);
  if (row.alumni) look.alumni = true;
  return { warnings: row.warnings, look };
}

export async function createItem(adminId: string, input: { shop: string; type: string; name: string; rarity: string; look: string }) {
  if (!(TYPES as readonly string[]).includes(input.type)) throw new AppError('That kind of item is not available yet');
  if (input.shop !== 'student' && input.shop !== 'tutor') throw new AppError('Choose a shop');
  if (input.type === 'priority_booking' && input.shop !== 'student') throw new AppError('Priority booking belongs in the student shop');
  const name = input.name.trim();
  if (!name || name.length > 60) throw new AppError('Enter a name (up to 60 characters)');
  if (!(RARITIES as readonly string[]).includes(input.rarity)) throw new AppError('Choose how rare it is');
  return rpc<string>('create_item', {
    p_actor: adminId,
    p_shop: input.shop,
    p_type: input.type,
    p_name: name,
    p_price: rarityPrice(input.rarity as Rarity),
    p_look: soundLook(input.look),
    p_rarity: input.rarity,
  });
}

export type AdminItem = Item & { owners: number };
export type ItemPatch = { name?: string; look?: string; rarity?: string; active?: boolean; onWheel?: boolean; luckyPrice?: number | null; gift?: boolean };

export const adminItems = () => rpc<AdminItem[]>('admin_items', {});

/** Changes only what is named, on every item listed. A new rarity gives each item its own random price from that range, unless its price already fits. */
export async function changeItems(adminId: string, ids: string[], change: ItemPatch) {
  if (!ids.length) throw new AppError('Choose at least one item');
  const patch: Record<string, unknown> = {};
  if (change.name !== undefined || change.look !== undefined) {
    if (ids.length > 1) throw new AppError('Rename one item at a time');
    if (change.name !== undefined) {
      patch.name = change.name.trim();
      if (!patch.name || (patch.name as string).length > 60) throw new AppError('Enter a name (up to 60 characters)');
    }
    if (change.look !== undefined) patch.look = soundLook(change.look);
  }
  if (change.active !== undefined) patch.active = change.active;
  if (change.onWheel !== undefined) patch.on_wheel = change.onWheel;
  if (change.gift !== undefined) patch.gift = change.gift;
  if (change.luckyPrice !== undefined) {
    if (change.luckyPrice !== null && !(whole(change.luckyPrice) && change.luckyPrice > 0)) {
      throw new AppError('The lucky-shop price must be a whole number above 0, or empty to not sell it');
    }
    patch.lucky_price = change.luckyPrice;
  }
  const prices: Record<string, number> = {};
  if (change.rarity !== undefined) {
    if (!(RARITIES as readonly string[]).includes(change.rarity)) throw new AppError('Choose how rare it is');
    const rarity = change.rarity as Rarity;
    patch.rarity = rarity;
    // read them all and pick: naming hundreds of ids in the address of a read is too long for the server
    const chosen = new Set(ids);
    for (const i of await adminItems()) if (chosen.has(i.id) && !inRange(rarity, i.price)) prices[i.id] = rarityPrice(rarity);
  }
  const changed = await rpc<number>('edit_items', { p_actor: adminId, p_ids: ids, p_patch: patch, p_prices: prices });
  if (!changed) throw new AppError('That item no longer exists');
  return changed;
}

/** Deletes items nobody has; the rest are only taken out of the shop. */
export async function deleteItems(adminId: string, ids: string[]) {
  if (!ids.length) throw new AppError('Choose at least one item');
  return rpc<{ deleted: number; hidden: number }>('delete_items', { p_actor: adminId, p_ids: ids });
}

/** One item's settings from the admin form. */
export async function updateItem(adminId: string, itemId: string, change: { rarity: string; active: boolean; onWheel: boolean; luckyPrice: number | null }) {
  await changeItems(adminId, [itemId], change);
}

export async function getSettings() {
  const { data, error } = await db().from('settings').select('student_points, tutor_points, daily_cap').single();
  if (error) throw error;
  return data;
}

export async function updateSettings(adminId: string, s: { studentPoints: number; tutorPoints: number; dailyCap: number }) {
  if (![s.studentPoints, s.tutorPoints, s.dailyCap].every(whole)) throw new AppError('Use whole numbers, zero or more');
  await rpc('update_settings', { p_actor: adminId, p_student: s.studentPoints, p_tutor: s.tutorPoints, p_cap: s.dailyCap });
}
