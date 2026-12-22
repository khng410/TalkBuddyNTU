import { Gift } from 'lucide-react';

/** One dot a day and the gift at the end. They only repeat what the words beside them say. */
export function StreakDots({ done }: { done: number }) {
  return (
    <div aria-hidden="true" className="my-3 grid max-w-xs grid-cols-10 justify-items-center gap-y-2">
      {Array.from({ length: 29 }, (_, i) => (
        <span key={i} className={`size-4 self-center rounded-full border ${i < done ? 'bg-primary border-primary' : 'border-muted-foreground'}`} />
      ))}
      <Gift className={`size-5 ${done === 30 ? 'text-primary' : 'text-muted-foreground'}`} />
    </div>
  );
}

/** How far along the 30 days in a row are. */
export function StreakCard({ days }: { days: number }) {
  const done = Math.min(days, 30);
  return (
    <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">30-day gift</h2>
      <p className="m-0 font-semibold tabular-nums">Day {done} of 30</p>
      <StreakDots done={done} />
      <p className="m-0">
        {done === 30
          ? '30 days done. Your gift is on its way.'
          : 'Open TalkBuddyNTU 30 days in a row to get an item you cannot buy. Missing a day starts again.'}
      </p>
    </section>
  );
}
