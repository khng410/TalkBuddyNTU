import { EN, type T } from '@/lib/lang';
import type { Application } from '@/lib/tutor';
import { languageName } from '@/lib/tutor-options';

/** What an applicant sent, as they and the admins read it. */
export function Answers({ userId, details, t = EN }: { userId: string; details: Application; t?: T }) {
  return (
    <dl className="grid gap-1 [&_dd]:m-0 [&_dd]:mb-2 [&_dd]:wrap-break-word [&_dt]:font-semibold">
      <dt>{t('Major or faculty', 'Ngành hoặc khoa')}</dt>
      <dd>{details.major}</dd>
      <dt>{t('Year', 'Năm học')}</dt>
      <dd>{details.year === 'lecturer' ? t('Lecturer', 'Giảng viên') : t(`Year ${details.year}`, `Năm ${details.year}`)}</dd>
      <dt>{t('Languages', 'Ngôn ngữ')}</dt>
      <dd>{details.languages.map((l) => `${languageName(l.language, t)} (${l.level})`).join(', ')}</dd>
      <dt>{t('Certificate and score', 'Chứng chỉ và điểm')}</dt>
      <dd>{details.certificate || t('None', 'Không có')}</dd>
      <dt>{t('Why they want to tutor', 'Lý do muốn làm trợ giảng')}</dt>
      <dd className="whitespace-pre-line">{details.why}</dd>
      {details.hasPhoto && (
        <>
          <dt>{t('Certificate photo', 'Ảnh chứng chỉ')}</dt>
          <dd>
            {/* a private picture from our own route: next/image would have to fetch it without the sign-in */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={`/api/tutor-photo/${userId}`} target="_blank" rel="noopener"><img src={`/api/tutor-photo/${userId}`} alt={t('Certificate', 'Chứng chỉ')} className="max-h-80 max-w-full rounded-lg border" /><span className="sr-only"> {t('(opens in a new tab)', '(mở trong thẻ mới)')}</span></a>
          </dd>
        </>
      )}
    </dl>
  );
}
