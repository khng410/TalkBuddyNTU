'use client';
import { useT } from '@/components/lang';
import { useEffect, useRef, useState } from 'react';
import { planFlight } from '@/lib/flight';
import { Gull, type Mood } from './gull';
import { useStill } from './still';

// what each tap brings, in turn: her face, how she moves and what she says
const reactions: { mood: Mood; move: string; says: [string, string]; bits?: string }[] = [
  { mood: 'love', move: 'gio-hop', says: ['Aww, thank you!', 'Ôi, cảm ơn bạn!'], bits: '💗' },
  { mood: 'happy', move: 'gio-wiggle', says: ['Hehe, that tickles!', 'Hihi, nhột quá!'], bits: '🎵' },
  { mood: 'surprised', move: 'gio-jump', says: ['Whoa! A fish?!', 'Ô! Cá hả?!'], bits: '🐟' },
  { mood: 'dizzy', move: 'gio-spin', says: ['So dizzy…', 'Chóng mặt quá…'], bits: '💫' },
];

/** Slides a speech bubble sideways as far as it takes to be wholly on the screen. */
export function onScreen(bubble: HTMLElement | null) {
  if (!bubble) return;
  bubble.style.translate = '';
  const { left, right } = bubble.getBoundingClientRect();
  const past = right - (document.documentElement.clientWidth - 8);
  const short = 8 - left;
  bubble.style.translate = past > 0 ? `${-past}px` : short > 0 ? `${short}px` : '';
}

/**
 * Gió flying to and fro across the box she is put in, now and then diving for a fish. Tap her and she stops,
 * faces you and answers; after a little while she flies on. Without motion she sits still and still answers.
 */
export function TapGull({ className, perch, idle = 'cheer', idleMove = '', shades, tired }: { className: string; perch?: string; idle?: 'cheer' | 'wait'; idleMove?: string; shades?: boolean; tired?: boolean }) {
  const t = useT();
  const [taps, setTaps] = useState(0);
  const [awake, setAwake] = useState(false);
  const now = awake ? reactions[(taps - 1) % reactions.length] : null;
  const [away, setFlying] = useState(false);
  const still = useStill();
  const flying = away && !still;
  const box = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLSpanElement>(null);
  const trips = useRef<Animation[]>([]);

  // on her perch she now and then takes off, at a random moment, for a trip that keeps clear of the sun
  useEffect(() => {
    if (!perch || still) return;
    let timer: ReturnType<typeof setTimeout>;
    const later = () => {
      timer = setTimeout(go, 6000 + Math.random() * 12000);
    };
    const go = () => {
      const me = box.current;
      const inner = body.current;
      const sky = me?.offsetParent?.getBoundingClientRect();
      if (!me || !inner || !sky || !me.offsetWidth || document.hidden) return later();
      const sunEl = [...document.querySelectorAll('.gio-sun, .login-sun')].find((el) => el.getBoundingClientRect().width > 0);
      const plan = planFlight(me.getBoundingClientRect(), sky, sunEl?.getBoundingClientRect() ?? null);
      if (!plan) return later();
      const { dx, dy, dir } = plan;
      const ms = 7000 + Math.abs(dx) * 14;
      const path = (x: number, y: number) => `translate(${x}px, ${y}px)`;
      const out = me.animate(
        [
          { transform: path(0, 0), offset: 0 },
          { transform: path(dx * 0.15, dy), offset: 0.15 },
          { transform: path(dx, dy - 8), offset: 0.5 },
          { transform: path(dx * 0.15, dy), offset: 0.85 },
          { transform: path(0, 0), offset: 1 },
        ],
        { duration: ms, easing: 'ease-in-out' },
      );
      // she faces the way she is going, and turns round at the far end
      const face = inner.animate(
        [
          { transform: `scaleX(${dir})`, offset: 0 },
          { transform: `scaleX(${dir})`, offset: 0.5 },
          { transform: `scaleX(${-dir})`, offset: 0.52 },
          { transform: `scaleX(${-dir})`, offset: 0.96 },
          { transform: 'scaleX(1)', offset: 1 },
        ],
        { duration: ms },
      );
      trips.current = [out, face];
      setFlying(true);
      out.onfinish = () => {
        setFlying(false);
        later();
      };
    };
    later();
    return () => {
      clearTimeout(timer);
      trips.current.forEach((a) => a.cancel());
      setFlying(false);
    };
  }, [perch, still]);

  useEffect(() => {
    if (!awake) return;
    const timer = setTimeout(() => setAwake(false), 2500);
    return () => clearTimeout(timer);
  }, [awake, taps]);

  const button = (
    <button
      type="button"
      data-slot="button"
      data-play=""
      aria-label={t('Play with Gió the seagull', 'Chơi với hải âu Gió')}
      ref={box}
      onClick={() => {
        // a tap lands her at once, where she started
        trips.current.forEach((a) => a.cancel());
        setFlying(false);
        setTaps(taps + 1);
        setAwake(true);
      }}
      className={`focus-visible:ring-ring/50 pointer-events-auto cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 ${perch ? `absolute ${perch}` : 'absolute top-0 left-0'} ${className}`}
    >
      {/* only the bird turns round, so her words never read backwards */}
      <span className={perch ? 'block size-full' : 'sea-turn block size-full'}>
        {/* a new key at each tap starts her movement again */}
        <span ref={body} key={taps} className={`relative block size-full ${now?.move ?? (perch && !flying ? idleMove : '')}`}>
          <Gull pose={now ? 'cheer' : flying ? 'fly' : perch ? idle : 'fly'} mood={now?.mood} shades={!now && shades} tired={!now && tired} className="size-full" />
          {!now && !perch && (
            <span aria-hidden="true" className="gio-catch absolute top-[40%] -right-1 text-base">🐟</span>
          )}
        </span>
      </span>
      {now?.bits && (
        <span key={`bits${taps}`} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[8, 46, 82].map((left, i) => (
            <span key={left} className="gio-bit absolute top-1/4 text-lg" style={{ left: `${left}%`, animationDelay: `${i * 0.12}s` }}>
              {now.bits}
            </span>
          ))}
        </span>
      )}
      <span aria-live="polite" className="pointer-events-none absolute top-full right-1/2 z-10 translate-x-1/2">
        {now && (
          <span ref={onScreen} className="block">
            <span className="bg-card text-card-foreground gio-say block rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">{t(...now.says)}</span>
          </span>
        )}
      </span>
    </button>
  );

  // on the island she stays where she is; in the air she glides, turns and now and then dives for a fish
  if (perch) return button;
  return (
    // the same glide, turn and bob as on the sea strip; `gio-held` freezes her where she is while she answers
    <div className={`sea-glide pointer-events-none absolute inset-y-0 right-8 left-0 ${awake ? 'gio-held' : ''}`}>
      <div className="sea-bob">
        <div className={awake ? '' : 'gio-dive'}>{button}</div>
      </div>
    </div>
  );
}
