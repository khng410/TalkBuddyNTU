import { getT } from '@/lib/lang-server';
import { requireUser } from '@/lib/auth';
import { askableTutors, askClass } from '@/lib/requests';
import { parseVN, toInputVN } from '@/lib/time';
import { attempt, signedIn } from '@/lib/web';
import { AskForm } from './form';

async function ask(_: { error: string }, form: FormData) {
  'use server';
  const text = (key: string) => String(form.get(key) ?? '');
  return attempt('/meetings/requests/new', async () => {
    const id = await askClass((await requireUser()).id, {
      language: text('language'),
      level: text('level'),
      topic: text('topic'),
      startsAt: parseVN(text('startsAt')),
      tutorId: text('tutor') || null,
    });
    return `/meetings/requests/${id}?new=asked`;
  });
}

const DAY = 86_400_000;

export default async function NewRequest() {
  const t = await getT();
  const user = await signedIn('/meetings/requests/new');
  const now = new Date().getTime();
  return (
    <>
      <h1>{t('Ask for a class', 'Yêu cầu mở lớp')}</h1>
      <p className="max-w-prose">{t('Say what you want to practise and when. Others can join, and a tutor can take it.', 'Hãy cho biết bạn muốn luyện gì và khi nào. Bạn khác có thể tham gia, và trợ giảng có thể nhận lớp.')}</p>
      <AskForm action={ask} tutors={await askableTutors(user.id)} min={toInputVN(new Date(now + DAY + 60_000))} max={toInputVN(new Date(now + 30 * DAY))} />
    </>
  );
}
