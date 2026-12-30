'use client';
import { useT } from '@/components/lang';
import { Tap } from './tap';

/* What lives on the lagoon floor by day. None of it is in the night reef. */

const Octopus = () => (
  <svg viewBox="0 0 60 48" className="lagoon-breathe block size-full overflow-visible" stroke="#b3446c" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round">
    <g className="lagoon-legs" fill="none" stroke="#ff7aa8" strokeWidth="5">
      <path d="M18 30q-4 10-14 12M23 33q0 9-8 14M30 34q-2 8 2 13" />
      <path d="M42 30q4 10 14 12M37 33q0 9 8 14" />
    </g>
    <path d="M12 26C12 10 20 3 30 3s18 7 18 23q0 10-18 10T12 26z" fill="#ff7aa8" />
    <path d="M18 14q4-7 11-7" fill="none" stroke="#fff" strokeWidth="2.500" opacity="0.7" />
    <g stroke="none">
      {[23, 37].map((x) => (
        <g key={x}>
          <circle cx={x} cy="21" r="4.500" fill="#fff" />
          <circle cx={x + 1} cy="22" r="2.600" fill="#2a1240" />
        </g>
      ))}
      <circle cx="18" cy="28" r="2.500" fill="#ff4d7d" />
      <circle cx="42" cy="28" r="2.500" fill="#ff4d7d" />
    </g>
    <path d="M27 28q3 3 6 0" fill="none" />
  </svg>
);

/** An anemone with a clownfish darting in and out of it. */
const Anemone = ({ colour, tip }: { colour: string; tip: string }) => (
  <span className="relative block size-full">
    <svg viewBox="0 0 60 44" className="block size-full overflow-visible" strokeLinecap="round">
      <g className="sea-sway" style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }} fill="none" stroke={colour} strokeWidth="5">
        <path d="M30 40Q8 32 6 16M30 40Q16 26 18 8M30 40Q28 22 30 4M30 40Q44 26 42 8M30 40Q52 32 54 16" />
      </g>
      {[[6, 16], [18, 8], [30, 4], [42, 8], [54, 16]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.500" fill={tip} />
      ))}
      <ellipse cx="30" cy="40" rx="14" ry="5" fill={colour} />
    </svg>
    <svg viewBox="0 0 30 18" className="lagoon-clown absolute top-1/3 left-1/2 w-6" strokeLinejoin="round">
      <path d="M8 9Q14 0 24 6q4 3 0 6q-10 6-16-3l-6 5V4z" fill="#ff8500" stroke="#7a3b00" />
      <path d="M13 4q-2 5 0 10M20 5q-2 4 0 8" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="23" cy="8" r="1.300" fill="#0b2a42" />
    </svg>
  </span>
);

const Sandcastle = () => (
  <svg viewBox="0 0 64 52" className="block size-full overflow-visible" strokeLinejoin="round" stroke="#c08a3e" strokeWidth="1.300">
    <path d="M6 50V24h4v4h4v-4h4v26zM46 50V24h4v4h4v-4h4v26z" fill="#f0c977" />
    <path d="M18 50V18h5v4h5v-4h8v4h5v-4h5v32z" fill="#f7d58c" />
    <path d="M27 50V38q5-8 10 0v12z" fill="#a9742f" />
    <path d="M32 18V2" stroke="#7a5230" />
    <path className="lagoon-flag" d="M32 2l14 5l-14 5z" fill="#ff4d6d" stroke="none" />
    <circle cx="12" cy="36" r="2" fill="#a9742f" />
    <circle cx="52" cy="36" r="2" fill="#a9742f" />
    <path d="M2 50h60" strokeWidth="3" />
  </svg>
);

