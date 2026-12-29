import 'server-only';
import { db, rpc, stillForSale } from './db';
import { AppError } from './errors';
import { checkWheel, type WheelConfig } from './wheel-rules';
import { shopState, type Item, type Role } from './shop';
import type { Rarity } from './rarity';

export type SpinResult = { rarity: Rarity; duplicate: boolean; item: Item; lucky_gained: number; lucky: number; points: number };

/** Asked again with the same key, it gives the same prize and takes nothing more. */
export const spin = (userId: string, role: Role, key: string = crypto.randomUUID()) =>
  stillForSale(rpc<SpinResult>('spin', { p_user: userId, p_role: role, p_key: key }));

export const luckyBalance = (userId: string, role: Role) => rpc<number>('lucky_balance', { p_user: userId, p_role: role });

export const luckyBuy = (userId: string, itemId: string) => stillForSale(rpc<void>('lucky_buy', { p_user: userId, p_item: itemId }));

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

export type WheelRole = { role: Role; points: number; lucky: number; closed: boolean };

/** What the wheel page needs about a person: each wheel they may use, the settings, and the lucky-shop items they do not own yet. */
export async function wheelState(userId: string, isTutor: boolean, active: Item[]) {
  const [config, state] = await Promise.all([getWheelConfig(), shopState(userId)]);
  const roles: WheelRole[] = await Promise.all(
    (isTutor ? (['student', 'tutor'] as const) : (['student'] as const)).map(async (role) => ({
      role,
      points: state[role].points,
      closed: state[role].closed,
      lucky: await luckyBalance(userId, role),
    })),
  );
  const have = new Set(state.owned.map((o) => o.item_id));
  const luckyItems = active
    .filter((i) => i.lucky_price !== null && !have.has(i.id) && (isTutor || i.shop === 'student'))
    .sort((a, b) => a.lucky_price! - b.lucky_price!);
  return { config, roles, luckyItems };
}
