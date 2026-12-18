'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Gull, type Mood } from '@/components/gull';
import type { Phase } from '@/components/wheel-sea';
import type { Rarity } from '@/lib/rarity';

// what each tap on her brings, in turn: her face, how she moves and what she says
const TAPS: { mood: Mood; move: string; says: string }[] = [
  { mood: 'love', move: 'gio-hop', says: 'Aww, thank you!' },
  { mood: 'happy', move: 'gio-wiggle', says: 'Hehe, that tickles!' },
  { mood: 'surprised', move: 'gio-jump', says: 'Whoa! Did you see that?' },
  { mood: 'dizzy', move: 'gio-spin', says: 'So dizzy…' },
];
const WON: Record<Rarity, string> = {
  normal: 'Nice one!',
  rare: 'Ooh, a rare one!',
  epic: 'Whoa, an epic!',
  legendary: 'Legendary! Look at it shine!',
  mythic: 'I cannot believe it!',
};

/** Whether the page is in dark mode, which the root element's class says. */
function useDark() {
  return useSyncExternalStore(
    (notify) => {
      const watch = new MutationObserver(notify);
      watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      return () => watch.disconnect();
    },
    () => document.documentElement.classList.contains('dark'),
    () => false,
  );
}

/** Whether the visitor asked for less motion. */
function useStill() {
  return useSyncExternalStore(
    (notify) => {
      const q = matchMedia('(prefers-reduced-motion: reduce)');
      q.addEventListener('change', notify);
      return () => q.removeEventListener('change', notify);
    },
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
}

/** Where a running animation has put the element's `translate`, in pixels. */
function offset(el: HTMLElement): [number, number] {
  const t = getComputedStyle(el).translate;
  if (t === 'none') return [0, 0];
  const [x, y = '0px'] = t.split(' ');
  return [parseFloat(x), parseFloat(y)];
}

/**
 * Gió on the top of the wheel. She waits, gets excited while it turns, jumps for a good prize and answers a tap.
 * Between spins, in the light, she takes off and flies about the sky (a gust now and then buffets her); when a spin
 * starts she glides home to the wheel. In the dark she dozes off on her perch instead, and a spin wakes her. Her eyes follow the pointer (the page sets
 * --px and --py). What she says is decoration: the result is in the live region.
 */
export function WheelGio({ phase, rarity, duplicate, round, gust, bodyRef }: { phase: Phase; rarity: Rarity | null; duplicate: boolean; round: number; gust: number; bodyRef: React.RefObject<HTMLSpanElement | null> }) {
  const [taps, setTaps] = useState(0);
  const [chat, setChat] = useState<string | null>(null);
  const [settledFor, setSettledFor] = useState<string | null>(null);
  const [landing, setLanding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flyer = useRef<HTMLSpanElement>(null);
  const turn = useRef<HTMLSpanElement>(null);
  const wind = useRef<HTMLSpanElement>(null);
  const dark = useDark();
  const still = useStill();

  // what a tap said holds for a moment, and only while the wheel is in the same state: a new spin or result takes over
  const here = `${phase}-${rarity}-${round}`;
  const chatting = chat === here;
  // a moment after the wheel comes to rest (longer after a win, so the prize has her attention) she is done with it: by day she
  // takes off, at night she dozes off. Never during a spin.
  const settled = settledFor === here && phase !== 'spin';
  const airborne = settled && !dark && !still;
  const dozing = settled && dark;
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === 'spin') return;
    const t = setTimeout(() => setSettledFor(here), phase === 'idle' ? 1200 : 6000);
    return () => clearTimeout(t);
  }, [phase, here]);

  // the flight: one leg after another to a place in the sky, until she is called home (the effect ends, and she glides back)
  useEffect(() => {
    const el = flyer.current;
    const face = turn.current;
    if (!airborne || !el || !face) return;
    let wait: ReturnType<typeof setTimeout>;
    let leg: Animation | undefined;
    const fly = () => {
      const sky = el.closest('.ws')?.querySelector('[data-sky]');
      if (!sky || document.hidden) {
        wait = setTimeout(fly, 2000);
        return;
      }
      const [x0, y0] = offset(el);
      const s = sky.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const bx = r.left - x0;
      const by = r.top - y0; // where she would be without the flight
      let x = x0;
      let y = y0;
      for (let tries = 0; tries < 8 && Math.hypot(x - x0, y - y0) < 140; tries++) {
        x = s.left + 10 - bx + Math.random() * Math.max(0, s.width - 20 - r.width);
        y = s.top + 10 - by + Math.random() * Math.max(0, s.height - 22 - r.height);
      }
      const dx = x - x0;
      const dy = y - y0;
      const dist = Math.hypot(dx, dy);
      // she faces the way she is going and leans into the climb or the dive
      face.style.transform = `scaleX(${dx < 0 ? -1 : 1}) rotate(${((Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI) * 0.5}deg)`;
      const sway = (Math.random() - 0.5) * 36;
      const done = el.animate(
        [{ translate: `${x0}px ${y0}px` }, { translate: `${x0 + dx / 2}px ${y0 + dy / 2 + sway}px`, offset: 0.5 }, { translate: `${x}px ${y}px` }],
        { duration: Math.max(3500, dist * 15), easing: 'ease-in-out', fill: 'forwards' },
      );
      leg = done;
      done.onfinish = () => {
        el.style.translate = `${x}px ${y}px`;
        done.cancel();
        wait = setTimeout(fly, Math.random() * 1200);
      };
    };
    fly();
    return () => {
      clearTimeout(wait);
      const [x, y] = offset(el);
      leg?.cancel();
      el.style.translate = '';
      face.style.transform = '';
      if (!x && !y) return;
      setLanding(true);
      const home = el.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
      home.onfinish = () => setLanding(false);
    };
  }, [airborne]);

  // a gust pushes her along and tips her
  useEffect(() => {
    if (!gust) return;
    wind.current?.animate(
      [{ translate: '0 0', rotate: '0deg' }, { translate: '22px -7px', rotate: '-9deg', offset: 0.35 }, { translate: '0 0', rotate: '0deg' }],
      { duration: 1600, easing: 'ease-in-out' },
    );
  }, [gust]);

  const tap = TAPS[(taps - 1 + TAPS.length) % TAPS.length];
  const fancy = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';
  const won = phase === 'win' && rarity;
  const aloft = (airborne || landing) && !chatting;
  const asleep = dozing && !chatting;

  const says = chatting ? (dozing ? 'Mm… five more minutes…' : tap.says) : phase === 'spin' ? 'Hold on tight…' : won ? (duplicate ? 'We have that one already!' : WON[rarity]) : 'Spin the wheel!';
  const mood: Mood | null = chatting ? tap.mood : aloft ? null : phase === 'spin' ? 'surprised' : won && !duplicate ? (rarity === 'mythic' ? 'love' : fancy ? 'surprised' : 'happy') : null;
  const move = chatting ? tap.move : aloft ? '' : phase === 'spin' ? 'motion-safe:animate-[gio-wiggle_0.3s_ease-in-out_infinite]' : won && !duplicate ? (fancy ? 'gio-jump' : 'gio-hop') : '';

  return (
    <div className="absolute bottom-full left-1/2 z-30 -mb-1 -translate-x-1/2">
      <span ref={flyer} className="relative block">
        {!aloft && !asleep && (
          <p aria-hidden="true" className="bg-card text-card-foreground pointer-events-none absolute bottom-full left-1/2 mb-1 w-max max-w-[15rem] -translate-x-1/2 rounded-xl px-3 py-1 text-center text-xs leading-snug font-semibold shadow-md">
            {says}
          </p>
        )}
        <button
          type="button"
          aria-label="Say hello to Gió"
          onClick={() => {
            setTaps((n) => n + 1);
            setChat(here);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setChat(null), 2600);
          }}
          className="focus-visible:ring-ring block cursor-pointer rounded-full border-0 bg-transparent p-0 shadow-none focus-visible:ring-2 focus-visible:outline-none"
        >
          <span ref={bodyRef} className="block">
            <span ref={wind} className="block">
              <span ref={turn} className="block transition-transform duration-500">
                <span key={`${taps}-${phase}-${rarity}`} className={`block ${move}`}>
                  <Gull pose={mood ? 'cheer' : aloft ? 'fly' : asleep ? 'sleep' : 'wait'} mood={mood ?? undefined} className="size-[3.75rem] sm:size-20" />
                </span>
              </span>
            </span>
          </span>
        </button>
        {asleep &&
          [0, 1, 2].map((i) => (
            <span key={i} aria-hidden="true" className="sea-zzz pointer-events-none absolute top-1 right-0 text-xs font-bold text-[var(--sky-text)]" style={{ animationDelay: `${i}s`, translate: `${i * 40}% ${-i * 35}%` }}>
              z
            </span>
          ))}
      </span>
    </div>
  );
}