const Puffer = () => (
  <svg viewBox="0 0 48 40" className="sea-float block size-full overflow-visible" strokeLinejoin="round" strokeLinecap="round" stroke="#a9761b" strokeWidth="1.300">
    <path d="M22 4v-4M33 7l3-4M39 16l5-2M38 29l4 3M28 35l1 5M16 33l-3 4M12 8L9 4" />
    <path d="M10 20L1 12v16z" fill="#ffb627" />
    <circle cx="25" cy="20" r="16" fill="#ffd34d" />
    <path d="M11 26q14 14 28 0q-6 12-15 10q-9-1-13-10z" fill="#fff3c4" stroke="none" />
    <circle cx="31" cy="16" r="4.500" fill="#fff" />
    <circle cx="32.500" cy="16.500" r="2.400" fill="#0b2a42" stroke="none" />
    <ellipse cx="37" cy="25" rx="2.500" ry="3" fill="#ff7a59" />
    <path d="M18 14v.1M15 21v.1M21 24v.1" strokeWidth="3" />
  </svg>
);

/** Round brain coral and tall tube coral: shapes the night reef does not have. */
const Brain = () => (
  <svg viewBox="0 0 60 36" className="block size-full" strokeLinecap="round" fill="none">
    <path d="M2 36Q2 4 30 4t28 32z" fill="#7ed957" stroke="#3d8f2a" strokeWidth="1.500" />
    <path d="M10 30q4-10 10-4t8-6t10 2t12 2M16 16q6-8 12-2t14-2M24 32q6-8 12 0t12-2" stroke="#3d8f2a" strokeWidth="2.500" />
  </svg>
);

const Tubes = () => (
  <svg viewBox="0 0 50 60" className="block size-full overflow-visible" stroke="#5b2a9d" strokeWidth="1.300">
    {[[4, 24, '#b388ff'], [18, 6, '#9d6bff'], [32, 30, '#c9a6ff']].map(([x, y, colour]) => (
      <g key={x}>
        <path d={`M${x} 60V${y}h13v${60 - Number(y)}z`} fill={String(colour)} />
        <ellipse cx={Number(x) + 6.5} cy={y} rx="6.500" ry="3.500" fill="#5b2a9d" />
      </g>
    ))}
  </svg>
);

const Grass = ({ className, delay }: { className: string; delay: string }) => (
  <svg viewBox="0 0 30 50" aria-hidden="true" className={`sea-sway absolute fill-none [stroke-linecap:round] ${className}`} style={{ animationDelay: delay }}>
    <path d="M14 50Q4 32 8 10M16 50Q18 28 12 4M18 50Q28 34 24 16" stroke="#2bb673" strokeWidth="4" />
  </svg>
);

// what lies about on the floor: left in per cent, what it is, how wide
const litter = [[13, 'rocks', 'w-10'], [29, 'pebbles', 'w-8'], [36, 'shell', 'w-4'], [52, 'rocks', 'w-7'], [69, 'pebbles', 'w-9'], [86, 'shell', 'w-3.5'], [94, 'rocks', 'w-11']] as const;

const Litter = ({ kind, className }: { kind: 'rocks' | 'pebbles' | 'shell'; className: string }) => (
  <svg viewBox="0 0 40 16" aria-hidden="true" className={`block ${className}`}>
    {kind === 'rocks' && (
      <>
        <path d="M1 16q1-12 11-13t12 13z" fill="#8fa9b5" />
        <path d="M17 16q2-9 11-9t11 9z" fill="#b4c6cd" />
        <path d="M6 9q3-4 7-3" fill="none" stroke="#fff" strokeWidth="1.500" opacity="0.6" />
      </>
    )}
    {kind === 'pebbles' &&
      [[6, 13, '#e0a979'], [15, 14, '#c9d6dc'], [23, 12, '#f4b8a0'], [33, 14, '#b9a3d6']].map(([x, y, colour]) => <ellipse key={x} cx={x} cy={y} rx="4" ry="2.500" fill={String(colour)} />)}
    {kind === 'shell' && <path d="M20 16L6 8q1-7 8-4q6-6 12 0q7-3 8 4z" fill="#fff0e6" stroke="#d98b6f" strokeWidth="1.500" />}
  </svg>
);

