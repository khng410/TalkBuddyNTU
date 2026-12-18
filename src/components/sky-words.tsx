'use client';
/** Greetings from many languages rise through the sky one at a time. Decoration: a timer releases one, its animation ends, it is removed. */
import { useEffect, useState } from 'react';
import { greetings } from './greetings';

const MAX = 8; // on screen at once
const EVERY = 1200; // ms between bubbles
const colours = [
  'bg-primary text-primary-foreground',
  'bg-cta text-cta-foreground',
  'bg-card text-card-foreground dark:bg-foreground dark:text-background',
  'bg-highlight text-foreground',
  'bg-secondary text-secondary-foreground dark:border-primary dark:bg-accent',
];

type Rising = { id: number; word: string; left: number; colour: string };

export function SkyWords() {
  const [rising, setRising] = useState<Rising[]>([]);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const timer = setInterval(() => {
      if (document.hidden) return; // a hidden tab makes none, so coming back is not a burst
      setRising((now) => {
        if (now.length >= MAX) return now;
        const free = greetings.filter((g) => !now.some((r) => r.word === g));
        const word = free[Math.floor(Math.random() * free.length)];
        // left stops at 70% so a wide bubble cannot push the page sideways
        return [...now, { id: id++, word, left: Math.random() * 70, colour: colours[Math.floor(Math.random() * colours.length)] }];
      });
    }, EVERY);
    return () => clearInterval(timer);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [--sky:9rem] md:[--sky:20rem]">
      {rising.map((r) => (
        <span
          key={r.id}
          onAnimationEnd={() => setRising((now) => now.filter((x) => x.id !== r.id))}
          className={`sea-rise absolute top-0 rounded-3xl rounded-bl-sm border px-3 py-1.5 whitespace-nowrap shadow-md select-none opacity-0 ${r.colour}`}
          style={{ left: `${r.left}%` }}
        >
          {r.word}
        </span>
      ))}
    </div>
  );
}
