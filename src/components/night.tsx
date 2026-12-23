/** What the sea does at night: Gió flies home to her nest and sleeps, and fish leap where the boat sailed. */
import { Gull } from './gull';
import { MusicNotes } from './music-notes';
import { Fish } from './ocean-scene';

/** A rock with a palm and a nest. The island is there day and night; Gió only at night. */
export function Roost({ className }: { className: string }) {
  return (
    <div className={`absolute aspect-[128/80] ${className}`}>
      <svg viewBox="0 0 128 80" className="absolute inset-0 size-full overflow-visible" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 60Q20 40 28 16" fill="none" stroke="#8a5a3b" strokeWidth="5" />
        <path d="M28 16Q14 6 2 16M28 16Q16 16 10 30M28 16Q30 3 46 4M28 16Q44 12 52 24M28 16Q18 3 10 4" fill="none" stroke="#2f9e74" strokeWidth="5" />
        <path d="M4 80Q10 58 30 57Q44 50 62 56L66 53H112Q122 62 126 80L127 92H3Z" fill="#5d7482" />
        <ellipse cx="88" cy="52" rx="24" ry="6" fill="#6d4a2a" />
      </svg>
      <div className="sea-night absolute top-[22%] left-[52%] w-[34%]">
        {/* she comes in from the right, facing left, and the sleeping bird takes her place */}
        <div className="sea-homing">
          <Gull pose="fly" headphones className="block aspect-square w-full -scale-x-100" />
        </div>
        <div className="sea-asleep absolute inset-0">
          <Gull pose="sleep" headphones className="block aspect-square w-full" />
          <MusicNotes className="top-0 left-1/2" />
          {[0, 1, 2].map((i) => (
            <span key={i} className="sea-zzz absolute top-0 right-0 text-xs font-bold text-[var(--sky-text)] md:text-sm" style={{ animationDelay: `${4 + i}s`, translate: `${i * 40}% ${-i * 35}%` }}>
              z
            </span>
          ))}
        </div>
      </div>
      {/* the front of the nest, in front of her */}
      <svg viewBox="0 0 128 80" className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
        <path d="M63 52q4 12 25 12t25-12q-12 6-25 6t-25-6z" fill="#8a5a3b" />
        <path d="M66 55q14 9 30 5M80 63q16-1 29-9M70 60l-9-4M108 57l9-5" stroke="#c99a62" strokeWidth="2" />
      </svg>
    </div>
  );
}

// where each fish leaps: left edge, how high, how long between leaps, when it starts
const fish = [
  [38, 1, 5, 0, '#ffb627'],
  [46, 0.7, 6.5, -2.5, '#ff8f73'],
  [58, 0.9, 5.5, -4, '#7fd1d8'],
  [66, 0.6, 4.5, -1, '#ff5d8f'],
  [74, 1, 6, -3.5, '#ffb627'],
  [83, 0.75, 5, -1.8, '#ff8f73'],
  [91, 0.55, 7, -5, '#7fd1d8'],
  [31, 0.6, 6, -4.5, '#7fd1d8'],
  [52, 0.45, 4, -2, '#ffb627'],
  [62, 0.8, 5, -0.5, '#ff8f73'],
  [78, 0.5, 4.5, -3, '#ff5d8f'],
] as const;

export function Leapers({ className, size }: { className: string; size: string }) {
  return (
    <div className={`sea-night absolute inset-x-0 ${className}`}>
      {fish.map(([left, high, every, start, colour]) => (
        <span key={left} className="sea-leap absolute bottom-0 block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
          {/* drawn facing left, so it is flipped to leap to the right */}
          <span className="block -scale-x-100">
            <Fish className={`bottom-0 left-0 ${size}`} colour={colour} />
          </span>
        </span>
      ))}
    </div>
  );
}

// shooting stars: left and top in per cent, seconds between two, when the first one starts
const meteors = [
  [22, 4, 7, 0],
  [47, 18, 11, 3],
  [68, 0, 9, 5.5],
  [88, 14, 13, 1.5],
] as const;

export function Meteors({ className }: { className: string }) {
  return (
    <div className={`sea-night pointer-events-none absolute inset-x-0 overflow-hidden ${className}`} aria-hidden="true">
      {meteors.map(([left, top, every, start]) => (
        <span key={left} className="sea-meteor" style={{ left: `${left}%`, top: `${top}%`, animationDuration: `${every}s`, animationDelay: `${start}s` }} />
      ))}
    </div>
  );
}
