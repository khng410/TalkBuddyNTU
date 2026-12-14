import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { shopClosed } from './flags';

export type Role = 'student' | 'tutor';
export type Item = { id: string; shop: Role; type: string; name: string; price: number; look: string; active: boolean };
export type Look = { avatar?: string; frame?: string; badge?: string };

export const TYPES = ['avatar', 'frame', 'badge', 'priority_booking'] as const;

const whole = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

export const balance = (userId: string, role: Role) => rpc<number>('balance', { p_user: userId, p_role: role });

export const buy = (userId: string, itemId: string) => rpc<void>('buy_item', { p_user: userId, p_item: itemId });

export async function listItems() {
  const { data, error } = await db().from('items').select('*').order('price');
  if (error) throw error;
  return data as Item[];
}

export async function owned(userId: string) {
  const { data, error } = await db().from('inventory').select('item_id, equipped, items(type)').eq('user_id', userId);
  if (error) throw error;
  return data as unknown as { item_id: string; equipped: boolean; items: { type: string } }[];
}

export async function equip(userId: string, itemId: string) {
  const mine = await owned(userId);
  const chosen = mine.find((o) => o.item_id === itemId);
  if (!chosen) throw new AppError('You do not own this item');
  const sameType = mine.filter((o) => o.items.type === chosen.items.type).map((o) => o.item_id);
  const off = await db().from('inventory').update({ equipped: false }).eq('user_id', userId).in('item_id', sameType);
  if (off.error) throw off.error;
  const on = await db().from('inventory').update({ equipped: true }).eq('user_id', userId).eq('item_id', itemId);
  if (on.error) throw on.error;
}

/** What each of these people is wearing, for showing next to their names. Nothing from a closed shop shows. */
export async function looksFor(userIds: string[]) {
  const { data, error } = await db()
    .from('inventory')
    .select('user_id, items(type, look, shop)')
    .eq('equipped', true)
    .in('user_id', userIds);
  if (error) throw error;
  const rows = data as unknown as { user_id: string; items: { type: keyof Look; look: string; shop: Role } }[];
  const keys = [...new Set(rows.map((r) => `${r.user_id} ${r.items.shop}`))];
  const closed = new Set<string>();
  for (const key of keys) {
    const [userId, role] = key.split(' ') as [string, Role];
    if (await shopClosed(userId, role)) closed.add(key);
  }
  const looks: Record<string, Look> = {};
  for (const row of rows) {
    if (!closed.has(`${row.user_id} ${row.items.shop}`)) (looks[row.user_id] ??= {})[row.items.type] = row.items.look;
  }
  return looks;
}

export async function createItem(adminId: string, input: { shop: string; type: string; name: string; price: number; look: string }) {
  if (!(TYPES as readonly string[]).includes(input.type)) throw new AppError('That kind of item is not available yet');
  if (input.shop !== 'student' && input.shop !== 'tutor') throw new AppError('Choose a shop');
  if (input.type === 'priority_booking' && input.shop !== 'student') throw new AppError('Priority booking belongs in the student shop');
  const name = input.name.trim();
  if (!name || name.length > 60) throw new AppError('Enter a name (up to 60 characters)');
  if (!whole(input.price)) throw new AppError('The price must be a whole number of points');
  return rpc<string>('create_item', {
    p_actor: adminId,
    p_shop: input.shop,
    p_type: input.type,
    p_name: name,
    p_price: input.price,
    p_look: input.look.trim().slice(0, 20),
  });
}

export async function updateItem(adminId: string, itemId: string, change: { price: number; active: boolean }) {
  if (!whole(change.price)) throw new AppError('The price must be a whole number of points');
  await rpc('update_item', { p_actor: adminId, p_item: itemId, p_price: change.price, p_active: change.active });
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
