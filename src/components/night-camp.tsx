'use client';
import { useT } from '@/components/lang';
import { mumble } from '@/components/mumbles';
import { useEffect, useState } from 'react';
import { Gull } from './gull';
import { Fish, Wave } from './ocean-scene';
import { onScreen } from './tap-gull';

// stars across her whole sky: left and top in per cent, size in pixels, when each starts to shine
const stars = [[3, 22, 9, 0], [14, 52, 6, -1.4], [24, 8, 7, -0.7], [35, 40, 10, -2.1], [46, 14, 6, -1], [55, 46, 8, -2.8], [66, 4, 9, -1.8], [96, 34, 7, -0.3]];
// fish at play in the dark water: left edge, how high, how long between leaps, when it starts
const fish = [
  [4, 0.8, 4.5, -1, '#ffb627'],
  [15, 0.5, 5.5, -3, '#7fd1d8'],
  [27, 0.9, 6, -0.2, '#ff8f73'],
  [40, 0.6, 4, -2, '#ff5d8f'],
] as const;

/** Gió's night: she sleeps by a campfire under the lighthouse. Tap her and she wakes, mumbles and dozes off again. */
export function NightCamp({ scene = 'w-40', tier = 5 }: { scene?: string; tier?: number }) {
  const t = useT();
  const [taps, setTaps] = useState(0);
  const [awake, setAwake] = useState(false);
  const [wishes, setWishes] = useState(0);
  const [wished, setWished] = useState(false);

  useEffect(() => {
    if (!awake) return;
    const timer = setTimeout(() => setAwake(false), 3000);
    return () => clearTimeout(timer);
  }, [awake, taps]);

  useEffect(() => {
    if (!wished) return;
    const timer = setTimeout(() => setWished(false), 2200);
    return () => clearTimeout(timer);
  }, [wished, wishes]);

  return (
    <>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {stars.map(([left, top, size, start]) => (
          <svg key={left} viewBox="0 0 10 10" className="camp-star absolute" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${start}s` }}>
            <path d="M5 0q.6 4.4 5 5q-4.4.6-5 5q-.6-4.4-5-5q4.4-.6 5-5z" fill="#fff6c9" />
          </svg>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-5 overflow-hidden" aria-hidden="true">
        <Wave className="sea-wave bottom-0 h-4! opacity-70 [animation-duration:13s]" fill="#0e6570" />
        <Wave className="sea-wave -bottom-1 h-3! [animation-direction:reverse] [animation-duration:9s]" fill="#0a4a5c" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-1" aria-hidden="true">
        {fish.map(([left, high, every, start, colour]) => (
          <span key={left} className="sea-leap absolute bottom-0 block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
            {/* drawn facing left, so it is flipped to leap to the right */}
            <span className="block -scale-x-100">
              <Fish className="bottom-0 left-0 h-3 w-5" colour={colour} />
            </span>
          </span>
        ))}
      </div>
      <div className={`absolute right-0 bottom-0 aspect-[2/1] max-w-full ${scene}`}>
        <svg viewBox="0 0 160 80" className="absolute inset-0 size-full overflow-visible" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* the beam stops short of the moon at every point of its sweep */}
          <path className="camp-beam" d="M138 15L60 5v20z" fill="#ffe9a3" opacity="0.18" />
          {/* a full moon in its halo */}
          <g className="par-far">
          <circle className="camp-glow" cx="22" cy="10" r="19" fill="#f4f1d8" opacity="0.2" />
          <circle cx="22" cy="10" r="12" fill="#f4f1d8" />
          <g fill="#d9d4b4">
            <circle cx="18" cy="7" r="3" />
            <circle cx="27" cy="13" r="2" />
            <circle cx="20" cy="16" r="1.500" />
          </g>
          </g>
          <path d="M20 80q8-16 44-16t50-4q34-4 46 20z" fill="#8a7650" />
          {/* the island grows with the points earned */}
          {tier >= 1 && (
            <g className="par-near">
              <path d="M154 72q5-14 0-30" fill="none" stroke="#5a3d2a" strokeWidth="3.500" />
              <path d="M154 42q-12-5-20 4q10-3 20-1zM154 42q-4-12-18-9q10 1 16 11zM154 42q6-12 18-8q-11 0-16 10zM154 42q13-2 18 7q-9-5-18-3z" fill="#1f6b50" stroke="#14513c" strokeWidth="0.800" />
            </g>
          )}
          {tier >= 3 && (
            <g>
              <circle className="camp-glow" cx="113" cy="64" r="9" fill="#ffd166" opacity="0.25" />
              <path d="M108 70v-5q0-3 5-3t5 3v5z" fill="#a9744f" stroke="#6b4a2f" strokeWidth="1" />
              <circle cx="113" cy="60" r="2" fill="#fff" stroke="none" />
            </g>
          )}
          {tier >= 5 &&
            [[40, 46], [122, 38], [70, 14]].map(([x, y], i) => (
              <circle key={x} className="camp-firefly" cx={x} cy={y} r="1.400" fill="#d9f56b" style={{ animationDelay: `${i * 0.8}s` }} />
            ))}
          {/* lighthouse */}
          <path d="M129 64l4-43h10l4 43z" fill="#e8f4f7" />
          <path d="M131.500 37h13l1 10h-15z" fill="#c9503c" />
          <path d="M132 21h12v2h-12z" fill="#24455c" />
          <rect x="133.500" y="11" width="9" height="10" fill="#ffd166" />
          <path d="M131 11l7-7l7 7z" fill="#c9503c" />
          <rect x="135" y="55" width="6" height="9" rx="3" fill="#24455c" />
          {/* a campfire: its pool of light, a ring of stones, two logs, three tongues of flame and sparks going up */}
          <circle className="camp-glow" cx="97" cy="60" r="18" fill="#ff9a3c" opacity="0.25" />
          <path d="M88 67l18-5M88 62l18 5" fill="none" stroke="#7a4a2b" strokeWidth="4" />
          <path className="camp-flame" d="M97 42q11 12 8 18q-2 6-8 6t-8-6q-3-8 8-18z" fill="#ff6b2c" />
          <path className="camp-flame" style={{ animationDelay: '-0.7s' }} d="M95 50q8 7 6 11q-2 4-6 4t-6-4q-1-5 6-11z" fill="#ffa62b" />
          <path className="camp-flame" style={{ animationDelay: '-1.4s' }} d="M98 55q5 4 3.500 7q-1.500 3-4.500 3t-4-3q-1-3 5-7z" fill="#ffe27a" />
          <g fill="#6f7f8c">
            {[87, 93, 101, 107].map((x) => (
              <ellipse key={x} cx={x} cy="68" rx="3.500" ry="2.200" />
            ))}
          </g>
          {[93, 99, 102].map((x, i) => (
            <circle key={x} className="camp-spark" cx={x} cy="44" r="0.900" fill="#ffd166" style={{ animationDelay: `${i * 1.1}s` }} />
          ))}
          {/* drawn in the scene, so they are as big as she is */}
          {!awake &&
            [
              [70, 34, 8],
              [76, 25, 10],
              [84, 15, 13],
            ].map(([x, y, size], i) => (
              <text key={x} className="camp-z" x={x} y={y} fontSize={size} fontWeight="800" fill="#e8f4f7" style={{ animationDelay: `${i * 0.9}s` }}>
                z
              </text>
            ))}
        </svg>
        {/* now and then a shooting star crosses; a tap makes a wish on it */}
        <button
          type="button"
          data-slot="button"
          aria-label={t('Make a wish on the shooting star', 'Ước một điều với sao băng')}
          className="camp-shoot absolute z-10 size-7 cursor-pointer border-0 bg-transparent p-0"
          onClick={() => {
            setWishes(wishes + 1);
            setWished(true);
          }}
        >
          <svg viewBox="0 0 28 28" className="size-full" aria-hidden="true" stroke="none">
            <path d="M0 24L19 9" stroke="#fff6c9" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            <path d="M20 4q.6 4 4.800 4.800q-4.200 .8-4.800 4.800q-.6-4-4.800-4.800q4.200-.8 4.800-4.800z" fill="#fff6c9" />
          </svg>
        </button>
        {wished && (
          <span key={wishes} role="status" className="gio-say bg-card text-card-foreground absolute top-[8%] left-1/2 z-10 -translate-x-1/2 rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">
            {t('Wish made ✨', 'Đã ước ✨')}
          </span>
        )}
        <button
          type="button"
          data-slot="button"
          aria-label={t('Wake Gió the seagull', 'Đánh thức hải âu Gió')}
          onClick={() => {
            setTaps(taps + 1);
            setAwake(true);
          }}
          className="focus-visible:ring-ring/50 absolute top-[29%] left-[22%] aspect-square w-[30%] cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3"
        >
          <span className="camp-breathe block size-full">
            <Gull pose={awake ? 'wait' : 'sleep'} className="block size-full" />
          </span>
          <span aria-live="polite" className="pointer-events-none absolute top-full left-1/2 z-10 -translate-x-1/2">
            {awake && (
              <span ref={onScreen} className="block">
                <span className="bg-card text-card-foreground gio-say block rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">{mumble(taps, t)}</span>
              </span>
            )}
          </span>
        </button>
      </div>
    </>
  );
}
