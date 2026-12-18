'use server';
import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { classPath, NEXT_COOKIE } from '@/lib/next-path';
import { supabaseSession } from '@/lib/session';

async function toGoogle(extra: { hd?: string }, formData: FormData) {
  // a shared class link comes back to the class after Google; a cookie, since Supabase only takes listed return addresses
  const next = classPath(formData.get('next'));
  if (next) (await cookies()).set(NEXT_COOKIE, next, { httpOnly: true, sameSite: 'lax', maxAge: 600, path: '/auth/callback', secure: process.env.NODE_ENV === 'production' });
  // Next checks that a server action's origin is this site; Supabase allows only listed return addresses
  const origin = (await headers()).get('origin');
  const { data, error } = await (await supabaseSession()).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback`, queryParams: { prompt: 'select_account', ...extra } },
  });
  if (error) redirect(`/login?error=${encodeURIComponent('Could not reach Google. Try again.')}`);
  redirect(data.url);
}

export async function signInWithGoogle(formData: FormData) {
  // hd only narrows Google's account list; the database is what refuses other addresses
  await toGoogle({ hd: 'ntu.edu.vn' }, formData);
}

/** For graduates: any Google account may be picked; the callback takes only a linked one. */
export async function signInAsAlumni(formData: FormData) {
  await toGoogle({}, formData);
}

export async function signOut() {
  await (await supabaseSession()).auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
