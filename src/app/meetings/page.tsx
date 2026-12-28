import Link from 'next/link';
import { SeaAnimal } from '@/components/animals';
import { ClassFacts } from '@/components/class-facts';
import { Empty } from '@/components/empty';
import { Pager } from '@/components/pager';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { paged } from '@/lib/paging';
import { bookedIds, listOpenMeetings, listPastMeetings, seatsTaken } from '@/lib/meetings';
import { animalFor, seatsLeft } from '@/lib/sea';
import { formatVN } from '@/lib/time';
import { countRequests } from '@/lib/requests';
import { toPractise } from '@/lib/practice';
import { signedIn } from '@/lib/web';
import { nearestClass } from '@/lib/room-clock';
import { RoomDoor } from './[id]/room-door';
import { Head } from './head';
import { HostButton } from './host-button';

export default async function Meetings({ searchParams }: { searchParams: Promise<{ page?: string; language?: string; level?: string }> }) {
  const user = await signedIn();
  const { page: asked, language, level } = await searchParams;
  const [meetings, everyPast, booked, requests, practise] = await Promise.all([listOpenMeetings(), listPastMeetings(user.id), bookedIds(user.id), countRequests(), toPractise(user.id)]);
  const mine = meetings.filter((m) => booked.has(m.id) || m.tutor_id === user.id);
  const now = new Date().getTime();
  const next = nearestClass(mine, now);
  const { rows: past, page, pages } = paged(everyPast, asked, 10);
  const filters = [
    { name: 'language', label: 'Language', chosen: language, all: [...new Set(meetings.map((m) => m.language as string))].sort() },
    { name: 'level', label: 'Level', chosen: level, all: [...new Set(meetings.map((m) => m.level as string))].sort() },
  ];
  const shown = meetings.filter((m) => (!language || m.language === language) && (!level || m.level === level));
  // ponytail: one count per card (at most 100); one grouped query if the list gets slow
  const taken = await Promise.all(shown.map((m) => seatsTaken(m.id)));
  return (
    <>
      <Head on="classes" requests={requests}>
        {user.tutorStatus === 'approved' && <HostButton nextStartsAt={next?.starts_at} serverNow={now} />}
      </Head>
      {mine.length > 0 && (
        <section aria-labelledby="next" className="bg-card border-primary my-4 rounded-2xl border-2 p-4">
          <h2 id="next" className="m-0 text-lg">{mine.length === 1 ? 'Your next class' : 'Your next classes'}</h2>
          <ul className="m-0 mt-2 grid list-none gap-1 p-0">
            {mine.map((m) => (
              <li key={m.id}>
                <Link href={`/meetings/${m.id}`} className="font-bold">{m.topic}</Link>, {formatVN(m.starts_at)}
                {m.tutor_id === user.id && ' (you host)'}
                {m === next && <div className={mine.length > 1 ? 'mt-2 mb-3' : 'mt-2'}><RoomDoor meetingId={m.id} startsAt={m.starts_at} serverNow={now} /></div>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {practise && (
        <Section title="Practise from your class" className="flex flex-wrap items-center justify-between gap-3 [&>h2]:mb-0 [&>h2]:w-full">
          <p className="m-0 min-w-0 flex-[1_1_14rem] wrap-anywhere">
            <strong>{practise.topic}</strong>: {practise.cards === 1 ? '1 card' : `${practise.cards} cards`} from your tutor&apos;s notes.
          </p>
          <Button asChild className="h-11 rounded-full px-5 font-bold">
            <Link href={`/meetings/${practise.id}#practise`}>Practise</Link>
          </Button>
        </Section>
      )}
      {/* only once there is something to choose between; a plain GET form, so it works as a link too */}
      {(language || level || filters.some((f) => f.all.length > 1)) && (
        <form method="get" role="search" aria-label="Filter classes" className="my-4 flex flex-wrap items-end gap-3">
          {filters.map((f) => (
            <label key={f.name}>
              {f.label}
              {/* keyed by the choice, so "Show all" also resets the box */}
              <select key={f.chosen ?? ''} name={f.name} defaultValue={f.chosen ?? ''}>
                <option value="">All</option>
                {f.all.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
          <Button type="submit" variant="outline" className="h-11 rounded-full px-4">Filter</Button>
          {(language || level) && <Link href="/meetings" className="py-3 text-sm font-semibold">Show all</Link>}
        </form>
      )}
      {meetings.length === 0 ? (
        <Empty title="No classes are planned yet."><Link href="/meetings/requests/new" className="inline-block p-3 font-bold">Ask for a class</Link> <Link href="/speak" className="inline-block p-3 font-bold">Talk with Gió now</Link></Empty>
      ) : shown.length === 0 ? (
        <Empty title="No class matches."><Link href="/meetings" className="inline-block p-3">Show all classes</Link> <Link href="/meetings/requests/new" className="inline-block p-3">Ask for a class</Link></Empty>
      ) : (
        <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((m, i) => (
            <Link
              key={m.id}
              href={`/meetings/${m.id}`}
              data-slot="card-link"
              className="group bg-card hover:border-primary relative block min-w-0 rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{m.language}</Badge>
                <Badge variant="outline">{m.level}</Badge>
                {booked.has(m.id) && <Badge>Booked ✓</Badge>}
                {m.status === 'live' && <Badge className="bg-cta text-cta-foreground animate-pulse">Live now</Badge>}
              </div>
              <h2 className="mt-3 mb-2 text-lg wrap-break-word">{m.topic}</h2>
              {/* the animal swims in the corner beside the short lines, so badges and title keep the full width */}
              <div className="pr-16">
                <ClassFacts startsAt={m.starts_at} minutes={m.length_min} tutor={m.profiles.full_name} seats={seatsLeft(m.seats, taken[i])} />
              </div>
              <SeaAnimal kind={animalFor(m.language)} className="pointer-events-none absolute right-4 bottom-4 size-14 group-hover:animate-[sea-bob_1.6s_ease-in-out_infinite]" />
            </Link>
          ))}
        </div>
      )}
      {!user.personalEmail && (
        <p className="text-muted-foreground text-sm">
          <Link href="/settings">Graduating one day? Link a personal account to keep your points and items.</Link>
        </p>
      )}
      {past.length > 0 && (
        <>
          <h2>Your past classes</h2>
          <ul>
            {past.map((m) => (
              <li key={m.id}>
                <Link href={`/meetings/${m.id}`}>{m.topic}</Link>, {formatVN(m.starts_at)}
                {m.status === 'cancelled' && ' (cancelled)'}
              </li>
            ))}
          </ul>
          <Pager base="/meetings" page={page} pages={pages} />
        </>
      )}
    </>
  );
}
