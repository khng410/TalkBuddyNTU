/**
 * The depth of the water, in layers like a stage: far (light from the surface, hazy ridges, a faint wave-scale pattern, a
 * distant school, drifting specks) behind the animals, and near (dark kelp in front, a darker foot) in front of them. The
 * far layers are pale and low in contrast, the near ones dark and crisp, so the eye reads distance. The pointer slides the
 * layers by different amounts (`--px` is set on the hero), a little for the far ones and more for the near ones.
 * Decoration only; colours come from the sea variables, so night and sunset follow.
 */
const haze = (far: number) => `color-mix(in srgb, var(--sea-top) ${far}%, var(--sea-deep))`;
const shade = 'color-mix(in srgb, var(--sea-deep) 45%, #000)';

// where the specks hang: left %, top %, size px, seconds to fall, depth (far ones are small, slow and dim)
const specks = [
  [8, 12, 2, 34, 0], [19, 40, 3, 22, 1], [31, 6, 2, 38, 0], [42, 28, 4, 17, 1], [53, 52, 2, 30, 0], [61, 14, 3, 24, 1],
  [70, 36, 2, 36, 0], [79, 8, 4, 18, 1], [88, 46, 2, 32, 0], [95, 22, 3, 26, 1], [26, 60, 2, 35, 0], [74, 62, 3, 21, 1],
] as const;

/** Behind the animals. */
export function SeaFar() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [--strip:7rem] md:[--strip:15rem]">
      {/* light falling from the surface */}
      <svg viewBox="0 0 1200 240" preserveAspectRatio="none" className="dp-far absolute inset-y-0 -inset-x-[2%] h-full w-[104%]">
        <defs>
          <linearGradient id="dp-ray" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[
          [90, 60, 40], [330, 90, -20], [560, 50, 30], [790, 80, -30], [1010, 60, 20],
        ].map(([x, w, lean], i) => (
          <polygon key={x} className="dp-ray" style={{ animationDelay: `${-i * 1.7}s` }} points={`${x},0 ${x + w},0 ${x + w + lean + 70},240 ${x + lean},240`} fill="url(#dp-ray)" />
        ))}
      </svg>
      {/* a faint wave-scale pattern in the far water, fading out downwards */}
      <svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMid slice" className="dp-far absolute inset-y-0 -inset-x-[2%] hidden h-full w-[104%] md:block">
        <defs>
          <pattern id="dp-sei" width="40" height="20" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#fff" strokeWidth="1">
              <circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="12" /><circle cx="20" cy="20" r="6" />
              <circle cx="0" cy="0" r="18" /><circle cx="0" cy="0" r="12" /><circle cx="0" cy="0" r="6" />
              <circle cx="40" cy="0" r="18" /><circle cx="40" cy="0" r="12" /><circle cx="40" cy="0" r="6" />
            </g>
          </pattern>
          <linearGradient id="dp-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="dp-mask"><rect width="1200" height="240" fill="url(#dp-fade)" /></mask>
        </defs>
        <rect width="1200" height="240" fill="url(#dp-sei)" opacity="0.13" mask="url(#dp-mask)" />
      </svg>
      {/* the farthest ridge: pale, nearly the colour of the water */}
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="dp-far absolute bottom-[26%] -left-[2%] h-[42%] w-[104%]">
        <path d="M0 120V70q60-40 120-20t110-26q50-26 100 6t120 6q40-34 100-14t110 24q60 14 120-18t110 12q70 26 140-2V120z" fill={haze(60)} opacity="0.85" />
      </svg>
      {/* a nearer ridge with a few coral heads, darker */}
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="dp-mid absolute bottom-[14%] -left-[3%] h-[36%] w-[106%]">
        <path d="M0 120V84q80-30 150-4t90-22q30-28 70-2t120 8q50-28 90-4t110 10q60-30 110-6t140 4q60-24 120 4V120z" fill={haze(28)} opacity="0.9" />
        <path d="M250 70q4-24 12-30q4 18 4 30zM262 70q10-18 22-18q-4 10-6 18zM790 76q2-22 10-28q4 16 4 28zM804 76q12-14 24-12q-6 8-8 12z" fill={haze(20)} />
      </svg>
      {/* a distant school, small and dim, drifting slowly */}
      <div className="sea-drift absolute inset-0 hidden [animation-duration:75s] md:block">
        <svg viewBox="0 0 120 40" className="absolute top-[26%] left-[34%] w-28 opacity-40" fill={haze(20)}>
          {[[6, 8], [34, 2], [30, 24], [58, 14], [86, 6], [82, 30], [104, 18]].map(([x, y]) => (
            <path key={`${x}-${y}`} transform={`translate(${x} ${y})`} d="M0 6q6-8 14 0q-8 8-14 0zM12 6l6-5v10z" />
          ))}
        </svg>
      </div>
      {/* marine snow: specks that fall slowly; the near ones are bigger and quicker, which makes a depth of their own */}
      {specks.map(([left, top, size, secs, near], i) => (
        <span
          key={i}
          className={`dp-snow absolute rounded-full bg-white ${near ? 'dp-mid opacity-60' : 'dp-far opacity-30'}`}
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, ['--d' as string]: `${secs}s`, animationDelay: `${-i * 3.1}s` }}
        />
      ))}
    </div>
  );
}

const blade = 'M60 300C16 236 92 196 48 134C20 92 70 56 54 0L76 0C98 60 50 98 84 148C112 190 60 232 100 300Z';

/** In front of the animals: dark kelp at the edges and a darker foot, so the shark passes between near and far. */
export function SeaNear() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <svg viewBox="0 0 130 300" preserveAspectRatio="none" className="dp-near sea-sway absolute -bottom-2 -left-3 h-[88%] w-16 md:w-28" style={{ fill: shade }}>
        <path d={blade} />
        <path d={blade} transform="translate(30 60) scale(0.7 0.8)" opacity="0.9" />
      </svg>
      <svg viewBox="0 0 130 300" preserveAspectRatio="none" className="dp-near sea-sway absolute -right-2 -bottom-2 h-[72%] w-14 -scale-x-100 md:w-24" style={{ fill: shade, animationDelay: '-2.5s' }}>
        <path d={blade} />
        <path d={blade} transform="translate(34 70) scale(0.65 0.75)" opacity="0.9" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-black/35 to-transparent" />
    </div>
  );
}
