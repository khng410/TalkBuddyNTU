import { Plus } from 'lucide-react';
import Link from 'next/link';
import { SeaAnimal } from '@/components/animals';
import { ClassFacts } from '@/components/class-facts';
import { Empty } from '@/components/empty';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { paged } from '@/lib/paging';
import { bookedIds, listOpenMeetings, listPastMeetings, seatsTaken } from '@/lib/meetings';
import { animalFor, seatsLeft } from '@/lib/sea';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Meetings({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await signedIn();
  const { page: asked } = await searchParams;
  const [meetings, everyPast, booked] = await Promise.all([listOpenMeetings(), listPastMeetings(user.id), bookedIds(user.id)]);
  const mine = meetings.filter((m) => booked.has(m.id) || m.tutor_id === user.id);
  const { rows: past, page, pages } = paged(everyPast, asked, 10);
  // ponytail: one count per card (at most 100); one grouped query if the list gets slow
  const taken = await Promise.all(meetings.map((m) => seatsTaken(m.id)));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0">Classes</h1>
        {user.tutorStatus === 'approved' && (
          <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 h-10 rounded-full px-5 font-bold">
            <Link href="/meetings/new">
              <Plus /> Host a new class
            </Link>
          </Button>
        )}
      </div>
      {mine.length > 0 && (
        <section aria-labelledby="next" className="bg-card border-primary my-4 rounded-2xl border-2 p-4">
          <h2 id="next" className="m-0 text-lg">Your next classes</h2>
          <ul className="m-0 mt-2 grid list-none gap-1 p-0">
            {mine.map((m) => (
              <li key={m.id}>
                <Link href={`/meetings/${m.id}`} className="font-bold">{m.topic}</Link>, {formatVN(m.starts_at)}
                {m.tutor_id === user.id && ' (you host)'}
              </li>
            ))}
          </ul>
        </section>
      )}
      {meetings.length === 0 ? (
        <Empty title="No classes are planned yet.">Check back soon.</Empty>
      ) : (
        <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meetings.map((m, i) => (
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
          <Link href="/profile">Graduating one day? Link a personal account to keep your points and items.</Link>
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
