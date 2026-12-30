'use server';
import { cookies } from 'next/headers';
import { LANG_COOKIE, langFrom } from '@/lib/lang';

/** Written by the server: Safari forgets a cookie written by a script after 7 days. Next draws the page again by itself. */
export async function chooseLang(lang: string) {
  (await cookies()).set(LANG_COOKIE, langFrom(lang), { path: '/', maxAge: 365 * 86400, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
}
