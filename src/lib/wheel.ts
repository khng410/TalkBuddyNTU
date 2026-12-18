import 'server-only';
import { rpc } from './db';
import type { Item, Role } from './shop';
import type { Rarity } from './rarity';

export type SpinResult = { rarity: Rarity; duplicate: boolean; item: Item; lucky_gained: number; lucky: number; points: number };

export const spin = (userId: string, role: Role) => rpc<SpinResult>('spin', { p_user: userId, p_role: role });

export const luckyBalance = (userId: string, role: Role) => rpc<number>('lucky_balance', { p_user: userId, p_role: role });

export const luckyBuy = (userId: string, itemId: string) => rpc<void>('lucky_buy', { p_user: userId, p_item: itemId });
