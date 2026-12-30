'use client';
import { useT } from '@/components/lang';
import { useActionState } from 'react';
import { ErrorBanner } from '@/components/error-banner';
import { PhotoInput } from '@/components/photo-input';
import { SubmitButton } from '@/components/submit';
import type { Application } from '@/lib/tutor';
import { LANGUAGES, languageName, LEVELS, tutorRules, YEARS } from '@/lib/tutor-options';

type Send = (before: { error: string }, form: FormData) => Promise<{ error: string }>;

export function ApplyForm({ old, action }: { old: Application | null; action: Send }) {
  const t = useT();
  const [result, send] = useActionState(action, { error: '' });
  const other = old?.languages.find((l) => !LANGUAGES.includes(l.language));
  const levelOf = (language: string) => (language === 'Other' ? other : old?.languages.find((l) => l.language === language))?.level ?? '';

  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()} className="bg-card grid max-w-2xl gap-5 rounded-2xl border p-5 shadow-sm [&_label]:font-semibold max-sm:[&_input[name=certificate]]:w-full max-sm:[&_input[name=major]]:w-full">
      <label>
        {t('Major or faculty', 'Ngành hoặc khoa')}
        <input name="major" defaultValue={old?.major} maxLength={120} required />
      </label>
      <label>
        {t('Year of study', 'Năm học')}
        <select name="year" defaultValue={old?.year ?? ''} required>
          <option value="" disabled>{t('Choose one', 'Chọn một mục')}</option>
          {YEARS.map((y) => <option key={y} value={y}>{y === 'lecturer' ? t('I am a lecturer', 'Tôi là giảng viên') : t(`Year ${y}`, `Năm ${y}`)}</option>)}
        </select>
      </label>
      <fieldset className="grid gap-2 border-0 p-0">
        <legend className="mb-1.5 font-semibold">{t('Languages you can teach, and your level', 'Ngôn ngữ bạn dạy được và trình độ của bạn')}</legend>
        {[...LANGUAGES, 'Other'].map((language) => (
          <div key={language} className="row">
            <label className="row min-w-28">
              <input type="checkbox" name="language" value={language} defaultChecked={language === 'Other' ? !!other : !!levelOf(language)} />
              {language === 'Other' ? t('Other', 'Khác') : languageName(language, t)}
            </label>
            {language === 'Other' && <input name="otherLanguage" aria-label={t('Name of the other language', 'Tên ngôn ngữ khác')} placeholder={t('Which language?', 'Ngôn ngữ nào?')} defaultValue={other?.language} maxLength={40} />}
            <select name={`level-${language}`} aria-label={t(`Your level in ${language === 'Other' ? 'the other language' : language}`, `Trình độ ${language === 'Other' ? 'ngôn ngữ khác' : languageName(language, t)} của bạn`)} defaultValue={levelOf(language)}>
              <option value="">{t('Level', 'Trình độ')}</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        ))}
      </fieldset>
      <label>
        {t('Certificate and score (optional)', 'Chứng chỉ và điểm (không bắt buộc)')}
        <input name="certificate" defaultValue={old?.certificate} maxLength={200} placeholder="IELTS 7.0, HSK 5…" />
      </label>
      <div className="grid gap-1">
        <span className="font-semibold">{t('Photo of the certificate (optional)', 'Ảnh chứng chỉ (không bắt buộc)')}</span>
        <PhotoInput required={false} max={1600} label={t('Photo of the certificate (optional)', 'Ảnh chứng chỉ (không bắt buộc)')} />
        <span className="text-muted-foreground text-sm">{t('Only admins see it. It is deleted after the decision.', 'Chỉ quản trị viên xem được. Ảnh bị xóa sau khi có quyết định.')}</span>
      </div>
      <label className="max-w-none!">
        {t('Why do you want to tutor?', 'Vì sao bạn muốn làm trợ giảng?')}
        <textarea className="max-w-none!" name="why" defaultValue={old?.why} maxLength={1000} rows={4} required />
      </label>
      <div>
        <p className="mt-0 mb-1 font-semibold">{t('Tutor rules', 'Quy định cho trợ giảng')}</p>
        <ul className="mt-0 list-disc pl-5">{tutorRules(t).map((rule) => <li key={rule}>{rule}</li>)}</ul>
        <label className="row">
          <input type="checkbox" name="agreed" required /> {t('I agree to these rules', 'Tôi đồng ý với các quy định này')}
        </label>
      </div>
      <ErrorBanner error={result.error} />
      <SubmitButton look="cta" className="justify-self-start">{t('Send application', 'Gửi đơn')}</SubmitButton>
    </form>
  );
}
