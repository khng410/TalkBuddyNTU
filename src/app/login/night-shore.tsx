'use client';
import { useT } from '@/components/lang';
import { mumble } from '@/components/mumbles';
import { useEffect, useState } from 'react';
import { Gull } from '@/components/gull';
import { SkyBands, WoodCloud } from '@/components/hero-sky';
import { Fish, Wave } from '@/components/ocean-scene';
import { onScreen } from '@/components/tap-gull';

// stars across the whole sky: left and top in per cent, size in pixels, when each starts to shine
const stars = [[3, 22, 9, 0], [11, 58, 6, -1.4], [19, 9, 7, -0.7], [27, 38, 10, -2.1], [36, 14, 6, -1], [44, 46, 8, -2.8], [52, 6, 9, -1.8], [61, 30, 7, -0.3], [69, 12, 6, -2.4], [77, 44, 9, -1.1], [85, 8, 7, -2], [93, 26, 10, -0.5], [97, 50, 6, -1.7]];
// fish at play in the dark water: left edge, how high, how long between leaps, when it starts
const fish = [
  [4, 0.8, 4.5, -1, '#ffb627'],
  [18, 0.5, 5.5, -3, '#7fd1d8'],
  [31, 0.9, 6, -0.2, '#ff8f73'],
  [44, 0.6, 4, -2, '#ff5d8f'],
] as const;
const ink = '#050b14';
const edge = (opacity: number) => ({ stroke: ink, strokeOpacity: opacity, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const });

/**
 * Gió's night on the sign-in page, drawn like the day shore and the home hero: a woodblock print (ukiyo-e) with a dark ink
 * outline, flat colour, a graded sky, scroll clouds and a wave-scale pattern on the bay, across the whole stage. She sleeps by
 * a campfire under the lighthouse; tap her and she wakes, mumbles and dozes off again. A shooting star crosses now and then,
 * and a tap makes a wish on it. Her own drawing stays soft. The camp keeps its motion from `camp-*` in globals.css.
 */
