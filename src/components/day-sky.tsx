'use client';
import { useT } from '@/components/lang';
import { useState } from 'react';
import { Fish } from './ocean-scene';
import { Tap } from './tap';

/* The top band by day: a postcard of Nha Trang. Hòn Chồng's rocks, the Trầm Hương tower, the cable car over the bay
   to the island. None of it shows in the dark. */

// flying fish: left in per cent, how high, seconds between leaps, when it starts, colour
const leaps = [[30, 0.7, 5.5, -1, '#ff8500'], [45, 0.6, 6.5, -3.5, '#ff4d6d'], [95, 0.8, 7, -5, '#7b2cbf']] as const;
// the cable's pylons, in per cent across, and when each of the four cabins sets off
const pylons = [50, 68, 86];
// where the wheel's twelve cabins hang, round a centre of 50,48
const spokes = Array.from({ length: 12 }, (_, i) => [Math.round(50 + 40 * Math.cos((i * Math.PI) / 6)), Math.round(48 + 40 * Math.sin((i * Math.PI) / 6))]);
const cabins = [['#24456b', 0], ['#c8372f', -6], ['#24456b', -12], ['#3d5a73', -18]] as const;

// each boulder as its outline, drawn back to front: a low spit, the heap, then the two great blocks stacked at the end
const boulders = [
  'M2 70q1-9 11-10q10 0 11 10z', 'M18 70q-1-13 13-15q14 1 15 15z', 'M40 70l2-13q8-9 20-4l6 17z', 'M62 70q-2-19 14-22q17-1 18 22z',
  'M86 70l1-20q7-12 23-7q10 6 9 27z', 'M112 70q0-17 14-18q14 2 14 18z', 'M52 55q1-11 13-11q10 3 8 13q-11 6-21-2z', 'M72 50q-1-14 14-15q15 0 14 13q-13 8-28 2z',
  'M92 45l2-13q9-8 22-3q8 7 3 16q-13 7-27 0z', 'M95 31q-5-12 3-19q10-6 21-1q7 8 2 18q-12 7-26 2z', 'M99 13q-2-9 7-11q11-2 14 6q1 6-7 7q-9 2-14-2z',
];

/** Hòn Chồng: a spit of pale granite running into the sea, with the great stacked blocks at its end. */
const Rocks = () => (
  <svg viewBox="0 0 142 74" className="block size-full overflow-visible" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id="granite" x1="0.2" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#f6e3c4" />
        <stop offset="0.5" stopColor="#d9b48a" />
        <stop offset="1" stopColor="#8d6c55" />
      </linearGradient>
    </defs>
    <ellipse cx="72" cy="71" rx="72" ry="5" fill="#0d5a6b" opacity="0.35" />
    {boulders.map((d) => (
      <path key={d} d={d} fill="url(#granite)" stroke="#7a5a44" strokeWidth="0.700" />
    ))}
    {/* cracks and the shaded undersides */}
    <path d="M98 27q9 5 22 1M94 43q10 5 23 1M76 47q9 4 20 0M30 58l3 8M76 52l-2 12M104 50l4 15M108 14l-2 14M55 54q6 3 13 0" fill="none" stroke="#7a5a44" strokeWidth="0.900" opacity="0.7" />
    <path d="M101 8q5-4 12-2M100 18q5-4 12-3M96 34q7-4 14-2M76 41q6-4 13-2M66 54q6-4 12-1M92 51q6-4 12-2M24 61q5-4 10-2" fill="none" stroke="#fff6e4" strokeWidth="1.600" opacity="0.8" />
    {/* the scrub that grows between them */}
    <g fill="#4f8a4a">
      {[[47, 55, 5], [53, 53, 4], [58, 56, 3.5], [88, 46, 3.5], [126, 51, 5], [132, 54, 3.5]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} />
      ))}
    </g>
    <g fill="#fff">
      {[[-4, 0], [34, -1.1], [74, -2.2], [112, -0.6]].map(([x, delay]) => (
        <path key={x} className="day-foam" style={{ animationDelay: `${delay}s` }} d={`M${x} 72q5-8 12-3q6-8 13-1q6-5 10 4z`} />
      ))}
      {[[6, 60], [40, 58], [86, 62], [136, 58], [142, 64]].map(([x, y], i) => (
        <circle key={x} className="day-spray" cx={x} cy={y} r="1.400" style={{ animationDelay: `${-i * 0.7}s` }} />
      ))}
    </g>
  </svg>
);

