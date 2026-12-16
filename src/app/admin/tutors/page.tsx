import { notFound } from 'next/navigation';
import { Answers } from '@/app/tutor/apply/answers';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { requireAdmin } from '@/lib/auth';
import { formatVN } from '@/lib/time';
import { approveTutor, declineTutor, listApplications } from '@/lib/tutor';
import { act, signedIn } from '@/lib/web';

async function approve(userId: string) {
  'use server';
  await act('/admin/tutors', async () => approveTutor((await requireAdmin()).id, userId));
}

async function decline(userId: string, form: FormData) {
  'use server';
  await act('/admin/tutors', async () => declineTutor((await requireAdmin()).id, userId, String(form.get('reason') ?? '')));
}

export default async function Applications({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { error } = await searchParams;
  const waiting = await listApplications(me.id);
  return (
    <>
      <h1>Tutor applications</h1>
      <ErrorBanner error={error} />
      {waiting.length === 0 && <p>No applications are waiting.</p>}
      <div className="grid max-w-2xl gap-4">
        {waiting.map((a) => (
          <section key={a.userId} className="bg-card rounded-2xl border p-5 shadow-sm">
            <h2 className="mt-0 mb-1 wrap-break-word">{a.name}</h2>
            <p className="text-muted-foreground mt-0 text-sm wrap-break-word">
              {a.email}
              {a.details && ` · sent ${formatVN(a.details.submittedAt)}`}
            </p>
            {a.details ? <Answers userId={a.userId} details={a.details} /> : <p>No details yet.</p>}
            {a.userId === me.id ? (
              <p>Another admin has to decide your own application.</p>
            ) : (
              <>
                <form action={approve.bind(null, a.userId)}><SubmitButton>Approve</SubmitButton></form>
                <form action={decline.bind(null, a.userId)}>
                  <label>Reason for declining <textarea name="reason" maxLength={500} rows={2} required /></label>
                  <SubmitButton look="danger">Decline</SubmitButton>
                </form>
              </>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
