import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { getSettings } from '@/lib/shop';
import { applicationOf, submitApplication } from '@/lib/tutor';
import { act, attempt, signedIn } from '@/lib/web';
import { requireUser } from '@/lib/auth';
import { listBlocked, unblock } from '@/lib/safety';
import { Answers } from './answers';
import { ApplyForm } from './form';

async function apply(_: { error: string }, form: FormData) {
  'use server';
  return attempt('/tutor/apply', async () => {
    const field = (name: string) => String(form.get(name) ?? '');
    const photo = form.get('photo');
    await submitApplication(
      (await requireUser()).id,
      {
        major: field('major'),
        year: field('year'),
        languages: form.getAll('language').map(String).map((l) => ({ language: l === 'Other' ? field('otherLanguage') : l, level: field(`level-${l}`) })),
        certificate: field('certificate'),
        why: field('why'),
        agreed: form.get('agreed') === 'on',
      },
      photo instanceof File && photo.size > 0 ? Buffer.from(await photo.arrayBuffer()) : undefined,
    );
  });
}

async function unblockStudent(studentId: string) {
  'use server';
  await act('/tutor/apply', async () => unblock((await requireUser()).id, studentId));
}

export default async function Apply({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { error } = await searchParams;
  const blocked = user.tutorStatus === 'approved' ? await listBlocked(user.id) : [];
  const [sent, settings] = await Promise.all([applicationOf(user.id), getSettings()]);
  return (
    <>
      <h1>Tutoring</h1>
      <ErrorBanner error={error} />
      {user.tutorStatus === 'approved' && <p>You are an approved tutor.</p>}
      {user.tutorStatus !== 'approved' && (
        <p>
          Tutors host small online speaking classes. You earn {settings.tutor_points} points for each class that counts, to spend in the tutor shop.
          Tutors are students or lecturers in a foreign-language major, and an admin approves each one.
        </p>
      )}
      {user.tutorStatus === 'none' && sent?.declineReason && <p className="error">Your last application was not approved: {sent.declineReason}</p>}
      {user.tutorStatus === 'pending' && sent && (
        <>
          <p><strong>Waiting for review.</strong> We will email you.</p>
          <Answers userId={user.id} details={sent} />
        </>
      )}
      {user.tutorStatus === 'pending' && !sent && <p>Please add your details so an admin can review you.</p>}
      {(user.tutorStatus === 'none' || (user.tutorStatus === 'pending' && !sent)) && <ApplyForm old={sent} action={apply} />}
      {blocked.length > 0 && (
        <>
          <h2>Blocked students</h2>
          <ul>
            {blocked.map((s) => (
              <li key={s.id} className="row justify-between">
                {s.name}
                <form action={unblockStudent.bind(null, s.id)}><SubmitButton look="quiet">Unblock</SubmitButton></form>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
