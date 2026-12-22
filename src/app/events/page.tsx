import { Empty } from '@/components/empty';
import { SeaBanner } from '@/components/sea-banner';
import { StreakCard } from '@/components/streak-card';
import { Badge } from '@/components/ui/badge';
import { comingEvents } from '@/lib/events';
import { dayVN, formatDay } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Events() {
  const user = await signedIn();
  const events = await comingEvents();
  const today = dayVN(new Date());
  return (
    <>
      <div className="relative mb-4 h-36 overflow-hidden rounded-2xl border bg-[#f7f1e1] sm:h-44 dark:bg-[#102a45]">
        <SeaBanner />
      </div>
      <h1>Events</h1>
      <StreakCard days={user.streak} />
      {events.length === 0 ? (
        <Empty title="No other events right now." />
      ) : (
        events.map((e) => (
          <article key={e.id} className="bg-card text-card-foreground my-4 grid justify-items-start gap-2 rounded-2xl border p-5 shadow-sm">
            {e.starts_on <= today ? <Badge>On now, until {formatDay(e.ends_on)}</Badge> : <Badge variant="secondary">From {formatDay(e.starts_on)}</Badge>}
            <h2 className="m-0 text-lg wrap-anywhere">{e.title}</h2>
            <p className="m-0 max-w-prose whitespace-pre-line wrap-anywhere">{e.body}</p>
          </article>
        ))
      )}
    </>
  );
}
