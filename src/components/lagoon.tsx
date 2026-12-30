'use client';
import { useT } from '@/components/lang';
import { useEffect, useState } from 'react';
import { Island } from './island';
import { Cloud, Wave } from './ocean-scene';

// shafts of sun in the water: left in per cent, width in rem, when each starts to sway
const beams = [[8, 2.5, 0], [27, 4, -3], [52, 2, -1.5], [71, 3.5, -4], [89, 2, -2]] as const;
// the splash: where each drop flies, in pixels
const drops = [[-18, -14], [-8, -22], [4, -24], [14, -18], [22, -8]] as const;

/** Water thrown up where the dolphin breaks the surface. */
const Splash = ({ className, delay }: { className: string; delay: number }) => (
  <span aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
    {drops.map(([x, y]) => (
      <span key={x} className="lagoon-drop absolute size-1.5 rounded-full bg-white" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${delay}s` } as React.CSSProperties} />
    ))}
  </span>
);

/** A chubby baby dolphin, facing right: soft colours, a short snout and a big eye. Its tail wags and it blinks. */
const Dolphin = () => (
  <svg viewBox="0 0 100 60" className="block w-full overflow-visible" strokeLinejoin="round" strokeLinecap="round" stroke="#4a86b8" strokeWidth="1.400">
    {/* the flukes: two soft leaves with a notch between, behind the body so the joint is hidden */}
    <path className="lagoon-tail" d="M24 31C17 29 14 20 6 17q-5 0-3 5q2 6 8 9q-7 2-9 9q-1 6 5 4c8-3 10-10 17-10z" fill="#8fd0f0" />
    {/* one body: plump at the head, narrowing smoothly into the tail, with a little rounded snout */}
    <path d="M20 29C31 29 36 10 56 10c17 0 27 10 29 19q10 0 11 5q0 6-12 6C76 49 62 52 48 49C35 46 31 35 20 34q-3-2 0-5z" fill="#8fd0f0" />
    <path d="M32 40Q50 44 62 38q10-5 22-1q10 1 11-2q1 6-11 5C76 49 62 52 48 49q-10-2-16-9z" fill="#f2fbff" stroke="none" />
    <path d="M44 12q1-11 15-9q-6 3-4 8z" fill="#8fd0f0" />
    <path d="M48 41q-2 11-13 12q0-9 6-14z" fill="#79c2e8" />
    <path d="M34 22q8-8 20-8" fill="none" stroke="#fff" strokeWidth="3" opacity="0.8" />
    <g className="reef-blink" style={{ transformOrigin: '70px 27px' }} stroke="none">
      <circle cx="70" cy="27" r="5.500" fill="#17324a" />
      <circle cx="72" cy="25" r="2.200" fill="#fff" />
      <circle cx="68.500" cy="29.500" r="1" fill="#fff" />
    </g>
    <ellipse cx="64" cy="36" rx="4.500" ry="2.800" fill="#ff9db2" stroke="none" />
    <path d="M74 35q4 5 9 1" fill="none" stroke="#17324a" />
  </svg>
);

const Sailboat = ({ bright }: { bright: boolean }) => (
  <svg viewBox="0 0 60 54" className="sea-rock block w-full overflow-visible" strokeLinejoin="round">
    <path d="M30 4v34" stroke="#5a3d2a" strokeWidth="2.500" />
    <path d="M32 6q20 12 20 28H32z" fill={bright ? '#ff5d8f' : '#fff'} stroke="#24455c" strokeWidth="1.500" />
    <path d="M28 12Q14 22 10 34h18z" fill={bright ? '#ffc83d' : '#ff7a59'} stroke="#24455c" strokeWidth="1.500" />
    {bright && <path d="M31 4l12 3l-12 4z" fill="#38d2e8" />}
    <path d="M4 38h52q-4 12-14 12H18Q8 48 4 38z" fill="#a9744f" stroke="#5a3d2a" strokeWidth="1.500" />
  </svg>
);

/** The reef by day: a bay seen from above and below. A boat and a dolphin at the surface; tap the water to feed the fish. */
export function Lagoon({ onFeed }: { onFeed: (x: number) => boolean }) {
  const t = useT();
  const [jumps, setJumps] = useState(0);
  const [toots, setToots] = useState(0);
  const [food, setFood] = useState<{ x: number; n: number } | null>(null);
  useEffect(() => {
    if (!food) return;
    const timer = setTimeout(() => setFood(null), 2200);
    return () => clearTimeout(timer);
  }, [food]);
  const button = 'focus-visible:ring-ring/50 pointer-events-auto cursor-pointer touch-manipulation rounded-lg border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3';

  return (
    <div className="sea-day absolute inset-0">
      {/* sky, the island across the bay, then the water from the surface down */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-15 bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] md:h-17">
        <Cloud className="top-2 left-[18%] w-14 fill-white!" />
        <Cloud className="top-4 left-[72%] w-10 fill-white! opacity-90" />
        <Island className="right-[4%] bottom-0 h-10 w-32 md:h-12" />
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 top-14 bottom-0 overflow-hidden bg-linear-to-b from-[#5b9fc0] via-[#2f6f9e] to-[#173d63] md:top-16">
        <div className="seigaiha absolute inset-0 opacity-60" />
        {beams.map(([left, width, start]) => (
          <span key={left} className="lagoon-beam absolute -top-2 h-full bg-linear-to-b from-white/55 to-transparent" style={{ left: `${left}%`, width: `${width}rem`, animationDelay: `${start}s` }} />
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 md:h-24">
        <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-3 size-full fill-[#24618c] opacity-60">
          <path d="M0 90V52q20-30 48-8q6-34 40-20t30 36q60 4 92-6q10-40 46-30t34 40q90 8 150-2q12-52 50-34q26-18 40 20q4-24 32-10t28 40q80 6 140-4q14-36 46-22t44 26q70 6 110-4q18-46 52-28t34 32q34-8 58 10V90z" />
        </svg>
        <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-3/5 w-full fill-[#1a4a70] opacity-70">
          <path d="M0 90V60q40-20 70 6q20-40 56-14t40 26q110 6 180-4q24-46 58-18q30-10 36 20q130 10 230 0q20-34 52-18t40 22q120 8 200-6q22-44 60-20t40 20q70 0 138 6v10z" />
        </svg>
      </div>
      <div aria-hidden="true" className="lagoon-shoal pointer-events-none absolute top-20 h-8 w-28 md:top-24">
        {[[0, 8], [18, 0], [24, 18], [44, 6], [52, 22], [70, 12], [88, 2]].map(([x, y]) => (
          <svg key={x} viewBox="0 0 40 24" className="absolute w-3 -scale-x-100 fill-[#0f5f7a] opacity-60" style={{ left: x, top: y }}>
            <path d="M28 12q-10-14-24 0q14 14 24 0l10-9v18z" />
          </svg>
        ))}
      </div>
      {[[12, 0], [33, -1.2], [48, -2.3], [66, -0.6], [80, -1.8]].map(([left, start]) => (
        <span key={left} aria-hidden="true" className="camp-star pointer-events-none absolute top-15 size-1.5 rounded-full bg-white shadow-[0_0_6px_2px_#fff] md:top-17" style={{ left: `${left}%`, animationDelay: `${start}s` }} />
      ))}
      <svg viewBox="0 0 60 20" aria-hidden="true" className="lagoon-gulls pointer-events-none absolute top-3 w-14 fill-none stroke-[#24506b] stroke-[2] [stroke-linecap:round]">
        <path d="M4 10q7-7 12 0q5-7 12 0M36 17q5-5 9 0q4-5 9 0" />
      </svg>

      {/* the water itself is a button: what you drop, the fish come for */}
      <button
        type="button"
        data-slot="button"
        aria-label={t('Feed the fish', 'Cho cá ăn')}
        className={`${button} absolute inset-x-0 top-14 bottom-0 md:top-16`}
        onClick={(e) => {
          const { left, width } = e.currentTarget.getBoundingClientRect();
          // a key press has no pointer: the food goes in the middle
          const x = e.detail ? e.clientX - left : width / 2;
          if (onFeed(x)) setFood({ x, n: (food?.n ?? 0) + 1 });
        }}
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-12 h-4 overflow-hidden md:top-14">
        <Wave className="sea-wave bottom-0 h-3! opacity-90 [animation-duration:9s]" fill="#7fe3dc" />
      </div>
      {food && (
        <span key={food.n} aria-hidden="true" className="pointer-events-none absolute top-14 md:top-16" style={{ left: food.x }}>
          {[-10, -3, 4, 11, 0].map((x, i) => (
            <span key={x} className="lagoon-food absolute size-1.5 rounded-full bg-[#b5651d]" style={{ left: x, animationDelay: `${i * 0.12}s` }} />
          ))}
        </span>
      )}

      <div className="lagoon-boat absolute top-4 w-12 md:top-5 md:w-14">
        <button type="button" data-slot="button" aria-label={t("Sound the boat's horn", 'Bấm còi tàu')} className={`${button} block w-full`} onClick={() => setToots(toots + 1)}>
          <span key={toots} className={`block ${toots ? 'gio-wiggle' : ''}`}>
            <Sailboat bright={toots % 2 === 1} />
          </span>
          {toots > 0 && (
            <span key={`bits${toots}`} aria-hidden="true" className="gio-bit absolute -top-1 left-1/2 text-sm">
              🎵
            </span>
          )}
        </button>
      </div>

      <div className="lagoon-dolphin absolute top-14 w-20 md:top-16 md:w-24">
        <button type="button" data-slot="button" aria-label={t('Make the dolphin leap', 'Cho cá heo nhảy lên')} className={`${button} block w-full`} onClick={(e) => {
            // already out of the water on its own round: a second leap on top would carry it off the strip
            const [, y = '0'] = getComputedStyle(e.currentTarget.parentElement!).translate.split(' ');
            if (parseFloat(y) > -8) setJumps(jumps + 1);
          }}>
          <span key={jumps} className={`block ${jumps ? 'lagoon-jump' : ''}`}>
            <Dolphin />
          </span>
          {jumps > 0 && (
            // up and in again
            <span key={`splash${jumps}`}>
              <Splash className="top-1/2 left-1/4" delay={0} />
              <Splash className="top-1/2 left-3/4" delay={0.85} />
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
