/** The sea off Nha Trang: sky, clouds and seagulls above, coral reef and sand below, the content floating between. */

/** A scroll-curled cloud with an ink line, as in woodblock prints. */
export const Cloud = ({ className }: { className: string }) => (
  <svg viewBox="0 0 160 70" className={`absolute fill-[var(--cloud)] ${className}`} strokeLinejoin="round" strokeLinecap="round">
    <path d="M12 58Q0 56 4 46Q8 38 22 40Q22 24 40 22Q50 8 70 14Q84 2 102 14Q122 8 130 28Q150 28 150 44Q158 56 140 58Z" stroke="var(--sky-text)" strokeWidth="2.5" />
    <path d="M34 50q6-10 14-4q4 6-4 8M70 44q8-12 18-4q4 8-6 10M108 48q6-8 14-3" fill="none" stroke="var(--sky-text)" strokeWidth="2" opacity="0.6" />
  </svg>
);

const Seagull = ({ className, delay }: { className: string; delay: string }) => (
  <svg viewBox="0 0 60 30" className={`absolute fill-none stroke-[var(--gull)] stroke-[3] [stroke-linecap:round] ${className}`}>
    <g className="sea-flap" style={{ animationDelay: delay }}>
      <path d="M4 16q14-13 26 3q12-16 26-3" />
    </g>
    <circle cx="30" cy="19" r="2.5" className="fill-[var(--gull)] stroke-none" />
  </svg>
);

/** A wave covered in scales, with a line of foam along its crest. */
/** `swell`: how much higher it grows with the music (beat.ts). */
export const Wave = ({ className, fill, swell }: { className: string; fill: string; swell?: number }) => (
  <div data-swell={swell} className={`absolute left-0 h-12 w-[200%] ${className}`}>
    <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="size-full" style={{ fill }}>
      <path d="M0 24q75-22 150 0t150 0t150 0t150 0t150 0t150 0t150 0t150 0V48H0z" />
      <path d="M0 24q75-22 150 0t150 0t150 0t150 0t150 0t150 0t150 0t150 0" fill="none" stroke="#f7f1e1" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="seigaiha wave-cut absolute inset-0" />
  </div>
);

export const Branch = ({ className, colour, delay = '0s' }: { className: string; colour: string; delay?: string }) => (
  <svg viewBox="0 0 80 100" className={`sea-sway absolute fill-none [stroke-linecap:round] ${className}`} style={{ stroke: colour, animationDelay: delay }}>
    <path d="M40 100V55M40 75Q20 68 18 40M18 55Q8 50 7 32M40 62Q62 56 60 24M60 40Q72 36 73 18M40 55Q36 30 44 8" strokeWidth="8" />
  </svg>
);

export const Fan = ({ className, colour, delay }: { className: string; colour: string; delay: string }) => (
  <svg viewBox="0 0 90 80" className={`sea-sway absolute ${className}`} style={{ animationDelay: delay }}>
    <path d="M45 80C10 66 0 40 12 18Q22 28 26 10Q36 22 45 2Q54 22 64 10Q68 28 78 18C90 40 80 66 45 80z" style={{ fill: colour }} />
    <path d="M45 78V16M45 70L20 30M45 70l25-40M45 62L32 22M45 62l13-40" className="fill-none stroke-white/45" strokeWidth="2" />
  </svg>
);

export const Weed = ({ className, delay }: { className: string; delay: string }) => (
  <svg viewBox="0 0 30 110" className={`sea-sway absolute fill-none stroke-[#2f9e74] [stroke-linecap:round] ${className}`} style={{ animationDelay: delay }}>
    <path d="M15 110q-14-20 0-38t0-38t2-30" strokeWidth="6" />
  </svg>
);

/** A small koi facing left: one ink line and a pale patch. */
export const Fish = ({ className, colour }: { className: string; colour: string }) => (
  <svg viewBox="0 0 40 24" className={`absolute overflow-visible ${className}`} strokeLinejoin="round">
    <path d="M28 12q-10-14-24 0q14 14 24 0l10-9q-4 9 0 18z" style={{ fill: colour }} stroke="#10243d" strokeWidth="1.6" />
    <path d="M17 6q8 0 9 5q-6 4-9-5z" fill="#f7f1e1" />
    <path d="M14 5q-4 7 0 14" fill="none" stroke="#10243d" strokeWidth="1.2" />
    <circle cx="10" cy="10" r="2" fill="#10243d" />
  </svg>
);

