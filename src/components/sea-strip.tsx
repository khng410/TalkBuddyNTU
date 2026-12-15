/** The thin band of sea under the header and the shore above the footer, for signed-in pages. */
import { Gull } from './gull';
import { Leapers, Roost } from './night';
import { Branch, Cloud, Wave } from './ocean-scene';
import { Boat } from './voyage';

export function SeaStrip() {
  return (
    <div aria-hidden="true" className="sea-scene pointer-events-none relative isolate h-16 overflow-hidden bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] md:h-24">
      <span className="sea-sun absolute top-2 right-[7%] size-7 rounded-full bg-[var(--sun)] shadow-[0_0_20px_4px_var(--sun)]/50 md:top-3 md:size-11" />
      <div className="sea-drift absolute inset-0 [animation-delay:-35s] [animation-duration:70s]">
        <Cloud className="top-2 left-[8%] w-14 md:w-24" />
      </div>
      <div className="sea-drift absolute inset-0 [animation-delay:-50s] [animation-duration:100s]">
        <Cloud className="top-1 left-[56%] w-10 opacity-80 md:top-4 md:w-16" />
      </div>
      <Wave className="sea-wave bottom-0 h-9! opacity-60 [animation-duration:13s] md:h-12!" fill="var(--sea-back, var(--sea-top))" />
      <div className="sea-day sea-rock absolute bottom-2 left-[70%] w-8 md:bottom-3 md:w-12">
        <Boat className="w-full" />
      </div>
      {/* between the waves, so the front one laps at the rock */}
      <Roost className="bottom-0 left-[3%] w-24 md:w-36" />
      <Wave className="sea-wave -bottom-1 h-6! [animation-direction:reverse] [animation-duration:9s] md:h-8!" fill="var(--sea-top)" />
      <Leapers className="bottom-1" size="w-4 md:w-7" />
      {/* by day Gió glides to and fro, never out of sight, and turns round at each end */}
      <div className="sea-day sea-glide absolute inset-0">
        <div className="sea-bob">
          <div className="sea-turn absolute top-2.5 left-0 md:top-4">
            <Gull pose="fly" className="block size-10 md:size-14" />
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

export function Shore() {
  return (
    <div aria-hidden="true" className="sea-scene sea-shore pointer-events-none relative isolate h-10 overflow-hidden">
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute bottom-0 h-6 w-full fill-[var(--sand)]">
        <path d="M0 16q150-22 320-4t330 3t300-6t250 4V40H0z" />
      </svg>
      <Branch className="bottom-1 left-[4%] h-9" colour="#ff7a59" />
      <Shell className="bottom-1 left-[24%] w-6" />
      <Starfish className="right-[28%] bottom-0.5 w-6 rotate-12" />
      <Branch className="right-[5%] bottom-1 h-8" colour="#ff5d8f" delay="-3s" />
    </div>
  );
}
