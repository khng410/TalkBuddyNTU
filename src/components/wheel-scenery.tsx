import { SeaAnimal } from '@/components/animals';
import { Branch, Fan, Fish } from '@/components/ocean-scene';
import { Shell, Starfish } from '@/components/sea-strip';
import { Boat } from '@/components/voyage';

/**
 * The finer detail of the wheel's scene, apart from the parts that react to the visitor (wheel-sea.tsx). Light and dark
 * each get their own: the day has a boat, birds, wisps, glints, a shoal, jellyfish and a turtle; the night has stars,
 * and the water fills with glowing plankton. (`sea-day` and `sea-night` show one or the other; the rest is for both.)
 */

// [top %, width, colour, seconds to cross, delay, way: 1 right, -1 left]
const swimmers = [
  [16, 'w-5', '#7fd1d8', 40, -6, 1],
  [31, 'w-8', '#ff8f73', 62, -30, -1],
  [52, 'w-6', '#c4b5fd', 50, -12, 1],
  [72, 'w-9', '#ffb627', 72, -44, -1],
  [24, 'w-4', '#ffd166', 34, -20, 1],
  [60, 'w-5', '#7fd1d8', 44, -3, -1],
] as const;

// the distant shore: two ridges, tinted from the scene's own colours so they are blue-green by day and deep teal by night
const ridge = (mix: number) => ({ fill: `color-mix(in srgb, var(--sky-low) ${mix}%, var(--sea-top))` });

const Jelly = ({ className, delay }: { className: string; delay: string }) => (
  <svg viewBox="0 0 30 52" className={`ws-jelly sea-jelly absolute ${className}`} style={{ animationDelay: delay }}>
    <path d="M3 20C3 4 27 4 27 20Q22 17 19 20Q15 17 11 20Q7 17 3 20z" fill="#ffc8e6" opacity="0.85" />
    <path d="M9 21q-3 10 1 18t-1 12M15 21q3 12-1 20t2 11M21 21q3 10-1 18t1 12" fill="none" stroke="#ffc8e6" strokeWidth="1.600" strokeLinecap="round" opacity="0.8" />
  </svg>
);

/** Above the water: the stars (night), the far shore, a boat, birds, wisps of cloud. */
export function SkyDetail() {
  return (
    <>
      <div className="sea-stars absolute inset-0" />
      <div className="sea-day sea-drift absolute inset-0 [animation-delay:-20s] [animation-duration:75s]">
        <span className="absolute top-[26%] left-[28%] h-1.5 w-28 rounded-full bg-white/70" />
        <span className="absolute top-[30%] left-[36%] h-1.5 w-16 rounded-full bg-white/60" />
        <span className="absolute top-[46%] left-[70%] h-1.5 w-24 rounded-full bg-white/50" />
      </div>
      {/* a small flock crosses the high sky; it is already part-way across when the page opens */}
      <div className="sea-day ws-sail absolute top-[12%] left-[22%] h-8 w-20 [--from:-10%] [--to:105%] [animation-delay:-14s] [animation-duration:48s]">
        {[
          [0, 6],
          [26, 0],
          [50, 10],
        ].map(([x, y], i) => (
          <svg key={i} viewBox="0 0 30 12" className="absolute w-6 fill-none stroke-[var(--gull)]" strokeWidth="2.200" strokeLinecap="round" style={{ left: x, top: y }}>
            <path d="M2 8q6-8 13 0q7-8 13 0" />
          </svg>
        ))}
      </div>
      <svg aria-hidden="true" viewBox="0 0 400 70" preserveAspectRatio="none" className="dp-far absolute inset-x-0 bottom-0 h-16 w-full opacity-70" style={ridge(55)}>
        <path d="M0 70V40Q25 14 60 34T120 26Q160 4 205 30T285 22Q330 8 365 28T400 24V70z" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 400 50" preserveAspectRatio="none" className="dp-mid absolute inset-x-0 bottom-0 h-10 w-full opacity-90" style={ridge(25)}>
        <path d="M0 50V30Q40 8 90 28T180 22Q230 12 270 30T350 20Q380 14 400 26V50z" />
      </svg>
      <div className="sea-day ws-sail absolute bottom-2 left-[58%] w-11 [--from:-14%] [--to:104%] [animation-delay:-20s] [animation-duration:75s]">
        <div className="sea-bob relative">
          <Boat className="w-full" />
        </div>
      </div>
    </>
  );
}

