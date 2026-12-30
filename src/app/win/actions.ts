'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { said } from '@/lib/lang-server';
import { deleteShare, setShare, shareWin, type Share } from '@/lib/shares';
import { act, assertSessionLive } from '@/lib/web';

/** The link for a win, as it stands now. */
export async function shareAction(itemId: string): Promise<{ error: string } | { share: Share }> {
  try {
    await assertSessionLive();
    const { id } = await requireUser();
    return { share: await shareWin(id, itemId) };
  } catch (e) {
    if (e instanceof AppError) return { error: await said(e.message) };
    throw e;
  }
}

export async function showAction(id: string, show: { name: boolean; avatar: boolean }): Promise<{ error?: string }> {
  try {
    await assertSessionLive();
    await setShare((await requireUser()).id, id, show);
    revalidatePath('/settings');
    return {};
  } catch (e) {
    if (e instanceof AppError) return { error: await said(e.message) };
    throw e;
  }
}

export async function removeAction(id: string) {
  await act('/settings', async () => deleteShare((await requireUser()).id, id));
}
