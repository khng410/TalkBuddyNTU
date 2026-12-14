import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { getSettings, updateSettings } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function save(form: FormData) {
  'use server';
  await act('/admin/settings', async () =>
    updateSettings((await requireOwner()).id, {
      studentPoints: Number(form.get('studentPoints')),
      tutorPoints: Number(form.get('tutorPoints')),
      dailyCap: Number(form.get('dailyCap')),
    }),
  );
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await signedIn()).adminLevel !== 'owner') notFound();
  const { error } = await searchParams;
  const s = await getSettings();
  return (
    <>
      <h1>Points</h1>
      <ErrorBanner error={error} />
      <form action={save}>
        <label>Points per student <input type="number" name="studentPoints" min={0} defaultValue={s.student_points} required /></label>
        <label>Points per tutor <input type="number" name="tutorPoints" min={0} defaultValue={s.tutor_points} required /></label>
        <label>Meetings that earn points, per person per day and role <input type="number" name="dailyCap" min={0} defaultValue={s.daily_cap} required /></label>
        <SubmitButton>Save</SubmitButton>
      </form>
    </>
  );
}
