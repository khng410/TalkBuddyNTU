'use server';
import { requireUser } from '@/lib/auth';
import { buy, equip, takeOff as takeOffItem } from '@/lib/shop';
import { readChoices, writeChoices } from '@/lib/shop-view';
import { act } from '@/lib/web';

/**
 * Runs it and goes back to the shop as it was. The browser sends its choices as text; the address is built here from what
 * that text parses to, never taken as given, so it can only ever be /shop?... with the shop's own keys.
 */
async function inShop(choices: string, run: (userId: string) => Promise<unknown>) {
  // only for the address: someone signed out or blocked is refused inside act(), which logs it and says why
  const isTutor = (await requireUser().catch(() => null))?.tutorStatus === 'approved';
  const query = writeChoices(readChoices(choices, isTutor), isTutor);
  await act(query ? `/shop?${query}` : '/shop', async () => run((await requireUser()).id));
}
export async function purchase(choices: string, itemId: string) {
  await inShop(choices, (userId) => buy(userId, itemId));
}
export async function takeOff(choices: string, itemId: string) {
  await inShop(choices, (userId) => takeOffItem(userId, itemId));
}
export async function wear(choices: string, itemId: string) {
  await inShop(choices, (userId) => equip(userId, itemId));
}
