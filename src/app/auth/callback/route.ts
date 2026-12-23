import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountsOf } from '@/lib/accounts';
import { log } from '@/lib/audit';
import { db } from '@/lib/db';
import { classPath, NEXT_COOKIE } from '@/lib/next-path';
import { supabaseSession } from '@/lib/session';

const WRONG_ACCOUNT = 'Use your @ntu.edu.vn Google account, or the personal one you linked in your settings';

/** Back to the login page with a fixed message, never the provider's own text. */
function refuse(message: string): never {
  redirect(`/login?error=${encodeURIComponent(message)}`);
}

/** Where Google sign-in returns to. */
export async function GET(request: Request): Promise<never> {
  const params = new URL(request.url).searchParams;
  // read once and cleared at once, so a failed or cancelled sign-in cannot leave it for the next one
  const jar = await cookies();
  const back = classPath(jar.get(NEXT_COOKIE)?.value);
  jar.delete(NEXT_COOKIE);
  // Nothing is logged until Google has confirmed who this is: anyone can type this address.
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
    await log({ action: 'login.failed', subjectId: data.user.id, reason });
    return refuse(reason);
  };
  // identity_data comes from Google; user_metadata can be edited by the user
  const { main, personal, used } = accountsOf(data.user);
  const identity = main?.identity_data;
  if (!identity) return reject(WRONG_ACCOUNT);
  // a further account can be linked by calling Supabase directly, so it is refused here
  if (used !== main && used !== personal) return reject('This account is not linked to TalkBuddyNTU');
  const fullName = String(identity.full_name ?? identity.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!fullName) return reject('Your NTU Google account has no name. Contact NTU IT.');

  const saved = await db().from('profiles').update({
    full_name: fullName,
    personal_email: personal?.identity_data?.email?.toLowerCase() ?? null,
    alumni: used === personal,
  }).eq('id', data.user.id);
  if (saved.error) throw saved.error;
  await log({ actorId: data.user.id, action: 'login.ok', subjectId: data.user.id });
  redirect(back ?? '/');
}
