import { redirect } from 'next/navigation';
import { accountsOf } from '@/lib/accounts';
import { log } from '@/lib/audit';
import { db } from '@/lib/db';
import { supabaseSession } from '@/lib/session';

const FAILED = 'That account could not be linked';

/** Back to the profile with a fixed message. The person stays signed in. */
function refuse(message: string): never {
  redirect(`/profile?error=${encodeURIComponent(message)}`);
}

/** Where Google returns to after linking a personal account. */
export async function GET(request: Request): Promise<never> {
  const params = new URL(request.url).searchParams;
  // an account of another person, or a second one of a kind, arrives here as a provider error
  const error = params.get('error');
  if (error) return refuse(error === 'access_denied' ? 'Linking was cancelled' : FAILED);
  const code = params.get('code');
  if (!code) redirect('/profile');

  const { data, error: failed } = await (await supabaseSession()).auth.exchangeCodeForSession(code);
  if (failed) return refuse(FAILED);
  const email = accountsOf(data.user).personal?.identity_data?.email?.toLowerCase();
  if (!email) return refuse(FAILED);
  // `alumni` is left alone: only a sign-in sets it
  const saved = await db().from('profiles').update({ personal_email: email }).eq('id', data.user.id);
  if (saved.error) throw saved.error;
  await log({ actorId: data.user.id, action: 'account.link', subjectId: data.user.id });
  redirect('/profile');
}
