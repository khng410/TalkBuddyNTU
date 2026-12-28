'use server';
import { requireUser } from '@/lib/auth';
import { openLetter, setLetterAi } from '@/lib/letter';
import { answer } from '@/lib/web';
import { againWord, knowWord } from '@/lib/word-memory';
import type { Coral } from '@/lib/word-reef';

/** Opens this week's letter; `ai` is the answer to the question asked once, left out when it was answered before. */
export async function openLetterAction(ai?: boolean) {
  return answer('/my-meetings', async () => {
    const { id } = await requireUser();
    if (ai !== undefined) await setLetterAi(id, ai === true);
    await openLetter(id);
    return '';
  });
}

export async function letterAiAction(on: boolean) {
  return answer('/settings', async () => {
    await setLetterAi((await requireUser()).id, on === true);
    return '';
  });
}

/** "I know it" on one card of the word reef. Only the `last` one of a round draws the page anew. */
export async function knowWordAction(classId: string, key: string, atOnce: boolean, last: boolean) {
  let coral: Coral | undefined;
  const { error } = await answer('/my-meetings', async () => {
    coral = await knowWord((await requireUser()).id, String(classId), String(key), atOnce === true);
    return '';
  }, last === true);
  return { error, coral };
}

export async function againWordAction(classId: string, key: string) {
  return answer('/my-meetings', async () => {
    await againWord((await requireUser()).id, String(classId), String(key));
    return '';
  }, false);
}

/** Draws the page anew after a round was stopped. */
export async function freshReefAction() {
  return answer('/my-meetings', async () => '');
}
