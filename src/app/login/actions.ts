'use server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseSession } from '@/lib/session';

export async function signInWithGoogle() {
  // Next checks that a server action's origin is this site; Supabase allows only listed return addresses
  const origin = (await headers()).get('origin');
  const { data, error } = await (await supabaseSession()).auth.signInWithOAuth({
    provider: 'google',
    // hd only narrows Google's account list; the database is what refuses other addresses
    options: { redirectTo: `${origin}/auth/callback`, queryParams: { prompt: 'select_account', hd: 'ntu.edu.vn' } },
  });
  if (error) redirect(`/login?error=${encodeURIComponent('Could not reach Google. Try again.')}`);
  redirect(data.url);
}

export async function signOut() {
  await (await supabaseSession()).auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
