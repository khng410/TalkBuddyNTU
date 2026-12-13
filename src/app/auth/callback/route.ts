import { redirect } from 'next/navigation';
import { log } from '@/lib/audit';
import { db } from '@/lib/db';
import { supabaseSession } from '@/lib/session';

const WRONG_ACCOUNT = 'Use your @ntu.edu.vn Google account';

/** Logs a fixed message, never the provider's own text, and goes back to the login page. */
async function refuse(reason: string, subjectId?: string): Promise<never> {
  await log({ action: 'login.failed', subjectId, reason });
  redirect(`/login?error=${encodeURIComponent(reason)}`);
}

/** Where Google sign-in returns to. */
export async function GET(request: Request): Promise<never> {
  const params = new URL(request.url).searchParams;
  const error = params.get('error');
  if (error) return refuse(error === 'access_denied' ? 'Sign-in was cancelled' : WRONG_ACCOUNT);
  const code = params.get('code');
  if (!code) redirect('/login');

  const { auth } = await supabaseSession();
  const { data, error: failed } = await auth.exchangeCodeForSession(code);
  // no sign-out here: a refreshed callback address must not end a working session
  if (failed) return refuse('Sign-in did not finish. Try again.');

  const reject = async (reason: string) => {
    await auth.signOut({ scope: 'local' });
    return refuse(reason, data.user.id);
  };
  // identity_data comes from Google; user_metadata can be edited by the user
  const identity = data.user.identities?.find((i) => i.provider === 'google')?.identity_data;
  if (!identity) return reject(WRONG_ACCOUNT);
  const fullName = String(identity.full_name ?? identity.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!fullName) return reject('Your NTU Google account has no name. Contact NTU IT.');

  const saved = await db().from('profiles').update({ full_name: fullName }).eq('id', data.user.id);
  if (saved.error) throw saved.error;
  await log({ actorId: data.user.id, action: 'login.ok', subjectId: data.user.id });
  redirect('/');
}