/** In the water: glints on the surface, a shoal, jellyfish, a turtle, an octopus, snow, and at night glowing plankton. */
export function DeepDetail() {
  return (
    <>
      {/* sun on the surface */}
      <div className="sea-day absolute inset-x-0 top-1 h-6">
        {[8, 19, 33, 47, 58, 71, 83, 92].map((left, i) => (
          <span key={left} className="ws-glint absolute h-0.5 w-3 rounded-full bg-white/80" style={{ left: `${left}%`, top: `${(i * 7) % 18}px`, animationDelay: `${-i * 0.7}s` }} />
        ))}
      </div>
      {/* a shoal that swims as one */}
      <div className="sea-drift absolute inset-0 [animation-delay:-14s] [animation-duration:58s]">
        <div className="absolute top-[44%] left-[30%] h-10 w-20">
          {[
            [0, 8],
            [14, 0],
            [14, 18],
            [28, 8],
            [42, 0],
            [42, 18],
            [56, 8],
          ].map(([x, y], i) => (
            <span key={i} className="sea-bob absolute block aspect-[40/24] w-4" style={{ left: x, top: y, animationDelay: `${-i * 0.5}s` }}>
              <Fish className="inset-0 size-full -scale-x-100" colour="#ffe08a" />
            </span>
          ))}
        </div>
      </div>
      <div className="sea-drift absolute inset-0 [animation-delay:-45s] [animation-duration:85s]">
        <SeaAnimal kind="turtle" className="absolute top-[62%] left-[40%] w-12 text-[#24455c]" />
      </div>
      {/* fish on their own, each its own size, colour, speed and way */}
      {swimmers.map(([top, size, colour, secs, delay, way], i) => (
        <div key={i} className="sea-drift absolute inset-0" style={{ animationDuration: `${secs}s`, animationDelay: `${delay}s`, animationDirection: way < 0 ? 'reverse' : 'normal' }}>
          <span className={`sea-bob absolute block aspect-[40/24] ${size}`} style={{ top: `${top}%`, left: `${(i * 23) % 75}%`, animationDelay: `${-i}s` }}>
            <Fish className={`inset-0 size-full ${way > 0 ? '-scale-x-100' : ''}`} colour={colour} />
          </span>
        </div>
      ))}
      {/* a second, bigger shoal, swimming the other way, low in the water */}
      <div className="sea-drift absolute inset-0 [animation-delay:-30s] [animation-direction:reverse] [animation-duration:66s]">
        <div className="absolute top-[68%] left-[55%] h-12 w-24">
          {[
            [0, 10],
            [12, 2],
            [12, 20],
            [26, 10],
            [26, 28],
            [40, 2],
            [40, 20],
            [54, 10],
            [68, 18],
          ].map(([x, y], i) => (
            <span key={i} className="sea-bob absolute block aspect-[40/24] w-4" style={{ left: x, top: y, animationDelay: `${-i * 0.4}s` }}>
              <Fish className="inset-0 size-full" colour="#9be7ff" />
            </span>
          ))}
        </div>
      </div>
      {/* an octopus drifts above the sand */}
      <SeaAnimal kind="octopus" className="sea-float absolute bottom-3 left-[15%] w-12 text-[#24455c]" />
      <Jelly className="top-[26%] left-[7%] w-6" delay="0s" />
      <Jelly className="top-[48%] right-[9%] w-7" delay="-3s" />
      {/* marine snow */}
      {[10, 27, 44, 62, 79, 91].map((left, i) => (
        <span key={left} className="dp-snow absolute top-0 size-1 rounded-full bg-white/50 [--strip:11rem]" style={{ left: `${left}%`, '--d': `${18 + i * 4}s`, animationDelay: `${-i * 3.4}s` } as React.CSSProperties} />
      ))}
      {/* night: plankton that glows, and slides a little as the pointer moves */}
      <div className="sea-night dp-near absolute inset-0">
        {[
          [6, 12],
          [14, 58],
          [22, 30],
          [31, 74],
          [40, 18],
          [47, 52],
          [55, 82],
          [63, 26],
          [71, 64],
          [79, 12],
          [86, 44],
          [93, 76],
        ].map(([left, top], i) => (
          <span key={i} className="ws-plankton absolute size-1.5 rounded-full bg-[#8ff7ea]" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${-i * 0.9}s`, animationDuration: `${3 + (i % 4)}s` }} />
        ))}
      </div>
    </>
  );
}

/** On the sand: more coral, a starfish, shells and pebbles, and at night a few plankton. */
export function FloorDetail() {
  return (
    <>
      <Fan className="bottom-3 left-[24%] w-8" colour="#ff9db0" delay="-4s" />
      <Branch className="right-[26%] bottom-3 w-8" colour="#ffb88a" delay="-5s" />
      <Starfish className="right-[36%] bottom-1 w-7 rotate-12" />
      <Shell className="bottom-1 left-[58%] w-6" />
      <Shell className="bottom-0.5 left-[8%] w-5 -rotate-12" />
      {[18, 46, 69, 84].map((left, i) => (
        <span key={left} className="absolute rounded-full bg-[color-mix(in_srgb,var(--sand)_70%,#4a6f7d)]" style={{ left: `${left}%`, bottom: `${i % 2 ? 2 : 6}px`, width: 8 + (i % 3) * 4, height: 5 + (i % 2) * 3 }} />
      ))}
      <div className="sea-night absolute inset-0">
        {[12, 33, 52, 74, 90].map((left, i) => (
          <span key={left} className="ws-plankton absolute size-1.5 rounded-full bg-[#8ff7ea]" style={{ left: `${left}%`, top: `${20 + (i % 3) * 22}%`, animationDelay: `${-i * 1.1}s`, animationDuration: `${3.5 + (i % 3)}s` }} />
        ))}
      </div>
    </>
  );
}
