import { ErrorBanner } from '@/components/error-banner';
import { notFound, redirect } from 'next/navigation';
import { requireTutor } from '@/lib/auth';
import { createMeeting } from '@/lib/meetings';
import { MOST_PEOPLE } from '@/lib/request-rules';
import { getRequest, hostRequest, isOpen } from '@/lib/requests';
import { attempt, signedIn } from '@/lib/web';
import { ClassBuilder } from '../class-builder';
import { readMeeting } from '../fields';

async function create(_: { error: string }, form: FormData) {
  'use server';
  return attempt('/meetings/new', async () => `/meetings/${await createMeeting((await requireTutor()).id, readMeeting(form))}`);
}

async function host(id: string, _: { error: string }, form: FormData) {
  'use server';
  return attempt('/meetings/new', async () => `/meetings/${await hostRequest((await requireTutor()).id, id, readMeeting(form))}`);
}

export default async function NewMeeting({ searchParams }: { searchParams: Promise<{ error?: string; request?: string }> }) {
  const user = await signedIn();
  if (user.tutorStatus !== 'approved') notFound();
  const { error, request: id } = await searchParams;
  const request = id ? await getRequest(id) : null;
  // taken, gone or too late: its own page says which
  if (id && !(request && isOpen(request))) redirect(`/meetings/requests/${encodeURIComponent(id)}`);
  const people = request ? request.people.filter((p) => p !== user.id).length : 0;
  return (
    <>
      <h1>Host a class</h1>
      <ErrorBanner error={error} />
      {request ? (
        <>
          <p className="max-w-prose">{people > 0 && `${people === 1 ? '1 student is' : `${people} students are`} waiting. Each is booked at once, unless they have another class then or you blocked them. `}{people < MOST_PEOPLE && 'Other students can book the seats left.'}</p>
          <ClassBuilder tutor={user.fullName} action={host.bind(null, request.id)} submit="Host this class" cta agreed={{ language: request.language, level: request.level, topic: request.topic, starts_at: request.starts_at, people }} />
        </>
      ) : (
        <ClassBuilder tutor={user.fullName} action={create} submit="Publish class" cta />
      )}
    </>
  );
}