/** The Trầm Hương tower: tall pointed petals folded round a glazed core, standing on a base of carved clouds. */
const TowerArt = () => (
  <svg viewBox="0 0 60 100" className="block size-full overflow-visible" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id="petal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f0b09a" />
        <stop offset="0.45" stopColor="#d98671" />
        <stop offset="1" stopColor="#9d5347" />
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8fd0e8" />
        <stop offset="1" stopColor="#1f4f6e" />
      </linearGradient>
    </defs>
    <path d="M0 100v-4h60v4z" fill="#cfc4b4" />
    <g fill="url(#petal)" stroke="#7d3f36" strokeWidth="0.700">
      {/* the topmost bud */}
      <path d="M30 4q9 12 7 26H23q-2-14 7-26z" />
      {/* two pairs of petals, the outer pair lower */}
      <path d="M17 22q-3 22 1 66h12V46q-4-18-13-24z" />
      <path d="M43 22q3 22-1 66H30V46q4-18 13-24z" />
      <path d="M7 46q-4 18 2 44h14V66q-5-16-16-20z" />
      <path d="M53 46q4 18-2 44H37V66q5-16 16-20z" />
    </g>
    {/* the glass between them, floor by floor */}
    <path d="M30 32q7 12 6 26v30H24V58q-1-14 6-26z" fill="url(#glass)" stroke="#f7ded2" strokeWidth="1.200" />
    <path d="M25 50h10M24 58h12M24 66h12M24 74h12M24 82h12M30 34v54" stroke="#cfeaf5" strokeWidth="0.500" opacity="0.8" />
    {[[25, 52], [31, 68], [25, 76]].map(([x, y], i) => (
      <path key={y} className="day-lamp" d={`M${x} ${y}h4v5h-4z`} fill="#fff4b8" style={{ animationDelay: `${i * 0.5}s` }} />
    ))}
    <path d="M19 30q-2 24 0 52M10 56q-1 14 1 28M27 12q-3 7-2 14" fill="none" stroke="#ffd9c9" strokeWidth="1.200" opacity="0.8" />
    {/* the carved clouds at its feet */}
    <g fill="#f4d9d0" stroke="#b8877c" strokeWidth="0.700">
      <path d="M1 96q-2-10 7-10q1-8 9-6q8 2 6 10q6 0 5 6z" />
      <path d="M59 96q2-10-7-10q-1-8-9-6q-8 2-6 10q-6 0-5 6z" />
      <path d="M21 96q-1-7 6-7q3-6 8-2q7 0 5 9z" />
      <path d="M7 90q3-5 8-2q2 3-2 4m40-2q-3-5-8-2q-2 3 2 4" fill="none" />
    </g>
    <path d="M30 4v-6" stroke="#8a6a3a" strokeWidth="1" />
    <circle className="camp-glow" cx="30" cy="-2" r="4" fill="#ffd166" opacity="0.5" />
    <circle cx="30" cy="-2" r="1.400" fill="#ffd166" />
  </svg>
);

/** Tap the tower and fireworks go off around its crown. */
function Tower() {
  const t = useT();
  const [shows, setShows] = useState(0);
  return (
    <button
      type="button"
      data-slot="button"
      aria-label={t('Set off fireworks over the Trầm Hương tower', 'Bắn pháo hoa trên tháp Trầm Hương')}
      onClick={() => setShows(shows + 1)}
      className="focus-visible:ring-ring/50 pointer-events-auto absolute bottom-2 left-[35%] h-15 w-9 cursor-pointer touch-manipulation rounded-lg border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 md:bottom-3 md:h-22 md:w-13"
    >
      <span key={shows} className={`block size-full ${shows ? 'gio-hop' : ''}`}>
        <TowerArt />
      </span>
      {shows > 0 && (
        <span key={`show${shows}`} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[['-60%', '8%', '#ff5d8f'], ['95%', '0%', '#38b6ff'], ['20%', '-18%', '#ffb627']].map(([left, top, colour], i) => (
            <span key={colour} className="day-firework absolute size-9 rounded-full md:size-12" style={{ left, top, animationDelay: `${i * 0.25}s`, background: `repeating-conic-gradient(${colour} 0 7deg, #0000 7deg 30deg)` }} />
          ))}
        </span>
      )}
    </button>
  );
}

