'use server';
import { logRefusal } from '@/lib/audit';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { said } from '@/lib/lang-server';
import type { Rarity } from '@/lib/rarity';
import { currentUserId } from '@/lib/session';
import { assertSessionLive } from '@/lib/web';
import { spin } from '@/lib/wheel';

/** Only what the wheel needs to show: the spin is already decided and recorded when this comes back. */
export type SpinOutcome =
  | { error: string }
  | { prize: { rarity: Rarity; duplicate: boolean; id: string; name: string; look: string; type: string; luckyGained: number } };

/** Returns the result instead of redirecting (as act() would), so the wheel can turn first and show it after. */
export async function spinAction(role: string, key: string): Promise<SpinOutcome> {
  try {
    if (role !== 'student' && role !== 'tutor') throw new AppError('Choose a wheel');
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key)) throw new AppError('Reload the page and spin again');
    await assertSessionLive();
    const r = await spin((await requireUser()).id, role, key);
    return { prize: { rarity: r.rarity, duplicate: r.duplicate, id: r.item.id, name: r.item.name, look: r.item.look, type: r.item.type, luckyGained: r.lucky_gained } };
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    await logRefusal(await currentUserId(), '/wheel', e.message);
    return { error: await said(e.message) };
  }
}
