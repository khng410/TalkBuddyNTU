import { notFound, redirect } from 'next/navigation';
import { requireTutor } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { createMeeting } from '@/lib/meetings';
import { signedIn } from '@/lib/web';
import { MeetingFields, readMeeting } from '../fields';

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
  if ((await signedIn()).tutorStatus !== 'approved') notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>Host a meeting</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <form action={create}>
        <MeetingFields />
        <button>Create</button>
      </form>
    </>
  );
}
