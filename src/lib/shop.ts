import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { assertAdmin } from './users';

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

/** What each of these people is wearing, for showing next to their names. */
export async function looksFor(userIds: string[]) {
  const { data, error } = await db().from('inventory').select('user_id, items(type, look)').eq('equipped', true).in('user_id', userIds);
  if (error) throw error;
  const looks: Record<string, Look> = {};
  for (const row of data as unknown as { user_id: string; items: { type: keyof Look; look: string } }[]) {
    (looks[row.user_id] ??= {})[row.items.type] = row.items.look;
  }
  return looks;
}

export async function createItem(adminId: string, input: { shop: string; type: string; name: string; price: number; look: string }) {
  await assertAdmin(adminId);
  if (!(TYPES as readonly string[]).includes(input.type)) throw new AppError('That kind of item is not available yet');
  if (input.shop !== 'student' && input.shop !== 'tutor') throw new AppError('Choose a shop');
  if (input.type === 'priority_booking' && input.shop !== 'student') throw new AppError('Priority booking belongs in the student shop');
  const name = input.name.trim();
  if (!name || name.length > 60) throw new AppError('Enter a name (up to 60 characters)');
  if (!whole(input.price)) throw new AppError('The price must be a whole number of points');
  const row = { shop: input.shop, type: input.type, name, price: input.price, look: input.look.trim().slice(0, 20) };
  const { data, error } = await db().from('items').insert(row).select('id').single();
  if (error) throw error;
  return data.id as string;
}

export async function updateItem(adminId: string, itemId: string, change: { price: number; active: boolean }) {
  await assertAdmin(adminId);
  if (!whole(change.price)) throw new AppError('The price must be a whole number of points');
  const { error } = await db().from('items').update(change).eq('id', itemId);
  if (error) throw error;
}

export async function getSettings() {
  const { data, error } = await db().from('settings').select('student_points, tutor_points, daily_cap').single();
  if (error) throw error;
  return data;
}

export async function updateSettings(adminId: string, s: { studentPoints: number; tutorPoints: number; dailyCap: number }) {
  await assertAdmin(adminId);
  if (![s.studentPoints, s.tutorPoints, s.dailyCap].every(whole)) throw new AppError('Use whole numbers, zero or more');
  const { error } = await db()
    .from('settings')
    .update({ student_points: s.studentPoints, tutor_points: s.tutorPoints, daily_cap: s.dailyCap })
    .eq('id', true);
  if (error) throw error;
}
