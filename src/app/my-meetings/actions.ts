'use server';
import { requireUser } from '@/lib/auth';
import { openLetter, setLetterAi } from '@/lib/letter';
import { answer } from '@/lib/web';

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
