import 'server-only';
import { createServerClient } from '@supabase/ssr';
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

/** The verified id of the signed-in user, or null. Asked once per page: the layout and the page both want it. */
export const currentUserId = cache(async (): Promise<string | null> => {
  const { data } = await (await supabaseSession()).auth.getUser();
  return data.user?.id ?? null;
});
