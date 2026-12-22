import { ErrorBanner } from '@/components/error-banner';
import { notFound } from 'next/navigation';
import { requireTutor } from '@/lib/auth';
import { createMeeting } from '@/lib/meetings';
import { attempt, signedIn } from '@/lib/web';
import { ClassBuilder } from '../class-builder';
import { readMeeting } from '../fields';

async function create(_: { error: string }, form: FormData) {
  'use server';
  return attempt('/meetings/new', async () => `/meetings/${await createMeeting((await requireTutor()).id, readMeeting(form))}`);
}

export default async function NewMeeting({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  if (user.tutorStatus !== 'approved') notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>Host a class</h1>
      <ErrorBanner error={error} />
      <ClassBuilder tutor={user.fullName} action={create} submit="Publish class" cta />
    </>
  );
}
