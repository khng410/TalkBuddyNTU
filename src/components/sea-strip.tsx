/** The thin band of sea under the header for signed-in pages, and two small finds for the sand. */
import { BeachDay, Skyline } from './day-sky';
import { Gull } from './gull';
import { MusicNotes } from './music-notes';
import { Leapers, Meteors, Roost } from './night';
import { Cloud, Wave } from './ocean-scene';
import { SeaBeat } from './sea-beat';
import { Boat } from './voyage';

// shining stars: left and top in per cent, size in pixels, when each starts to shine
const stars = [
  [3, 8, 8, 0], [13, 30, 6, -1.4], [19, 6, 10, -0.7], [27, 24, 7, -2.1], [34, 10, 12, -1], [42, 36, 6, -2.8], [48, 5, 9, -1.8],
  [55, 22, 11, -0.3], [62, 40, 7, -2.4], [68, 8, 8, -1.2], [74, 30, 12, -0.5], [81, 12, 6, -2], [86, 42, 9, -1.6], [97, 18, 8, -0.9],
] as const;

export function SeaStrip() {
  return (
    <div className="sea-scene pointer-events-none relative isolate h-20 overflow-hidden bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] md:h-28">
      <span className="sea-sun absolute top-2 right-[7%] size-7 rounded-full bg-[var(--sun)] ring-2 ring-[#f7f1e1] md:top-3 md:size-11" />
      <div className="sea-night absolute inset-0">
        {stars.map(([left, top, size, start]) => (
          <svg key={left} viewBox="0 0 10 10" className="camp-star absolute drop-shadow-[0_0_3px_#fff6c9]" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${start}s` }}>
            <path d="M5 0q.6 4.4 5 5q-4.4.6-5 5q-.6-4.4-5-5q4.4-.6 5-5z" fill="#fff6c9" />
          </svg>
        ))}
      </div>
      <Meteors className="inset-y-0" />
      <div className="sea-drift absolute inset-0 [animation-delay:-35s] [animation-duration:70s]">
        <Cloud className="top-2 left-[8%] w-14 md:w-24" />
      </div>
      <div className="sea-drift absolute inset-0 [animation-delay:-50s] [animation-duration:100s]">
        <Cloud className="top-1 left-[56%] w-10 opacity-80 md:top-4 md:w-16" />
      </div>
      <Skyline />
      <SeaBeat />
      <Wave swell={1.3} className="sea-wave bottom-0 h-9! opacity-60 [animation-duration:13s] md:h-12!" fill="var(--sea-back, var(--sea-top))" />
      <div className="sea-day sea-rock absolute bottom-2 left-[70%] w-8 md:bottom-3 md:w-12">
        <Boat className="w-full" />
      </div>
      {/* between the waves, so the front one laps at the rock */}
      <Roost className="bottom-0 left-[3%] w-24 md:w-36" />
      <Wave swell={1.1} className="sea-wave -bottom-1 h-6! [animation-direction:reverse] [animation-duration:9s] md:h-8!" fill="var(--sea-top)" />
      <BeachDay />
      <Leapers className="bottom-1" size="w-4 md:w-7" />
      {/* by day Gió glides to and fro, never out of sight, and turns round at each end */}
      <div className="sea-day sea-glide absolute inset-0">
        <div className="sea-bob">
          <div className="absolute top-2.5 left-0 md:top-4">
            <span data-lift="8" className="music-lift block">
              <span className="sea-turn block"><Gull pose="fly" headphones className="block size-10 md:size-14" /></span>
              {/* outside the turn, so the notes are never drawn backwards */}
              <MusicNotes className="top-0 left-1/2" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export const Starfish = ({ className }: { className: string }) => (
  <svg viewBox="0 0 32 32" className={`absolute ${className}`}>
    <path d="M16 4l3.500 8.500l9 1l-6.500 6.500l2 9l-8-4.500l-8 4.500l2-9l-6.500-6.500l9-1z" fill="#ff7a59" stroke="#ff7a59" strokeWidth="5" strokeLinejoin="round" />
    <path d="M16 11v.100M13 18v.100M19 18v.100M16 16v.100" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const Shell = ({ className }: { className: string }) => (
  <svg viewBox="0 0 32 28" className={`absolute ${className}`}>
    <path d="M12 26L3 13q-1-5 4-5q0-5 5-4q4-5 8 0q5-1 5 4q5 0 4 5l-9 13z" fill="#ffc2b3" stroke="#d9705c" strokeWidth="1.800" strokeLinejoin="round" />
    <path d="M16 23V6M14 23L8 10M18 23l6-13" fill="none" stroke="#d9705c" strokeWidth="1.500" strokeLinecap="round" />
  </svg>
);
