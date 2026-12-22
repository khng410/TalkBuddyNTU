import 'server-only';
import { db, rpc } from './db';
import type { Item } from './shop';

/** Counts today for the person, once however often it is asked. `gift` is set on the day a 30-day streak gives its item. */
export const checkIn = (userId: string) => rpc<{ counted: boolean; gift: Item | null }>('check_in', { p_user: userId });

/** Days in a row, read fresh: the profile loaded earlier in a request does not see today's count. */
export async function streakOf(userId: string) {
  const { data, error } = await db().from('profiles').select('streak').eq('id', userId).single();
  if (error) throw error;
  return data.streak as number;
}