/** Two striped butterflyfish that swim as a pair. */
const Butterfly = ({ className }: { className: string }) => (
  <svg viewBox="0 0 34 30" className={`absolute ${className}`} strokeLinejoin="round">
    {/* drawn facing right */}
    <path d="M10 15L1 7v16z" fill="#ffc400" />
    <path d="M8 15Q14 1 24 6q6 4 9 9q-3 5-9 9Q14 29 8 15z" fill="#ffe14d" stroke="#8a6a00" />
    <path d="M15 6q-4 9 0 18M22 6q-3 9 0 18" fill="none" stroke="#24324a" strokeWidth="2.500" />
    <circle cx="27" cy="13" r="1.600" fill="#0b2a42" />
  </svg>
);

export function LagoonLife() {
  const t = useT();
  return (
    <>
      {litter.map(([left, kind, width]) => (
        <span key={left} className="absolute bottom-0" style={{ left: `${left}%` }}>
          <Litter kind={kind} className={width} />
        </span>
      ))}
      <Grass className="bottom-0 left-[9%] h-8" delay="-3s" />
      <Grass className="bottom-0 left-[34%] h-11" delay="-1.5s" />
      <Grass className="bottom-0 left-[66%] h-7" delay="-2.5s" />
      <Grass className="right-[15%] bottom-0 h-12" delay="-0.5s" />
      <div className="lagoon-pair pointer-events-none absolute top-6 h-10 w-16">
        <Butterfly className="top-0 left-6 w-7" />
        <Butterfly className="bottom-0 left-0 w-5" />
      </div>
      {[[24, 0], [24, -0.5], [62, -1.6], [62, -2.3], [88, -3]].map(([left, start], i) => (
        <span key={`${left}-${start}`} aria-hidden="true" className="reef-bubble absolute bottom-4 rounded-full border border-white" style={{ left: `${left}%`, width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, animationDelay: `${start}s` }} />
      ))}
      <Grass className="bottom-1 left-[1%] h-14" delay="0s" />
      <Grass className="right-[2%] bottom-1 h-16" delay="-2s" />
      <Grass className="bottom-1 left-[51%] h-9" delay="-1s" />
      <Tap label={t('Brush the tube coral', 'Chạm vào san hô ống')} move="gio-wiggle" bits="🫧" className="absolute bottom-2 left-[6%] h-14 w-12">
        <Tubes />
      </Tap>
      <Tap label={t('Visit the clownfish', 'Thăm cá hề')} move="gio-wiggle" bits="🫧" className="absolute bottom-2 left-[17%] h-11 w-15">
        <Anemone colour="#ff5d8f" tip="#ffd166" />
      </Tap>
      <Tap label={t('Build up the sandcastle', 'Xây lâu đài cát')} move="gio-hop" bits="🚩" className="absolute bottom-1 left-[41%] h-13 w-16">
        <Sandcastle />
      </Tap>
      <Tap label={t('Surprise the octopus', 'Làm bạch tuộc giật mình')} move="gio-jump" bits="💨" className="absolute bottom-1 left-[58%] h-12 w-15">
        <Octopus />
      </Tap>
      <Tap label={t('Brush the brain coral', 'Chạm vào san hô não')} move="gio-hop" bits="✨" className="absolute right-[20%] bottom-1 h-9 w-15">
        <Brain />
      </Tap>
      <Tap label={t('Visit the second clownfish', 'Thăm chú cá hề thứ hai')} move="gio-wiggle" bits="🫧" className="absolute right-[8%] bottom-2 h-10 w-13">
        <Anemone colour="#00a6a6" tip="#fff3b0" />
      </Tap>
      <div className="lagoon-puffer absolute top-3 h-9 w-11">
        <Tap label={t('Poke the pufferfish', 'Chọc cá nóc')} move="lagoon-puff" bits="💨" className="block size-full">
          <Puffer />
        </Tap>
      </div>
      {[9, 36, 66, 90].map((left, i) => (
        <span key={left} aria-hidden="true" className="reef-bubble absolute bottom-8 size-1.5 rounded-full border border-white" style={{ left: `${left}%`, animationDelay: `${-i * 1.3}s` }} />
      ))}
    </>
  );
}
