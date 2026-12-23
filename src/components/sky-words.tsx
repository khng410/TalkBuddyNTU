'use client';
/**
 * Greetings from many languages rise through the sky one at a time. Decoration: a timer releases one, its animation
 * ends, it is removed. The page never waits on motion: the server-rendered sky already holds three greetings at rest,
 * and they stay for visitors who asked for reduced motion; everyone else gets them swapped for ones already rising.
 */
import { useEffect, useState } from 'react';
import { greetings } from './greetings';
import { useStill } from './still';

const MAX = 5; // on screen at once: a few, so the headline stays the lead
const EVERY = 2400; // ms between bubbles
const colours = [
  'bg-primary text-primary-foreground',
  'bg-cta text-cta-foreground',
  'bg-card text-card-foreground dark:bg-foreground dark:text-background',
  'bg-highlight text-foreground',
  'bg-secondary text-secondary-foreground dark:border-primary dark:bg-accent',
];
const look = 'absolute rounded-3xl rounded-bl-sm border px-3 py-1.5 whitespace-nowrap shadow-md select-none';

// the greetings at rest: word, left, top (in percent of the sky)
const resting = [
  ['Hello!', 2, 8],
  ['Xin chào!', 52, 30],
  ['こんにちは', 14, 62],
] as const;

type Rising = { id: number; word: string; left: number; colour: string; delay: number; born: number };

let nextId = 0;
// six lanes (left stops at 60% so a wide bubble cannot push the page sideways); a new bubble avoids the lanes of the
// two before it, so two greetings never share a spot
const lanes = [0, 12, 24, 36, 48, 60];
const make = (taken: Rising[], delay = 0): Rising => {
  const words = taken.map((r) => r.word);
  const free = greetings.filter((g) => !words.includes(g));
  const recent = taken.slice(-2).map((r) => r.left);
  const open = lanes.filter((l) => recent.every((r) => Math.abs(r - l) >= 24));
  return { id: nextId++, word: free[Math.floor(Math.random() * free.length)], left: open[Math.floor(Math.random() * open.length)], colour: colours[Math.floor(Math.random() * colours.length)], delay, born: Date.now() + delay * 1000 };
};

/** `paused`: the visitor pressed Pause motion, so no new greeting is made (the CSS pauses the ones in the air). */
export function SkyWords({ paused = false }: { paused?: boolean }) {
  const [rising, setRising] = useState<Rising[]>([]);
  const [begun, setMoving] = useState(false);
  const still = useStill();
  const moving = begun && !still;

  // once, on arrival: three already part-way up, so the sky is full from the first moment
  useEffect(() => {
    if (still) return;
    const seed: Rising[] = [];
    for (let i = 0; i < 3; i++) seed.unshift(make(seed, -i * 2.4));
    const start = setTimeout(() => { // not in the effect body itself, which React asks us to keep free of state changes
      setRising(seed);
      setMoving(true);
    }, 0);
    return () => clearTimeout(start);
  }, [still]);

  // then one more every so often, unless paused or the tab is hidden
  useEffect(() => {
    if (!moving || paused) return;
    const timer = setInterval(() => {
      if (document.hidden) return; // coming back to a hidden tab is not a burst
      setRising((now) => (now.length >= MAX || Date.now() - Math.max(0, ...now.map((r) => r.born)) < EVERY * 0.8 ? now : [...now, make(now)]));
    }, EVERY);
    return () => clearInterval(timer);
  }, [moving, paused]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [--sky:9rem] md:[--sky:20rem]">
      {!moving &&
        resting.map(([word, left, top], i) => (
          <span key={word} className={`${look} font-semibold ${colours[i]}`} style={{ left: `${left}%`, top: `${top}%` }}>
            {word}
          </span>
        ))}
      {moving && rising.map((r) => (
        <span
          key={r.id}
          onAnimationEnd={() => setRising((now) => now.filter((x) => x.id !== r.id))}
          className={`sea-rise ${look} top-0 opacity-0 ${r.colour}`}
          style={{ left: `${r.left}%`, animationDelay: `${r.delay}s` }}
        >
          {r.word}
        </span>
      ))}
    </div>
  );
}
