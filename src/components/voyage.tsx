'use client';
import { motion } from 'motion/react';
import { PearlIcon, SeatIcon, TalkIcon } from './icons';

const stops = [
  { Icon: SeatIcon, ring: 'border-primary' },
  { Icon: TalkIcon, ring: 'border-cta' },
  { Icon: PearlIcon, ring: 'border-highlight' },
];

export const Boat = ({ className }: { className: string }) => (
  <svg viewBox="0 0 48 44" className={className} aria-hidden="true">
    <path d="M23 3v27H6z" fill="#ff7a59" />
    <path d="M26 9l15 21H26z" fill="#ffb627" />
    <path d="M3 32h42q-5 10-13 10H16Q8 42 3 32z" fill="var(--hull, #0b6e77)" />
  </svg>
);

/**
 * How it works, as a voyage. Wide screens: one boat sails along the route above the steps.
 * Phones: the route runs through the icons, so the boat shows up below each in turn and never hides behind one.
 */
export function Voyage({ steps }: { steps: string[][] }) {
  return (
    <div className="relative mt-10 overflow-x-clip pt-2 md:mt-0 md:pt-24">
      <div aria-hidden="true" className="absolute inset-x-[16.6%] top-0 hidden h-44 md:block">
        <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 top-[124px] h-10 w-full">
          <path d="M0 20q50-28 100 0t100 0t100 0t100 0" className="sea-route stroke-primary fill-none" strokeWidth="3" strokeDasharray="8 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="sea-sail absolute inset-0">
          <Boat className="sea-rock absolute top-[19px] -left-10 w-20" />
        </div>
      </div>
      <div aria-hidden="true" className="border-primary/50 absolute top-12 bottom-36 left-12 border-l-3 border-dashed md:hidden" />

      <ol className="relative grid gap-6 md:grid-cols-3">
        {steps.map(([title, body], i) => {
          const { Icon, ring } = stops[i];
          return (
            <motion.li
              key={i}
              className="group grid grid-cols-[6rem_1fr] items-start gap-4 md:grid-cols-1 md:justify-items-center md:gap-3"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', bounce: 0.4, duration: 0.8, delay: i * 0.2 }}
            >
              <span className="relative z-10">
                <span aria-hidden="true" className="sea-ripple border-primary absolute inset-0 rounded-full border-2" style={{ animationDelay: `${i * 4}s` }} />
                <span className={`bg-card relative grid size-24 place-items-center rounded-full border-4 shadow-lg transition-transform group-hover:scale-110 group-hover:rotate-12 ${ring}`}>
                  <Icon className="size-16" />
                </span>
                <span aria-hidden="true" className={`sea-hop absolute top-full left-4 mt-1 opacity-0 md:hidden ${i === 0 ? 'sea-hop-first' : ''}`} style={{ animationDelay: `${i * 4}s` }}>
                  <Boat className="sea-rock w-16" />
                </span>
              </span>
              <div className="bg-card relative h-full w-full overflow-hidden rounded-2xl border p-5 shadow-sm transition group-hover:-translate-y-2 group-hover:shadow-xl md:text-center">
                <span aria-hidden="true" className="text-primary/10 absolute -top-4 right-3 text-8xl font-extrabold">{i + 1}</span>
                <h3 className="relative mt-0">{title}</h3>
                <p className="text-muted-foreground relative">{body}</p>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