/** A pylon of the Vinpearl line: red and white lattice steel on a yellow deck, on yellow legs in the sea. */
const Pylon = ({ left }: { left: number }) => (
  <svg viewBox="0 0 24 60" preserveAspectRatio="none" aria-hidden="true" className="absolute top-7 h-[calc(100%-2rem)] w-5 -translate-x-1/2 md:top-11 md:h-[calc(100%-3rem)] md:w-8" style={{ left: `${left}%` }} strokeLinejoin="round">
    <path d="M5 50h3v10H5zM16 50h3v10h-3z" fill="#e0a100" />
    <path d="M2 45h20v6H2z" fill="#ffc21f" stroke="#a87700" strokeWidth="0.600" />
    {/* one lattice, white, then the same in red on alternate bands */}
    {[['#fff', undefined], ['#d9362f', '8 8']].map(([colour, dash]) => (
      <path key={String(colour)} d="M11 5Q10 28 4 45M13 5q1 23 7 40" fill="none" stroke={String(colour)} strokeWidth="1.800" strokeDasharray={dash} />
    ))}
    <path d="M10.500 14l3.200 8M13.500 14l-3.200 8M10 24l4.800 9M14 24l-4.800 9M8.500 33l9 12M15.500 33l-9 12M10 24h4M8.500 33h7" fill="none" stroke="#b8453c" strokeWidth="0.600" />
    {/* the crossarm with its wheels */}
    <path d="M3 3h18M12 5V1M5 3v3M19 3v3" stroke="#b8362f" strokeWidth="1.600" />
    <circle cx="5" cy="6.500" r="1.300" fill="#37474f" />
    <circle cx="19" cy="6.500" r="1.300" fill="#37474f" />
  </svg>
);

/** The cable car over the bay: a sagging cable, and cabins that dip along it and swing. Tap it and they all swing wide. */
function CableCar() {
  const t = useT();
  const [swings, setSwings] = useState(0);
  return (
    <>
      {pylons.map((left) => (
        <Pylon key={left} left={left} />
      ))}
      <svg viewBox="0 0 36 10" preserveAspectRatio="none" aria-hidden="true" className="absolute top-7 left-1/2 h-2.5 w-[36%] overflow-visible fill-none stroke-[#34505f] md:top-11 md:h-3.5">
        <path d="M0 0Q9 20 18 0Q27 20 36 0" vectorEffect="non-scaling-stroke" />
      </svg>
      <button
        type="button"
        data-slot="button"
        aria-label={t('Swing the cable car', 'Đu đưa cáp treo')}
        onClick={() => setSwings(swings + 1)}
        className="focus-visible:ring-ring/50 pointer-events-auto absolute top-7 left-1/2 h-10 w-[36%] cursor-pointer touch-manipulation rounded-lg border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 md:top-11 md:h-13"
      >
        {swings > 0 && (
          <span key={swings} aria-hidden="true" className="gio-bit absolute top-0 left-1/2 text-sm">
            🎶
          </span>
        )}
      </button>
      <div aria-hidden="true">
        {cabins.map(([colour, delay]) => (
          <span key={delay} className="day-cabin absolute top-7 block w-4 md:top-11 md:w-6" style={{ animationDelay: `${delay}s` }}>
            <span key={swings} className={`block ${swings ? 'day-swing' : 'day-sway'}`} style={{ animationDelay: `${delay / 6}s` }}>
              <svg viewBox="0 0 24 30" className="block w-full overflow-visible" strokeLinejoin="round">
                <path d="M12 0q4 4 0 9" stroke="#37474f" strokeWidth="1.600" fill="none" />
                <path d="M2 16q0-8 10-8t10 8v6q0 6-10 6T2 22z" fill={colour} stroke="#16283a" strokeWidth="0.900" />
                <path d="M3.500 14q8.500-3 17 0v7q-8.500 3-17 0z" fill="#9fd3e8" />
                <path d="M9 12.500v10M15 12.500v10" stroke={colour} strokeWidth="1" />
                <path d="M5 15q3-1.500 6-1.500" fill="none" stroke="#fff" strokeWidth="1.400" opacity="0.9" />
                <path d="M6 26h12" stroke="#fff" strokeWidth="0.800" opacity="0.5" />
              </svg>
            </span>
          </span>
        ))}
      </div>
    </>
  );
}

