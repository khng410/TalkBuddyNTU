import type { Application } from '@/lib/tutor';

/** What an applicant sent, as they and the admins read it. */
export function Answers({ userId, details }: { userId: string; details: Application }) {
  return (
    <dl className="grid gap-1 [&_dd]:m-0 [&_dd]:mb-2 [&_dd]:wrap-break-word [&_dt]:font-semibold">
      <dt>Major or faculty</dt>
      <dd>{details.major}</dd>
      <dt>Year</dt>
      <dd>{details.year === 'lecturer' ? 'Lecturer' : `Year ${details.year}`}</dd>
      <dt>Languages</dt>
      <dd>{details.languages.map((l) => `${l.language} (${l.level})`).join(', ')}</dd>
      <dt>Certificate and score</dt>
      <dd>{details.certificate || 'None'}</dd>
      <dt>Why they want to tutor</dt>
      <dd className="whitespace-pre-line">{details.why}</dd>
      {details.hasPhoto && (
        <>
          <dt>Certificate photo</dt>
          <dd>
            {/* a private picture from our own route: next/image would have to fetch it without the sign-in */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={`/api/tutor-photo/${userId}`} target="_blank" rel="noopener"><img src={`/api/tutor-photo/${userId}`} alt="Certificate" className="max-h-80 max-w-full rounded-lg border" /><span className="sr-only"> (opens in a new tab)</span></a>
          </dd>
        </>
      )}
    </dl>
  );
}
