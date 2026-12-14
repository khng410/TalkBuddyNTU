import { Plus } from 'lucide-react';
import Link from 'next/link';
import { ClassFacts } from '@/components/class-facts';
import { Empty } from '@/components/empty';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { listOpenMeetings, listPastMeetings } from '@/lib/meetings';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Meetings() {
  const user = await signedIn();
  const meetings = await listOpenMeetings();
  const past = await listPastMeetings(user.id);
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
      {meetings.length === 0 ? (
        <Empty title="No classes are planned yet.">Check back soon.</Empty>
      ) : (
        <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meetings.map((m) => (
            <Link
              key={m.id}
              href={`/meetings/${m.id}`}
              data-slot="card-link"
              className="bg-card hover:border-primary block min-w-0 rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
             
            >
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{m.language}</Badge>
                <Badge variant="outline">{m.level}</Badge>
                {m.status === 'live' && <Badge className="bg-cta text-cta-foreground animate-pulse">Live now</Badge>}
              </div>
              <h2 className="mt-3 mb-2 text-lg">{m.topic}</h2>
              <ClassFacts startsAt={m.starts_at} minutes={m.length_min} tutor={m.profiles.full_name} seats={`${m.seats} student seats`} />
            </Link>
          ))}
        </div>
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
        </>
      )}
    </>
  );
}