/** The island's Sky Wheel: a white double rim, coloured cabins that stay upright as it turns, on two steel legs. */
const SkyWheel = () => (
  <svg viewBox="0 0 100 100" className="block size-full overflow-visible" strokeLinecap="round">
    <path d="M50 48L27 98M50 48l23 50M36 79h28" fill="none" stroke="#f4f8fa" strokeWidth="4.500" />
    <path d="M50 48L27 98M50 48l23 50" fill="none" stroke="#5d7a8c" strokeWidth="1" />
    <path d="M18 99h64" stroke="#5d7a8c" strokeWidth="3" />
    <g className="day-wheel">
      <g fill="none" stroke="#fff">
        <circle cx="50" cy="48" r="40" strokeWidth="2.600" />
        <circle cx="50" cy="48" r="33" strokeWidth="1.200" />
        {spokes.map(([x, y]) => (
          <path key={`${x} ${y}`} d={`M50 48L${x} ${y}`} strokeWidth="1" />
        ))}
      </g>
      <circle cx="50" cy="48" r="36.500" fill="none" stroke="#ffd166" strokeWidth="2.200" strokeDasharray="0.1 9.45" />
      {spokes.map(([x, y], i) => (
        <g key={`${x} ${y}`} className="day-gondola" style={{ transformOrigin: `${x}px ${y}px` }}>
          <rect x={x - 4.5} y={y - 1} width="9" height="8" rx="3" fill={['#e5484d', '#ffb627', '#38b6ff', '#ff5d8f'][i % 4]} stroke="#24455c" strokeWidth="0.700" />
          <path d={`M${x - 3} ${y + 2}h6`} stroke="#e3f6fb" strokeWidth="2" />
        </g>
      ))}
    </g>
    <circle cx="50" cy="48" r="6" fill="#ff5d8f" stroke="#fff" strokeWidth="2" />
    <circle className="camp-glow" cx="50" cy="48" r="2" fill="#fff4b8" />
  </svg>
);

/** Far shore: mountains and green hills, and the island the cable car runs to. Behind the waves. */
export function Skyline() {
  return (
    <div className="sea-day absolute inset-0">
      <span aria-hidden="true" className="day-rays absolute top-2 right-[7%] size-7 md:top-3 md:size-11" />
      <svg viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-3 h-1/2 w-full md:bottom-5">
        <path d="M0 60V38q90-30 170-12t150-6t160 26q120 12 240 10q90-6 130-34t100-4t120-10t130 20v32z" fill="#a9cfe8" />
        <path d="M0 60V48q90-20 180-4t200 2t200 14h620z" fill="#86c29a" />
      </svg>
      {/* the island the cable car runs to */}
      <svg viewBox="0 0 140 60" aria-hidden="true" className="absolute right-0 bottom-3 h-9 md:bottom-5 md:h-14">
        <path d="M0 60q20-30 55-28t50-12q25-4 35 16v24z" fill="#4f9a70" />
      </svg>
    </div>
  );
}

/** In front of the waves: the landmarks, each answering a tap, the cable car crossing, fish and light on the water. */
export function BeachDay() {
  const t = useT();
  return (
    <div className="sea-day absolute inset-0">
      <Tap label={t('Splash the rocks of Hòn Chồng', 'Té nước vào Hòn Chồng')} move="gio-wiggle" bits="💦" className="absolute bottom-0 left-[14%] h-9 w-17 md:bottom-1 md:left-[15%] md:h-17 md:w-33">
        <Rocks />
      </Tap>
      <Tower />
      <CableCar />
      <Tap label={t('Spin the Sky Wheel faster', 'Quay vòng đu quay nhanh hơn')} move="day-whirl" bits="🎡" className="absolute right-[1%] bottom-5 size-11 md:bottom-6 md:size-20">
        <SkyWheel />
      </Tap>
      <div aria-hidden="true">
        {leaps.map(([left, high, every, start, colour]) => (
          <span key={left} className="sea-leap absolute bottom-1 block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
            <Fish className="bottom-0 left-0 w-4 -scale-x-100 md:w-6" colour={colour} />
          </span>
        ))}
        {[8, 27, 45, 57, 74, 93].map((left, i) => (
          <span key={left} className="camp-star absolute size-1 rounded-full bg-white shadow-[0_0_5px_2px_#fff]" style={{ left: `${left}%`, bottom: 4 + (i % 3) * 6, animationDelay: `${-i * 0.6}s` }} />
        ))}
      </div>
    </div>
  );
}
