import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound, redirect } from 'next/navigation';
import { requireTutor } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { createMeeting } from '@/lib/meetings';
import { signedIn } from '@/lib/web';
import { ClassBuilder } from '../class-builder';
import { readMeeting } from '../fields';

async function create(form: FormData) {
  'use server';
  let id: string;
  try {
    id = await createMeeting((await requireTutor()).id, readMeeting(form));
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    redirect(`/meetings/new?error=${encodeURIComponent(e.message)}`);
  }
  redirect(`/meetings/${id}`);
}

export default async function NewMeeting({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  if (user.tutorStatus !== 'approved') notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>Host a class</h1>
      <ErrorBanner error={error} />
      <form action={create}>
        <ClassBuilder tutor={user.fullName}>
          <SubmitButton look="cta">Set sail ⛵</SubmitButton>
        </ClassBuilder>
      </form>
    </>
  );
}
