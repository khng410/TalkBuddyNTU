import { notFound } from 'next/navigation';
import { ErrorBanner } from '@/components/error-banner';
import { Fold } from '@/components/fold';
import { SubmitButton } from '@/components/submit';
import { requireOwner } from '@/lib/auth';
import { allEvents, deleteEvent, saveEvent } from '@/lib/events';
import { dayVN, formatDay } from '@/lib/time';
import { act, attempt, signedIn } from '@/lib/web';
import { EventForm } from './form';

async function save(id: string | null, _before: { error: string }, form: FormData) {
  'use server';
  const text = (name: string) => String(form.get(name) ?? '');
  return attempt('/admin/events', async () =>
    saveEvent((await requireOwner()).id, { title: text('title'), body: text('body'), startsOn: text('startsOn'), endsOn: text('endsOn') }, id ?? undefined),
  );
}

async function remove(id: string) {
  'use server';
  await act('/admin/events', async () => deleteEvent((await requireOwner()).id, id));
}

export default async function ManageEvents({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await signedIn()).adminLevel !== 'owner') notFound();
  const { error } = await searchParams;
  const events = await allEvents();
  const today = dayVN(new Date());
  return (
    <>
      <h1>Manage events</h1>
      <ErrorBanner error={error} />
      {/* the key empties the form once an event is added */}
      <EventForm key={events.length} action={save.bind(null, null)} />
      {events.map((e) => (
        <Fold key={e.id} title={e.title} hint={`${formatDay(e.starts_on)} to ${formatDay(e.ends_on)}${e.ends_on < today ? ' · ended' : ''}`}>
          <EventForm old={e} action={save.bind(null, e.id)} />
          <form action={remove.bind(null, e.id)} className="m-0">
            <SubmitButton look="danger" confirm={`Delete "${e.title}"?`}>Delete</SubmitButton>
          </form>
        </Fold>
      ))}
    </>
  );
}
