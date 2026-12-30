'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { finishChallenge, type Attempt } from '@/lib/challenge';
import { AppError } from '@/lib/errors';
import { said } from '@/lib/lang-server';
import { assertSessionLive } from '@/lib/web';

export type Outcome = { error: string } | { wrong: number[] } | { gift: { id: string; name: string } | null };

/** Today's challenge, done: checked on the server, then ticked. */
export async function challengeAction(attempt: Attempt): Promise<Outcome> {
  try {
    await assertSessionLive();
    const { id } = await requireUser();
    const result = await finishChallenge(id, attempt);
    if ('wrong' in result) return result;
    revalidatePath('/', 'layout');
    return { gift: result.gift && { id: result.gift.id, name: result.gift.name } };
  } catch (e) {
    if (e instanceof AppError) return { error: await said(e.message) };
    throw e;
  }
}
