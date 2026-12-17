import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { cache } from 'react';

export async function supabaseSession() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server components cannot set cookies; src/proxy.ts refreshes them instead.
        }
      },
    },
  });
}

/**
 * The id the token was issued to, or null when there is no session or the token does not verify.
 * getClaims() checks the signature on this server (no call to the sign-in service) when the project signs with asymmetric keys; with
 * the older shared-secret keys the library asks the service itself, which is the cost we had before. Signing out somewhere else
 * is noticed when the token expires, about an hour; blocked and deactivated people are still caught by the profile read.
 */
export async function userIdOf(client: SupabaseClient): Promise<string | null> {
  const { data } = await client.auth.getClaims();
  return data?.claims.sub ?? null;
}

/** The verified id of the signed-in user, or null. Asked once per page: the layout and the page both want it. */
export const currentUserId = cache(async (): Promise<string | null> => userIdOf(await supabaseSession()));
