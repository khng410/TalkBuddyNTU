'use server';
import { requireUser } from '@/lib/auth';
import { challengeState } from '@/lib/challenge';
import { AppError } from '@/lib/errors';
import { checkIn, streakOf } from '@/lib/streak';
import { assertSessionLive } from '@/lib/web';

/** Counts today towards the 30-day gift; null when the person may not be counted (signed out, blocked, deactivated). */
export async function checkInAction() {
  try {
    await assertSessionLive();
    const { id } = await requireUser();
    const { counted, gift } = await checkIn(id);
    const [days, { ticks }] = await Promise.all([streakOf(id), challengeState(id)]);
    return { counted, days, ticks, gift: gift && { id: gift.id, name: gift.name, look: gift.look, type: gift.type } };
  } catch (e) {
    if (e instanceof AppError) return null;
    throw e;
  }
}
