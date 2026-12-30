import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from './errors';

let client: SupabaseClient | undefined;

/** Service-role client: bypasses row level security, so never import it into browser code. */
export function db() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** For a purchase: an item deleted in the same instant fails on the database's link to it (23503). Nothing has been taken. */
export const stillForSale = <T>(bought: Promise<T>) =>
  bought.catch((e) => {
    throw e?.code === '23503' ? new AppError('This item is no longer for sale') : e;
  });

/** Calls a database function; errors it raises on purpose become user-facing. */
export async function rpc<T = unknown>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  // the database still says "meeting"; people are told "class"
  if (error) throw error.code === 'P0001' ? new AppError(error.message.replace(/meeting(s?)/g, (_, many) => (many ? 'classes' : 'class'))) : error;
  return data as T;
}
