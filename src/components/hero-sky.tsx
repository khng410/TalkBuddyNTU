/**
 * The sky of the home hero, drawn like the animals below them: a woodblock print (ukiyo-e). The sky has a
 * darker band that fades in from the top (bokashi, the graded colour of prints) and flat bands of mist; the clouds
 * are scrolls with an ink outline. Gió keeps her own soft drawing (`gull.tsx`).
 * Colours follow the sea variables (`--cloud`, `--sky-text`, ...), so dawn, sunset and night follow.
 */
/** The graded top of the sky and the long flat bands of mist across it. */
export function SkyBands() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-[38%] bg-linear-to-b from-[color-mix(in_srgb,var(--sky-top)_72%,#14213d)] to-transparent opacity-60" />
      <div className="sea-drift absolute inset-0 [animation-duration:140s]">
        <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute top-[34%] left-[8%] h-8 w-[60%] opacity-40 md:h-10" fill="var(--cloud)">
          <path d="M0 20Q60 4 200 6T400 20Q300 36 190 34T0 20Z" />
        </svg>
      </div>
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute top-[52%] right-0 h-6 w-[70%] opacity-35 md:h-8" fill="var(--cloud)">
        <path d="M0 20Q80 6 220 8T400 18V30Q280 34 160 32T0 20Z" />
      </svg>
    </>
  );
}

/** A scroll-curled cloud: a flat shape with an ink outline and a few curls inside, like the clouds in prints. */
export function WoodCloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 160 70" className={`absolute ${className}`} strokeLinejoin="round" strokeLinecap="round" style={{ fill: 'var(--cloud)', stroke: 'var(--sky-text)', strokeWidth: 2 }}>
      <path d="M12 58Q0 56 4 46Q8 38 22 40Q22 24 40 22Q50 8 70 14Q84 2 102 14Q122 8 130 28Q150 28 150 44Q158 56 140 58Z" />
      <g fill="none" strokeWidth="1.600" opacity="0.7">
        <path d="M34 50q6-10 14-4q4 6-4 8" />
        <path d="M70 44q8-12 18-4q4 8-6 10" />
        <path d="M108 48q6-8 14-3" />
        <path d="M60 28q6-6 12 0" />
      </g>
    </svg>
  );
}
