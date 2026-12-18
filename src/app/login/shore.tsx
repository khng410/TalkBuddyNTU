import { Balloon } from '@/components/gio-place';
import { SkyBands, WoodCloud } from '@/components/hero-sky';
import { Island } from '@/components/island';
import { Fish, Wave } from '@/components/ocean-scene';
import { ShoreLife } from './shore-life';

// cloud: top and width, how long one crossing takes and where in it it starts
const clouds = [
  ['top-[18%]', 'w-24', 46, -8],
  ['top-[36%]', 'w-16', 60, -40],
  ['top-[8%]', 'w-14', 52, -30],
] as const;
// fish leaping off the beach: left edge, how high, how long between leaps, when it starts
const fish = [
  [6, 0.9, 5, -1, '#ffb627'],
  [20, 0.6, 6.5, -3.5, '#ff5d8f'],
  [76, 0.8, 5.5, -2, '#ff8f73'],
] as const;
const ink = '#14213d';
const outline = (opacity: number) => ({ stroke: ink, strokeOpacity: opacity, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const });

/**
 * Behind Gió by day, drawn like the home hero: a woodblock print (ukiyo-e) with an ink outline, flat colour, a graded
 * sky, scroll clouds and a wave-scale (seigaiha) pattern on the bay. Nha Trang's hills across the bay, a sun, and a
 * busy beach. Gió stays soft. `shore-life.tsx` gives it weather, a crab and fish that notice each other, and
 * reactions to the sign-in buttons. Colours follow the sea variables, so dawn and sunset follow.
 */
export function Shore({ error }: { error: boolean }) {
  return (
    <div className="sea-day absolute inset-0 overflow-hidden rounded-t-3xl md:rounded-3xl" aria-hidden="true">
      {/* the woodblock outline, as in the hero */}
      <svg width="0" height="0" className="absolute">
        <filter id="shore-ink" x="-8%" y="-8%" width="116%" height="116%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="grown" />
          <feFlood floodColor={ink} result="line" />
          <feComposite in="line" in2="grown" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="shore-sei" width="40" height="20" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#fff" strokeWidth="1">
            <circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="12" /><circle cx="20" cy="20" r="6" />
            <circle cx="0" cy="0" r="18" /><circle cx="0" cy="0" r="12" /><circle cx="0" cy="0" r="6" />
            <circle cx="40" cy="0" r="18" /><circle cx="40" cy="0" r="12" /><circle cx="40" cy="0" r="6" />
          </g>
        </pattern>
      </svg>
      <SkyBands />
      {/* the sun is where the hour of the day puts it: a flat disc with a ring, no rays */}
      <div className="login-sun par-far">
        <span className="block size-12 rounded-full bg-[var(--sun)] ring-2 ring-[var(--sky-text)]/70 outline-2 outline-offset-4 outline-[var(--sun)]/45 md:size-20" />
      </div>
      <div data-shore="balloon" className="sea-drift absolute inset-x-0 top-[24%] h-16" style={{ animationDuration: '90s' }}>
        <Balloon className="pointer-events-auto left-[46%] h-14 w-10 [filter:url(#shore-ink)]" />
      </div>
      {clouds.map(([top, width, takes, from]) => (
        <div key={top} className={`sea-drift absolute inset-x-0 h-10 ${top}`} style={{ animationDuration: `${takes}s`, animationDelay: `${from}s` }}>
          <WoodCloud className={`left-[40%] ${width}`} />
        </div>
      ))}
      {/* two little gulls, far off, in ink */}
      <svg viewBox="0 0 60 20" className="absolute top-[30%] right-[12%] w-12 fill-none stroke-[var(--sky-text)] stroke-[2] [stroke-linecap:round]">
        <path d="M4 10q7-7 12 0q5-7 12 0M36 16q5-5 9 0q4-5 9 0" />
      </svg>
      {/* hills across the bay: pale and thin-lined far off, firmer near */}
      <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="par-far absolute inset-x-0 bottom-[30%] h-[22%] w-full">
        <path d="M0 80V44Q40 18 78 40T150 30Q176 14 204 36L240 80z" fill="#a9d2df" style={outline(0.35)} />
        <path d="M170 80q40-46 74-44t52-22q26-8 46 14t58 16v36z" fill="#8cc3d4" style={outline(0.5)} />
        <path d="M0 80V66q60-18 120-4t120 8t160-10v20z" fill="#79b48f" style={outline(0.7)} />
      </svg>
      {/* the bay: two flat bands of colour under the wave-scale pattern */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] border-t-2 border-[#14213d] bg-[var(--sea-top)]">
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[color-mix(in_srgb,var(--sea-top)_55%,var(--sea-deep))]" />
        <svg className="absolute inset-0 size-full opacity-25">
          <rect width="100%" height="100%" fill="url(#shore-sei)" />
        </svg>
        <Wave className="sea-wave -top-2 h-3! [animation-duration:14s]" fill="var(--sea-top)" />
        <Wave className="sea-wave top-[30%] h-3! opacity-40 [animation-direction:reverse] [animation-duration:11s]" fill="#fff" />
      </div>
      {/* where the wind and the leaping fish draw ripples on the water */}
      <div data-shore="ripples" className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] overflow-hidden" />
      {fish.map(([left, high, every, start, colour]) => (
        <span key={left} className="sea-leap absolute bottom-[12%] block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
          <span className="block -scale-x-100">
            <Fish className="bottom-0 left-0 h-4 w-7 [filter:url(#shore-ink)]" colour={colour} />
          </span>
        </span>
      ))}
      <div className="par-near pointer-events-none absolute inset-0">
      {/* the beach: the whole banner on a phone, the left of the stage on wider screens */}
      <div className="absolute bottom-0 left-0 h-28 w-full md:h-44 md:w-[52%]">
      <Island className="h-full w-full [filter:url(#shore-ink)]">
        {/* a sandcastle, a beach ball and two shells */}
        <g stroke="#c99a4a" strokeWidth="1" strokeLinejoin="round">
          <path d="M26 58V46h4v3h3v-3h4v3h3v-3h4v12z" fill="#e9c579" />
          <path d="M31 46v-9h3v3h3v-3h3v9z" fill="#e9c579" />
          <path d="M37 37v-8l8 3l-8 3" fill="#ff5d8f" />
        </g>
        <path d="M34 58v-4q2-3 4 0v4z" fill="#8a5a3b" />
        <path d="M70 60q-5-8 3-9q8 1 3 9z" fill="#ffc2b3" stroke="#d9705c" strokeWidth="0.800" />
        <path d="M136 60q-4-6 2-7q6 1 2 7z" fill="#fff" stroke="#c99a4a" strokeWidth="0.800" />
      </Island>
      </div>
      </div>
      {/* grains of sand the wind blows along the beach */}
      <div data-shore="specks" className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] overflow-hidden" />
      {/* sparkles from the chest, and anything else that flies up out of the beach */}
      <div data-shore="play" className="pointer-events-none absolute inset-0 overflow-hidden" />
      <ShoreLife error={error} />
    </div>
  );
}
