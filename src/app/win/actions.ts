'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { photoOf } from '@/lib/photo';
import { deleteShare, setShare, shareWin, type Share } from '@/lib/shares';
import { act, assertSessionLive } from '@/lib/web';

/** The link for a win, and whether the avatar on it would be the person's own photo. */
export async function shareAction(itemId: string): Promise<{ error: string } | { share: Share; photo: boolean }> {
  try {
    await assertSessionLive();
    const { id } = await requireUser();
    const [share, photo] = await Promise.all([shareWin(id, itemId), photoOf(id)]);
    return { share, photo: !!photo?.in_use };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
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
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export async function removeAction(id: string) {
  await act('/settings', async () => deleteShare((await requireUser()).id, id));
}
