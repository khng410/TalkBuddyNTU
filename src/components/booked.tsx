/** The booking moment, once: the boat drops into the water and splashes, and Gió hops. In the page, over no button. */
import { getT } from '@/lib/lang-server';
import { Gull } from './gull';
import { Wave } from './ocean-scene';
import { Boat } from './voyage';

/** Splash drops: where each leaves the water (from the middle of the boat), how far it flies out and how high. */
const drops = [
  { at: '-2.25rem', x: '-2.75rem', y: '-2rem', tilt: -40 },
  { at: '-2rem', x: '-1.5rem', y: '-3.5rem', tilt: -20 },
  { at: '2rem', x: '1.5rem', y: '-3.5rem', tilt: 20 },
  { at: '2.25rem', x: '2.75rem', y: '-2rem', tilt: 40 },
];

export async function Booked() {
  const t = await getT();
  return (
    <div role="status" className="sea-scene border-primary/40 bg-secondary text-secondary-foreground my-3 rounded-2xl border shadow-sm">
      <div aria-hidden="true" className="pointer-events-none relative h-32 md:h-40 rounded-t-[inherit] bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]">
        <span className="sea-sun absolute top-4 left-[10%] size-8 rounded-full bg-[var(--sun)] shadow-[0_0_20px_4px_var(--sun)]/50" />
        <div className="sea-splashdown absolute bottom-3.5 left-[calc(50%-2.5rem)] w-20 md:left-[calc(50%-3.5rem)] md:w-28">
          <div className="sea-afloat">
            <Boat className="w-full" />
          </div>
        </div>
        {/* the waves are twice as wide as the card, so they are clipped on their own, not around Gió */}
        <div className="absolute inset-x-0 bottom-0 h-9 overflow-hidden">
          <Wave className="sea-wave bottom-0 h-9! [animation-duration:8s]" fill="var(--sea-top)" />
        </div>
        {drops.map(({ at, x, y, tilt }) => (
          <svg key={at} viewBox="0 0 10 14" className="sea-splash absolute bottom-6 -ml-2 w-4 overflow-visible" style={{ left: `calc(50% + ${at})`, '--x': x, '--y': y } as React.CSSProperties}>
            <path d="M5 1Q1 7 1 9a4 4 0 008 0Q9 7 5 1z" transform={`rotate(${tilt} 5 8)`} fill="#bfeaf2" stroke="var(--sea-top)" strokeWidth="1.2" />
          </svg>
        ))}
        <div className="sea-land absolute right-[8%] bottom-6 md:right-[16%]">
          <Gull pose="cheer" className="size-20 md:size-28" />
        </div>
      </div>
      <p className="m-0 px-4 py-3 text-center text-lg font-bold">{t('You’re aboard! See you in class.', 'Bạn đã lên thuyền! Hẹn gặp ở lớp nhé.')}</p>
    </div>
  );
}
