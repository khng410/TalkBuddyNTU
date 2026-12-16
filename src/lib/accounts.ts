import type { User, UserIdentity } from '@supabase/supabase-js';
import { log } from './audit';
import { loadProfile } from './auth';
import { db } from './db';
import { AppError } from './errors';
import { supabaseSession } from './session';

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

async function sessionAccounts() {
  const { auth } = await supabaseSession();
  const { data } = await auth.getUser();
  if (!data.user) throw new AppError('Please sign in');
  return { auth, ...accountsOf(data.user) };
}

/** The Google address to go to, to link a personal account to the one signed in. */
export async function linkPersonal(origin: string): Promise<string> {
  const { auth, personal } = await sessionAccounts();
  if (personal) throw new AppError('Remove the linked account first');
  const { data, error } = await auth.linkIdentity({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/linked`, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new AppError('Could not reach Google. Try again.');
  return data.url;
}

export async function unlinkPersonal(userId: string): Promise<void> {
  // the column, not `used`: linking makes the new identity the most recently updated one
  if ((await loadProfile(userId)).alumni) throw new AppError('Sign in with your NTU account to remove this');
  const { auth, personal } = await sessionAccounts();
  if (personal) {
    const { error } = await auth.unlinkIdentity(personal);
    if (error) throw new AppError('Could not remove the account. Try again.');
  }
  const saved = await db().from('profiles').update({ personal_email: null, alumni: false }).eq('id', userId);
  if (saved.error) throw saved.error;
  await log({ actorId: userId, action: 'account.unlink', subjectId: userId });
}
