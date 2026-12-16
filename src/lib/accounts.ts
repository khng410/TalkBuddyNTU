import type { User, UserIdentity } from '@supabase/supabase-js';

const emailOf = (i: UserIdentity) => String(i.identity_data?.email ?? '').toLowerCase();

/** The account's Google identities: the NTU one, the one personal one that counts, and the one just signed in with. */
export function accountsOf(user: User): { main?: UserIdentity; personal?: UserIdentity; used?: UserIdentity } {
  const all = (user.identities ?? []).filter((i) => i.provider === 'google');
  const main = all.find((i) => emailOf(i) === user.email?.toLowerCase());
  const personal = all
    .filter((i) => i !== main && !emailOf(i).endsWith('@ntu.edu.vn'))
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))[0];
  // updated_at, not last_sign_in_at: only the former moves on later sign-ins
  const used = [...all].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0];
  return { main, personal, used };
}
