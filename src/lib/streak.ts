import 'server-only';
import { rpc } from './db';
import type { Item } from './shop';

/** Counts today for the person, once however often it is asked. `gift` is set on the day a 30-day streak gives its item. */
export const checkIn = (userId: string) => rpc<{ counted: boolean; gift: Item | null }>('check_in', { p_user: userId });
