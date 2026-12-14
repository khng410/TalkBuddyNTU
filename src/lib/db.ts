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

/** Calls a database function; errors it raises on purpose become user-facing. */
export async function rpc<T = unknown>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw error.code === 'P0001' ? new AppError(error.message) : error;
  return data as T;
}
