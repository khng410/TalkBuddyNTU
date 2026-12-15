import { Fish, Wave } from './ocean-scene';
import { Island } from './island';
import { NightCamp } from './night-camp';
import { PointerVars } from './pointer-vars';
import { TapGull } from './tap-gull';

/** A hot-air balloon, far off. */
export const Balloon = ({ className }: { className: string }) => (
  <svg viewBox="0 0 30 40" className={`absolute ${className}`} stroke="#8a5a3b" strokeWidth="1" strokeLinejoin="round">
    <path d="M15 1q13 0 13 13q0 8-9 14h-8q-9-6-9-14Q2 1 15 1z" fill="#ff7a59" />
    <path d="M15 1q-6 6-4 27h8q2-21-4-27z" fill="#fff" />
    <path d="M11 28l1 5m7-5l-1 5" fill="none" />
    <rect x="11.500" y="33" width="7" height="5" rx="1" fill="#c99a62" />
  </svg>
);

/**
 * Gió by day, as the hour of the day in Nha Trang has her: at dawn on her island stretching, through the day
 * flying in sunglasses, at sunset watching the sun go down. `perch` is where she sits on the island, in the box.
 */
export function DayGio({ size, perch }: { size: string; perch: string }) {
  return (
    <>
      <div className="gio-at gio-at-day absolute inset-0"><TapGull className={size} perch={perch} idle="wait" shades /></div>
      <div className="gio-at gio-at-dawn absolute inset-0"><TapGull className={size} perch={perch} idle="cheer" idleMove="gio-stretch" /></div>
      <div className="gio-at gio-at-sunset absolute inset-0"><TapGull className={size} perch={perch} idle="wait" idleMove="gio-nod" tired /></div>
    </>
  );
}

/** Gió's place in a box of its own, 5rem high: her island by day, her lighthouse camp by night. `tier` says how far the island has grown. */
export function GioPlace({ tier = 5 }: { tier?: number }) {
  return (
    <>
      <PointerVars />
      <div className="sea-scene sea-day absolute inset-0">
        <span className="gio-sun par-far" aria-hidden="true" />
        {/* things that happen in the sky and the water, clear of Gió's speech bubble */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="sea-drift absolute inset-x-0 top-0 h-9" style={{ animationDuration: '70s' }}>
            <Balloon className="left-[45%] h-9 w-7" />
          </div>
          {[[14, 0.7, 5.5, -1, '#ffb627'], [34, 0.5, 7, -4, '#ff5d8f']].map(([left, high, every, start, colour]) => (
            <span key={left} className="sea-leap absolute bottom-1" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
              <span className="block -scale-x-100"><Fish className="bottom-0 left-0 h-3 w-5" colour={colour as string} /></span>
            </span>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-6 overflow-hidden" aria-hidden="true">
          <Wave className="sea-wave bottom-0 h-5! opacity-60 [animation-duration:11s]" fill="var(--sea-water)" />
          <Wave className="sea-wave -bottom-1 h-3.5! opacity-80 [animation-direction:reverse] [animation-duration:7s]" fill="var(--sea-water)" />
        </div>
        <div className="par-near absolute inset-0">
          <Island tier={tier} className="h-16 w-full max-w-52" />
        </div>
        <DayGio size="size-12" perch="right-[5.4rem] bottom-3.5" />
      </div>
      <div className="sea-night absolute inset-0">
        <NightCamp tier={tier} />
      </div>
    </>
  );
}
