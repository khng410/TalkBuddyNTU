import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { shopClosed } from './flags';
import { photoUrl } from './photo';
import { inRange, RARITIES, rarityPrice, type Rarity } from './rarity';
import { shopFilters, type ShopQuery } from './shop-view';

export type Role = 'student' | 'tutor';
export type Item = { id: string; shop: Role; type: string; name: string; price: number; look: string; active: boolean; rarity: Rarity };
export type Look = { avatar?: string; frame?: string; badge?: string; hat?: string; photo?: string; alumni?: boolean };

export const TYPES = ['avatar', 'frame', 'badge', 'hat', 'priority_booking'] as const;

const whole = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

export const balance = (userId: string, role: Role) => rpc<number>('balance', { p_user: userId, p_role: role });

export const buy = (userId: string, itemId: string) => rpc<void>('buy_item', { p_user: userId, p_item: itemId });

export async function listItems() {
  const { data, error } = await db().from('items').select('*').order('price');
  if (error) throw error;
  return data as Item[];
}

/** One page of a shop: its active items and the ones the person owns, filtered and sorted by the database. */
export async function searchItems(role: Role, ownedIds: string[], query: ShopQuery, size = 10) {
  const f = shopFilters(query);
  const [by, ascending] = f.sort.split('-') as ['price' | 'name', 'asc' | 'desc'];
  const page = async (n: number) => {
    let q = db().from('items').select('*', { count: 'exact' }).eq('shop', role);
    q = ownedIds.length ? q.or(`active.eq.true,id.in.(${ownedIds.join(',')})`) : q.eq('active', true);
    if (f.kind) q = q.eq('type', f.kind);
    if (f.rarity) q = q.eq('rarity', f.rarity);
    if (f.min !== undefined) q = q.gte('price', f.min);
    if (f.max !== undefined) q = q.lte('price', f.max);
    if (f.word) q = q.ilike('name', `%${f.word.replace(/[\\%_]/g, '\\$&')}%`);
    q = q.order(by, { ascending: ascending === 'asc' });
    if (by === 'price') q = q.order('name');
    const { data, error, count } = await q.order('id').range((n - 1) * size, n * size - 1);
    // PGRST103: the page starts past the last row
    if (error && error.code !== 'PGRST103') throw error;
    return error ? null : { rows: data as Item[], total: count ?? 0 };
  };
  const asked = Math.max(1, Math.floor(Number(query.page)) || 1);
  let found = await page(asked);
  // a page past the end shows the last one
  if (!found) {
    const first = (await page(1))!;
    found = await page(Math.max(1, Math.ceil(first.total / size)));
  }
  found ??= { rows: [], total: 0 };
  const pages = Math.max(1, Math.ceil(found.total / size));
  return { ...found, page: Math.min(asked, pages), pages, sort: f.sort };
}

export async function owned(userId: string) {
  const { data, error } = await db().from('inventory').select('item_id, equipped, items(type, name)').eq('user_id', userId);
  if (error) throw error;
  return data as unknown as { item_id: string; equipped: boolean; items: { type: string; name: string } }[];
}

/** Puts something on. Only one thing of each kind is worn, so whatever of that kind was on comes off. */
export async function equip(userId: string, itemId: string) {
  const mine = await owned(userId);
  const chosen = mine.find((o) => o.item_id === itemId);
  if (!chosen) throw new AppError('You do not own this item');
  const sameKind = mine.filter((o) => o.items.type === chosen.items.type).map((o) => o.item_id);
  const off = await db().from('inventory').update({ equipped: false }).eq('user_id', userId).in('item_id', sameKind);
  if (off.error) throw off.error;
  const on = await db().from('inventory').update({ equipped: true }).eq('user_id', userId).eq('item_id', itemId);
  if (on.error) throw on.error;
  // a shop avatar and the person's own photo cannot both be the avatar
  if (chosen.items.type === 'avatar') await db().from('profile_photos').update({ in_use: false }).eq('user_id', userId);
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
    p_look: input.look.trim().slice(0, 20),
    p_rarity: input.rarity,
  });
}

/** Changing the rarity gives a new random price from its range, unless the price already fits it. */
export async function updateItem(adminId: string, itemId: string, change: { rarity: string; active: boolean }) {
  if (!(RARITIES as readonly string[]).includes(change.rarity)) throw new AppError('Choose how rare it is');
  const rarity = change.rarity as Rarity;
  const { data, error } = await db().from('items').select('price').eq('id', itemId).single();
  if (error) throw error;
  const price = inRange(rarity, data.price) ? data.price : rarityPrice(rarity);
  await rpc('update_item', { p_actor: adminId, p_item: itemId, p_price: price, p_active: change.active, p_rarity: rarity });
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