export function NightShore() {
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
    <div className="absolute inset-0 overflow-hidden rounded-t-3xl md:rounded-3xl">
      {/* the woodblock outline: a thin one inside the camp's drawing, a firmer one for the things that are HTML */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="night-ink" x="-8%" y="-8%" width="116%" height="116%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="grown" />
          <feFlood floodColor={ink} result="line" />
          <feComposite in="line" in2="grown" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="night-ink-fine" x="-8%" y="-8%" width="116%" height="116%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="0.5" result="grown" />
          <feFlood floodColor={ink} result="line" />
          <feComposite in="line" in2="grown" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="night-sei" width="40" height="20" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#8fd3f4" strokeWidth="1">
            <circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="12" /><circle cx="20" cy="20" r="6" />
            <circle cx="0" cy="0" r="18" /><circle cx="0" cy="0" r="12" /><circle cx="0" cy="0" r="6" />
            <circle cx="40" cy="0" r="18" /><circle cx="40" cy="0" r="12" /><circle cx="40" cy="0" r="6" />
          </g>
        </pattern>
      </svg>
      <SkyBands />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {stars.map(([left, top, size, start]) => (
          <svg key={left} viewBox="0 0 10 10" className="camp-star absolute" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${start}s` }}>
            <path d="M5 0q.6 4.4 5 5q-4.4.6-5 5q-.6-4.4-5-5q4.4-.6 5-5z" fill="#fff6c9" />
          </svg>
        ))}
        {/* a full moon: a flat disc with a ring, and its craters */}
        <div className="par-far absolute top-[14%] left-[7%]">
          <svg viewBox="0 0 24 24" className="size-12 [filter:url(#night-ink)] md:size-20">
            <circle cx="12" cy="12" r="11" fill="#f4f1d8" />
            <g fill="#d9d4b4">
              <circle cx="8.500" cy="8.500" r="2.400" />
              <circle cx="16" cy="14" r="1.800" />
              <circle cx="10" cy="16.500" r="1.300" />
            </g>
          </svg>
        </div>
        <div className="sea-drift absolute inset-x-0 top-[12%] h-10" style={{ animationDuration: '70s' }}>
          <WoodCloud className="left-[40%] w-24" />
        </div>
        <div className="sea-drift absolute inset-x-0 top-[34%] h-10" style={{ animationDuration: '95s', animationDelay: '-30s' }}>
          <WoodCloud className="left-[40%] w-16 opacity-90" />
        </div>
        {/* hills across the bay, dark and thin-lined */}
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="par-far absolute inset-x-0 bottom-[30%] h-[22%] w-full">
          <path d="M0 80V44Q40 18 78 40T150 30Q176 14 204 36L240 80z" fill="#16405a" style={edge(0.4)} />
          <path d="M170 80q40-46 74-44t52-22q26-8 46 14t58 16v36z" fill="#11334b" style={edge(0.55)} />
          <path d="M0 80V66q60-18 120-4t120 8t160-10v20z" fill="#0c2a3d" style={edge(0.75)} />
        </svg>
        {/* the bay: two flat bands under the wave-scale pattern */}
        <div className="absolute inset-x-0 bottom-0 h-[30%] border-t-2 border-[#050b14] bg-[var(--sea-top)]">
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[color-mix(in_srgb,var(--sea-top)_55%,var(--sea-deep))]" />
          <svg className="absolute inset-0 size-full opacity-20">
            <rect width="100%" height="100%" fill="url(#night-sei)" />
          </svg>
          <Wave className="sea-wave -top-2 h-3! opacity-70 [animation-duration:14s]" fill="var(--sea-top)" />
          <Wave className="sea-wave top-[34%] h-3! opacity-30 [animation-direction:reverse] [animation-duration:11s]" fill="#8fd3f4" />
        </div>
        {fish.map(([left, high, every, start, colour]) => (
          <span key={left} className="sea-leap absolute bottom-[12%] block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
            {/* drawn facing left, so it is flipped to leap to the right */}
            <span className="block -scale-x-100">
              <Fish className="bottom-0 left-0 h-4 w-7 [filter:url(#night-ink)]" colour={colour} />
            </span>
          </span>
        ))}
      </div>

      {/* the camp: her island, the lighthouse, the palm and the fire; the box keeps the proportions the drawing needs */}
      <div className="absolute right-6 bottom-0 aspect-[2/1] w-56 md:right-auto md:left-0 md:w-[48%]">
        <svg viewBox="0 0 160 80" className="absolute inset-0 size-full overflow-visible" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* the beam stops short of the moon at every point of its sweep */}
          <path className="camp-beam" d="M138 15L60 5v20z" fill="#ffe9a3" opacity="0.18" />
          <g style={{ filter: 'url(#night-ink-fine)' }}>
            <path d="M20 80q8-16 44-16t50-4q34-4 46 20z" fill="#8a7650" />
            {/* the palm, whole: its crown reaches past the drawing's edge, so nothing clips it */}
            <g className="par-near">
              <path d="M154 72q5-14 0-30" fill="none" stroke="#5a3d2a" strokeWidth="3.500" />
              <path d="M154 42q-12-5-20 4q10-3 20-1zM154 42q-4-12-18-9q10 1 16 11zM154 42q6-12 18-8q-11 0-16 10zM154 42q13-2 18 7q-9-5-18-3z" fill="#1f6b50" stroke="#14513c" strokeWidth="0.800" />
            </g>
            <path d="M108 70v-5q0-3 5-3t5 3v5z" fill="#a9744f" stroke="#6b4a2f" strokeWidth="1" />
            <circle cx="113" cy="60" r="2" fill="#fff" stroke="none" />
            {/* lighthouse */}
            <path d="M129 64l4-43h10l4 43z" fill="#e8f4f7" />
            <path d="M131.500 37h13l1 10h-15z" fill="#c9503c" />
            <path d="M132 21h12v2h-12z" fill="#24455c" />
            <rect x="133.500" y="11" width="9" height="10" fill="#ffd166" />
            <path d="M131 11l7-7l7 7z" fill="#c9503c" />
            <rect x="135" y="55" width="6" height="9" rx="3" fill="#24455c" />
            <path d="M88 67l18-5M88 62l18 5" fill="none" stroke="#7a4a2b" strokeWidth="4" />
            <g fill="#6f7f8c">
              {[87, 93, 101, 107].map((x) => (
                <ellipse key={x} cx={x} cy="68" rx="3.500" ry="2.200" />
              ))}
            </g>
          </g>
          {/* the campfire: its pool of light, three tongues of flame and sparks going up */}
          <circle className="camp-glow" cx="97" cy="60" r="18" fill="#ff9a3c" opacity="0.25" />
          <g style={{ filter: 'url(#night-ink-fine)' }}>
            <path className="camp-flame" d="M97 42q11 12 8 18q-2 6-8 6t-8-6q-3-8 8-18z" fill="#ff6b2c" />
            <path className="camp-flame" style={{ animationDelay: '-0.7s' }} d="M95 50q8 7 6 11q-2 4-6 4t-6-4q-1-5 6-11z" fill="#ffa62b" />
            <path className="camp-flame" style={{ animationDelay: '-1.4s' }} d="M98 55q5 4 3.500 7q-1.500 3-4.500 3t-4-3q-1-3 5-7z" fill="#ffe27a" />
          </g>
          {[[40, 46], [122, 38], [70, 14]].map(([x, y], i) => (
            <circle key={x} className="camp-firefly" cx={x} cy={y} r="1.400" fill="#d9f56b" style={{ animationDelay: `${i * 0.8}s` }} />
          ))}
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

      {/* now and then a shooting star crosses the stage; a tap makes a wish on it */}
      <div className="pointer-events-none absolute inset-0">
        <button
          type="button"
          data-slot="button"
          aria-label={t('Make a wish on the shooting star', 'Ước một điều với sao băng')}
          className="camp-shoot pointer-events-auto absolute z-10 size-7 cursor-pointer border-0 bg-transparent p-0"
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
          <span key={wishes} role="status" className="gio-say bg-card text-card-foreground absolute top-[26%] left-[30%] z-10 rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">
            {t('Wish made ✨', 'Đã ước ✨')}
          </span>
        )}
      </div>
    </div>
  );
}
