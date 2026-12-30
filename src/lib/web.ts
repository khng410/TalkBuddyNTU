import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isBlocked } from './usable';
import { logRefusal } from './audit';
import { loadProfile, requireUser } from './auth';
import { AppError } from './errors';
import { said } from './lang-server';
import { currentUserId, liveUserId, supabaseSession } from './session';

/**
 * For actions that change things: asks the sign-in service whether the session is still live. Page views use the cheaper token check,
 * which cannot see a session cancelled elsewhere until the token expires (about an hour); this closes that window where it matters.
 */
export async function assertSessionLive() {
  if (!(await liveUserId(await supabaseSession()))) throw new AppError('Please sign in');
}

/** For pages: the signed-in user, sent to /login when there is none (with `next` to come back to after signing in), or none who came through Google. */
export async function signedIn(next?: string) {
  const user = await requireUser().catch(async (e) => {
    // a blocked person goes to their warnings, where they can appeal
    const id = e instanceof AppError ? await currentUserId() : null;
    const until = id ? (await loadProfile(id)).blockedUntil : null;
    if (isBlocked(until)) redirect('/appeal');
    // someone who has not signed in yet has done nothing wrong, so no error for them
    if (e instanceof AppError) redirect(id ? `/login?error=${encodeURIComponent(e.message)}` : next ? `/login?next=${encodeURIComponent(next)}` : '/login');
    throw e;
  });
  // only the Google sign-in fills in the name
  if (!user.fullName) redirect(`/login?error=${encodeURIComponent('Sign in with your NTU Google account')}`);
  return user;
}

/** For a form's own page: the admin pages stay in English. */
const told = async (where: string, message: string) => ({ error: where.startsWith('/admin') ? message : await said(message) });

/**
 * Like act(), but a refusal comes back to the form that asked, which keeps what was typed in it. Sending the
 * reader to ?error= would build the form again, empty. `run` may answer with where to go next.
 */
export async function attempt(back: string, run: () => Promise<string | void>): Promise<{ error: string }> {
  let next = back;
  try {
    await assertSessionLive();
    next = (await run()) || back;
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    await logRefusal(await currentUserId(), back, e.message);
    return told(back, e.message);
  }
  revalidatePath('/', 'layout');
  redirect(next);
}

/**
 * For a list that acts without leaving the page: the answer comes back to the component, which keeps what was ticked.
 * `run` answers with what to say when it worked. `refresh` false leaves the page as it is, for one small step of many.
 */
export async function answer(where: string, run: () => Promise<string>, refresh = true): Promise<{ error?: string; done?: string }> {
  try {
    await assertSessionLive();
    return { done: await run() };
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    await logRefusal(await currentUserId(), where, e.message);
    return told(where, e.message);
  } finally {
    // after a refusal too: the list may be out of date, which can be why it was refused
    if (refresh) revalidatePath('/', 'layout');
  }
}

/** For server actions: run, then go to `next`; a user-facing error goes back to `back` instead. */
export async function act(back: string, run: () => Promise<unknown>, next = back): Promise<never> {
  try {
    await assertSessionLive();
    await run();
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    await logRefusal(await currentUserId(), back, e.message);
    redirect(`${back}${back.includes('?') ? '&' : '?'}error=${encodeURIComponent(e.message)}`);
  }
  // the header (name, badge, links) lives in the layout, which is otherwise not re-rendered
  revalidatePath('/', 'layout');
  redirect(next);
}
