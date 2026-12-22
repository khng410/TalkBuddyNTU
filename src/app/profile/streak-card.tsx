import { Gift } from 'lucide-react';

/** How far along the 30 days in a row are. The dots only repeat what the words say. */
export function StreakCard({ days }: { days: number }) {
  const done = Math.min(days, 30);
  return (
    <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">30-day gift</h2>
      <p className="m-0 font-semibold tabular-nums">Day {done} of 30</p>
      <div aria-hidden="true" className="my-3 grid max-w-xs grid-cols-10 justify-items-center gap-y-2">
        {Array.from({ length: 29 }, (_, i) => (
          <span key={i} className={`size-4 self-center rounded-full border ${i < done ? 'bg-primary border-primary' : 'border-muted-foreground'}`} />
        ))}
        <Gift className={`size-5 ${done === 30 ? 'text-primary' : 'text-muted-foreground'}`} />
      </div>
      <p className="m-0">
        {done === 30
          ? '30 days done. Your gift arrives as soon as a new one is ready.'
          : 'Open TalkBuddyNTU 30 days in a row to get an item you cannot buy. Missing a day starts again.'}
      </p>
    </section>
  );
}
