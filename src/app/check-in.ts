'use server';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { checkIn } from '@/lib/streak';
import { assertSessionLive } from '@/lib/web';

/** Counts today towards the 30-day gift; null when the person may not be counted (signed out, blocked, deactivated). */
export async function checkInAction() {
  try {
    await assertSessionLive();
    const { counted, gift } = await checkIn((await requireUser()).id);
    return { counted, gift: gift && { name: gift.name, look: gift.look, type: gift.type } };
  } catch (e) {
    if (e instanceof AppError) return null;
    throw e;
  }
}
