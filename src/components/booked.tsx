/** The booking moment, once: the boat drops into the water and splashes, and Gió hops. In the page, over no button. */
import { Gull } from './gull';
import { Wave } from './ocean-scene';
import { Boat } from './voyage';

/** Splash drops: where each leaves the water (from the middle of the boat), how far it flies out and how high. */
const drops = [
  { at: '-2.25rem', x: '-2.75rem', y: '-2rem' },
  { at: '-2rem', x: '-1.25rem', y: '-3.5rem' },
  { at: '2rem', x: '1.75rem', y: '-2.75rem' },
];

export function Booked() {
  return (
    <div role="status" className="sea-scene border-primary/40 bg-secondary text-secondary-foreground my-3 rounded-2xl border shadow-sm">
      <div aria-hidden="true" className="pointer-events-none relative h-32 rounded-t-[inherit] bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]">
        <span className="sea-sun absolute top-4 left-[10%] size-8 rounded-full bg-[var(--sun)] shadow-[0_0_20px_4px_var(--sun)]/50" />
        <div className="sea-splashdown absolute bottom-2.5 left-[calc(50%-2.5rem)] w-20">
          <Boat className="w-full" />
        </div>
        {/* the waves are twice as wide as the card, so they are clipped on their own, not around Gió */}
        <div className="absolute inset-x-0 bottom-0 h-9 overflow-hidden">
          <Wave className="sea-wave bottom-0 h-9! [animation-duration:8s]" fill="var(--sea-top)" />
        </div>
        {drops.map(({ at, x, y }) => (
          <svg key={at} viewBox="0 0 10 14" className="sea-splash absolute bottom-5 -ml-1.5 w-3" style={{ left: `calc(50% + ${at})`, '--x': x, '--y': y } as React.CSSProperties}>
            <path d="M5 1Q1 7 1 9a4 4 0 008 0Q9 7 5 1z" fill="#bfeaf2" stroke="var(--sea-top)" strokeWidth="1.2" />
          </svg>
        ))}
        <div className="sea-land absolute right-[8%] bottom-6">
          <Gull pose="cheer" className="size-20" />
        </div>
      </div>
      <p className="m-0 px-4 py-3 text-center text-lg font-bold">You&apos;re aboard! See you in class.</p>
    </div>
  );
}
