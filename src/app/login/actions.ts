'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { log } from '@/lib/audit';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { supabaseSession } from '@/lib/session';
import { act } from '@/lib/web';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();

export async function sendCode(form: FormData) {
  const email = text(form, 'email').toLowerCase();
  await act(
    '/login',
    async () => {
      if (!/^[^@\s]+@ntu\.edu\.vn$/.test(email)) throw new AppError('Use your @ntu.edu.vn email address');
      const { error } = await (await supabaseSession()).auth.signInWithOtp({ email });
      if (error) throw new AppError('Could not send the code. Wait a minute and try again.');
    },
    `/login?step=code&email=${encodeURIComponent(email)}`,
  );
}

export async function verifyCode(form: FormData) {
  const email = text(form, 'email');
  await act(
    `/login?step=code&email=${encodeURIComponent(email)}`,
    async () => {
      const { data, error } = await (await supabaseSession()).auth.verifyOtp({ email, token: text(form, 'token'), type: 'email' });
      if (error) {
        const known = await db().from('profiles').select('id').eq('email', email.toLowerCase()).maybeSingle();
        await log({ action: 'login.failed', subjectId: known.data?.id, reason: email.toLowerCase().slice(0, 200) });
        throw new AppError('That code is wrong or has expired');
      }
      await log({ actorId: data.user!.id, action: 'login.ok', subjectId: data.user!.id });
    },
    '/',
  );
}

export async function saveName(form: FormData) {
  await act(
    '/login?step=name',
    async () => {
      const user = await requireUser();
      const fullName = text(form, 'fullName');
      if (fullName.length < 2 || fullName.length > 80) throw new AppError('Enter your full name');
      // Real names are set once; only an empty name can be filled in here.
      const { error } = await db().from('profiles').update({ full_name: fullName }).eq('id', user.id).eq('full_name', '');
      if (error) throw error;
    },
    '/',
  );
}

export async function signOut() {
  await (await supabaseSession()).auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
