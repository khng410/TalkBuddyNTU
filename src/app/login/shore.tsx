import { Balloon } from '@/components/gio-place';
import { Island } from '@/components/island';
import { Cloud, Fish, Wave } from '@/components/ocean-scene';

// cloud: top and width, how long one crossing takes and where in it it starts
const clouds = [
  ['top-[18%]', 'w-20', 46, -8],
  ['top-[34%]', 'w-14', 60, -40],
  ['top-[9%]', 'w-10', 52, -30],
] as const;
// fish leaping off the beach: left edge, how high, how long between leaps, when it starts
const fish = [
  [6, 0.9, 5, -1, '#ffb627'],
  [20, 0.6, 6.5, -3.5, '#ff5d8f'],
  [76, 0.8, 5.5, -2, '#ff8f73'],
] as const;

/** Behind Gió by day: Nha Trang's hills across the bay, sun, clouds, and a busy beach. */
export function Shore() {
  return (
    <div className="sea-day absolute inset-0 overflow-hidden rounded-t-3xl md:rounded-l-3xl md:rounded-tr-none" aria-hidden="true">
      {/* the sun is where the hour of the day puts it */}
      <div className="login-sun par-far">
        <svg viewBox="0 0 60 60" className="size-12 md:size-20">
          <g className="origin-center motion-safe:animate-[spin_40s_linear_infinite]">
            <path d="M30 2v8M30 50v8M2 30h8M50 30h8M10 10l6 6M44 44l6 6M10 50l6-6M44 16l6-6" style={{ stroke: 'var(--sun)' }} strokeWidth="3.500" strokeLinecap="round" />
          </g>
          <circle cx="30" cy="30" r="14" style={{ fill: 'var(--sun)' }} />
        </svg>
      </div>
      <div className="sea-drift absolute inset-x-0 top-[24%] h-16" style={{ animationDuration: '90s' }}>
        <Balloon className="left-[46%] h-14 w-10" />
      </div>
      {clouds.map(([top, width, takes, from]) => (
        <div key={top} className={`sea-drift absolute inset-x-0 h-10 ${top}`} style={{ animationDuration: `${takes}s`, animationDelay: `${from}s` }}>
          <Cloud className={`left-[40%] fill-white! ${width}`} />
        </div>
      ))}
      {/* two little gulls, far off */}
      <svg viewBox="0 0 60 20" className="absolute top-[30%] right-[12%] w-12 fill-none stroke-[#5b8296] stroke-[2] [stroke-linecap:round]">
        <path d="M4 10q7-7 12 0q5-7 12 0M36 16q5-5 9 0q4-5 9 0" />
      </svg>
      {/* hills across the bay */}
      <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="par-far absolute inset-x-0 bottom-[30%] h-[22%] w-full">
        <path d="M0 80V44Q40 18 78 40T150 30Q176 14 204 36L240 80z" fill="#a9d2df" />
        <path d="M170 80q40-46 74-44t52-22q26-8 46 14t58 16v36z" fill="#8cc3d4" />
        <path d="M0 80V66q60-18 120-4t120 8t160-10v20z" fill="#79b48f" />
      </svg>
      {/* the bay */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-linear-to-b from-[#5cc4d3] to-[#2a98b0]">
        <Wave className="sea-wave -top-2 h-3! [animation-duration:14s]" fill="#5cc4d3" />
        <Wave className="sea-wave top-[30%] h-3! opacity-40 [animation-direction:reverse] [animation-duration:11s]" fill="#fff" />
      </div>
      {fish.map(([left, high, every, start, colour]) => (
        <span key={left} className="sea-leap absolute bottom-[12%] block" style={{ left: `${left}%`, '--high': high, animationDuration: `${every}s`, animationDelay: `${start}s` } as React.CSSProperties}>
          <span className="block -scale-x-100">
            <Fish className="bottom-0 left-0 h-4 w-7" colour={colour} />
          </span>
        </span>
      ))}
      <div className="par-near absolute inset-0">
      <Island className="h-28 w-full md:h-48">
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
  );
}