export function OceanScene({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="sea-scene sea-ocean relative isolate overflow-hidden rounded-3xl">
      {/* sky */}
      <div className="relative h-56 bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]">
        <div aria-hidden="true">
          <span className="sea-sun sea-glow absolute top-4 right-5 size-10 md:right-10 md:size-16 rounded-full bg-[var(--sun)]" />
          <div className="sea-drift absolute inset-0 [animation-duration:55s]">
            <Cloud className="top-3 left-[8%] w-32" />
            <Cloud className="top-24 left-[62%] w-24 opacity-80" />
          </div>
          <div className="sea-drift absolute inset-0 [animation-delay:-30s] [animation-duration:80s]">
            <Cloud className="top-14 left-[36%] w-20 opacity-60" />
          </div>
          <div className="sea-drift absolute inset-0 [animation-duration:24s]">
            <div className="sea-bob">
              <Seagull className="top-36 left-[18%] w-14" delay="0s" />
              <Seagull className="top-32 left-[27%] w-9" delay="-0.4s" />
              <Seagull className="top-40 left-[30%] w-7" delay="-0.9s" />
            </div>
          </div>
        </div>
        <h2 className="relative m-0 pt-20 text-center text-3xl text-[var(--sky-text)]">{title}</h2>
        <div aria-hidden="true">
          <Wave className="sea-wave -bottom-px opacity-50 [animation-duration:13s]" fill="var(--sea-top)" />
          <Wave className="sea-wave -bottom-2 [animation-direction:reverse] [animation-duration:9s]" fill="var(--sea-top)" />
        </div>
      </div>

      {/* under water, down to the sand */}
      <div className="relative bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] px-4 pt-8 pb-40 md:px-8">
        <div aria-hidden="true" className="absolute inset-0 -z-0">
          {[8, 24, 47, 71, 90].map((left, i) => (
            <span key={left} className="sea-bubble absolute bottom-24 rounded-full border border-white/60" style={{ left: `${left}%`, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, animationDelay: `${-i * 1.7}s` }} />
          ))}
          <div className="sea-drift absolute inset-0 [animation-duration:30s]">
            <Fish className="bottom-28 left-[24%] w-9 -scale-x-100" colour="#ffb627" />
            <Fish className="bottom-20 left-[30%] w-6 -scale-x-100" colour="#ff8f73" />
          </div>
        </div>

        <div className="relative z-10">{children}</div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40">
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="absolute bottom-0 h-16 w-full fill-[var(--sand)]">
            <path d="M0 26q150-30 320-6t330 4t300-8t250 6V60H0z" />
          </svg>
          <Weed className="bottom-7 left-[3%] h-28" delay="-1s" />
          <Branch className="bottom-5 left-[7%] h-24" colour="#ff7a59" />
          <Fan className="bottom-6 left-[18%] h-16" colour="#c86bd1" delay="-2s" />
          <Weed className="bottom-6 left-[38%] h-16" delay="-3s" />
          <Branch className="bottom-4 left-[48%] h-14" colour="#ffb627" delay="-1.5s" />
          <Fan className="right-[22%] bottom-6 h-20" colour="#ff5d8f" delay="-4s" />
          <Branch className="right-[7%] bottom-5 h-28" colour="#ff8f73" delay="-3s" />
          <Weed className="right-[3%] bottom-7 h-24" delay="-2.5s" />
          <Weed className="right-[5%] bottom-6 h-16" delay="-0.5s" />
          {/* a starfish and two shells on the sand */}
          <span className="absolute bottom-2 left-[30%] text-2xl">⭐</span>
          <span className="absolute right-[36%] bottom-1 hidden text-xl sm:block">🐚</span>
          <span className="absolute bottom-3 left-[62%] text-lg">🦀</span>
        </div>
      </div>
    </div>
  );
}
