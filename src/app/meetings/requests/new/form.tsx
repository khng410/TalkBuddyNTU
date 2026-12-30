'use client';
import { useT } from '@/components/lang';
import { useActionState, useState } from 'react';
import { SeaAnimal } from '@/components/animals';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { joinWarning } from '@/lib/request-rules';
import { animalFor } from '@/lib/sea';
import { languageName, LANGUAGES, LEVELS } from '@/lib/tutor-options';
import { Choice } from '../../class-builder';

type Props = { action: (before: { error: string }, form: FormData) => Promise<{ error: string }>; tutors: { id: string; name: string }[]; min: string; max: string };

export function AskForm({ action, tutors, min, max }: Props) {
  const t = useT();
  const [result, send] = useActionState(action, { error: '' });
  const [language, setLanguage] = useState('');
  const [level, setLevel] = useState('');
  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()} className="bg-card grid max-w-2xl min-w-0 gap-5 rounded-2xl border p-5 shadow-sm [&_input:not([type=radio],[type=hidden])]:w-full [&>label]:w-full [&_label]:font-semibold">
      <Choice name="language" legend={t('Language', 'Ngôn ngữ')} own={t('Your own language', 'Ngôn ngữ khác')} show={(o) => languageName(o, t)} known={LANGUAGES} value={language} onChange={setLanguage} picture={(o) => <SeaAnimal kind={animalFor(o)} className="size-7" />} />
      <Choice name="level" legend={t('Level', 'Trình độ')} own={t('Your own level', 'Trình độ khác')} known={LEVELS} value={level} onChange={setLevel} />
      <label>
        {t('Topic', 'Chủ đề')}
        <input name="topic" maxLength={120} required placeholder={t('Ordering food abroad', 'Gọi món khi ở nước ngoài')} />
      </label>
      <label>
        {t('Start (Vietnam time)', 'Bắt đầu (giờ Việt Nam)')}
        <input type="datetime-local" name="startsAt" min={min} max={max} required aria-describedby="when" />
        <span id="when" className="text-muted-foreground text-sm font-normal">{t('From tomorrow to 30 days from now. The tutor cannot change it.', 'Từ ngày mai đến 30 ngày tới. Trợ giảng không đổi được giờ này.')}</span>
      </label>
      {tutors.length > 0 && (
        <label>
          {t('Tutor (optional)', 'Trợ giảng (không bắt buộc)')}
          <select name="tutor" defaultValue="" className="w-full" aria-describedby="who">
            <option value="">{t('Any tutor', 'Trợ giảng nào cũng được')}</option>
            {tutors.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <span id="who" className="text-muted-foreground text-sm font-normal">{t('We email the tutor you choose. Another tutor can still take it.', 'Chúng mình sẽ gửi email cho trợ giảng bạn chọn. Trợ giảng khác vẫn có thể nhận.')}</span>
        </label>
      )}
      <p className="bg-secondary text-secondary-foreground m-0 rounded-xl px-4 py-3 text-sm">{joinWarning(t)}</p>
      <ErrorBanner error={result.error} />
      <SubmitButton look="cta" className="h-11 justify-self-start rounded-full px-6">{t('Ask for this class', 'Gửi yêu cầu')}</SubmitButton>
    </form>
  );
}
