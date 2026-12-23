import { redirect } from 'next/navigation';
import { accountsOf, savePersonal } from '@/lib/accounts';
import { currentUserId, supabaseSession } from '@/lib/session';

const FAILED = 'That account could not be linked';
const TAKEN = 'Could not be linked because this Google account is already linked to another NTU account';

/** Back to the settings with a fixed message. The person stays signed in. */
function refuse(message: string): never {
  redirect(`/settings?error=${encodeURIComponent(message)}`);
}

/** Where Google returns to after linking a personal account. */
export async function GET(request: Request): Promise<never> {
  const params = new URL(request.url).searchParams;
  // an account of another person, or a second one of a kind, arrives here as a provider error
  const error = params.get('error');
  if (error === 'access_denied') return refuse('Linking was cancelled');
  if (error) return refuse(params.get('error_code') === 'identity_already_exists' ? TAKEN : FAILED);
  const code = params.get('code');
  if (!code) redirect('/settings');

  // only someone already signed in can link: a code must not sign a visitor in
  const userId = await currentUserId();
  if (!userId) redirect('/login');

  const { auth } = await supabaseSession();
  const { data, error: failed } = await auth.exchangeCodeForSession(code);
  if (failed) {
    // the link itself may have worked (used code, missing cookie)
    const { user } = (await auth.getUser()).data;
    if (user && (await savePersonal(userId, accountsOf(user).personal))) redirect('/settings');
    return refuse(FAILED);
  }
  if (data.user.id !== userId) {
    await auth.signOut({ scope: 'local' });
    redirect('/login');
  }
  if (!(await savePersonal(userId, accountsOf(data.user).personal))) return refuse(FAILED);
  redirect('/settings');
}
