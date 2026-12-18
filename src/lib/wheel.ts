import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { checkWheel, type WheelConfig } from './wheel-rules';
import type { Item, Role } from './shop';
import type { Rarity } from './rarity';

export type SpinResult = { rarity: Rarity; duplicate: boolean; item: Item; lucky_gained: number; lucky: number; points: number };

export const spin = (userId: string, role: Role) => rpc<SpinResult>('spin', { p_user: userId, p_role: role });

export const luckyBalance = (userId: string, role: Role) => rpc<number>('lucky_balance', { p_user: userId, p_role: role });

export const luckyBuy = (userId: string, itemId: string) => rpc<void>('lucky_buy', { p_user: userId, p_item: itemId });

const KEYS = ['normal', 'rare', 'epic', 'legendary', 'mythic'] as const;

export async function getWheelConfig(): Promise<WheelConfig> {
  const { data, error } = await db().from('settings').select('*').single();
  if (error) throw error;
  const pick = (prefix: string) => Object.fromEntries(KEYS.map((k) => [k, Number(data[`${prefix}_${k}`])])) as WheelConfig['odds'];
  return { on: data.wheel_on, cost: data.spin_cost, odds: pick('odds'), dup: pick('dup') };
}

export async function updateWheelConfig(adminId: string, c: WheelConfig) {
  const problem = checkWheel(c);
  if (problem) throw new AppError(problem);
  await rpc('update_wheel_settings', { p_actor: adminId, p_config: c });
}
