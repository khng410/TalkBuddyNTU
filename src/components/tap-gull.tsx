'use client';
import { useEffect, useState } from 'react';
import { Gull, type Mood } from './gull';

// what each tap brings, in turn: her face, how she moves and what she says
const reactions: { mood: Mood; move: string; says: string; bits?: string }[] = [
  { mood: 'love', move: 'gio-hop', says: 'Aww, thank you!', bits: '💗' },
  { mood: 'happy', move: 'gio-wiggle', says: 'Hehe, that tickles!', bits: '🎵' },
  { mood: 'surprised', move: 'gio-jump', says: 'Whoa! A fish?!', bits: '🐟' },
  { mood: 'dizzy', move: 'gio-spin', says: 'So dizzy…', bits: '💫' },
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
export function TapGull({ className }: { className: string }) {
  const [taps, setTaps] = useState(0);
  const [awake, setAwake] = useState(false);
  const now = awake ? reactions[(taps - 1) % reactions.length] : null;

  useEffect(() => {
    if (!awake) return;
    const timer = setTimeout(() => setAwake(false), 2500);
    return () => clearTimeout(timer);
  }, [awake, taps]);

  return (
    // the same glide, turn and bob as on the sea strip; `gio-held` freezes her where she is while she answers
    <div className={`sea-glide pointer-events-none absolute inset-y-0 right-8 left-0 ${awake ? 'gio-held' : ''}`}>
      <div className="sea-bob">
        <div className={awake ? '' : 'gio-dive'}>
          <button
            type="button"
            data-slot="button"
            aria-label="Play with Gió the seagull"
            onClick={() => {
              setTaps(taps + 1);
              setAwake(true);
            }}
            className={`focus-visible:ring-ring/50 pointer-events-auto absolute top-0 left-0 cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 ${className}`}
          >
            {/* only the bird turns round, so her words never read backwards */}
            <span className="sea-turn block size-full">
              {/* a new key at each tap starts her movement again */}
              <span key={taps} className={`relative block size-full ${now?.move ?? ''}`}>
                <Gull pose={now ? 'cheer' : 'fly'} mood={now?.mood} className="size-full" />
                {!now && (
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
                  <span className="bg-card text-card-foreground gio-say block rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">{now.says}</span>
                </span>
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
