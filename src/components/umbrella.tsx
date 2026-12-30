import { useT } from '@/components/lang';
import type { Rarity } from '@/lib/rarity';

/** The wheel as a wagasa, a Japanese paper umbrella seen from above: one paper panel per slice, bamboo ribs, a lacquered cap. */
const INK = '#1d1a17';
const CREAM = '#f4ead3';
// the shop's rarity hues, as flat printing inks
const PAPER: Record<Rarity, string> = { normal: '#dfe3d3', rare: '#4b8fb3', epic: '#77589f', legendary: '#e2a336', mythic: '#c24b7e' };
const MARK: Record<Rarity, string> = { normal: '#173a63', rare: CREAM, epic: CREAM, legendary: INK, mythic: CREAM };

// rounded, because the server and the browser do not agree on the last digits of a sine, which React reports as a mismatch
const at = (deg: number, r: number) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(2)).join(' ');

/** A family crest for each rarity, round 0,0: three stars, a wave, a blossom, four diamonds, a moon. */
function Mark({ rarity }: { rarity: Rarity }) {
  const c = MARK[rarity];
  if (rarity === 'normal') return <path d="M-3.300-4.500a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0M-7.800 3.500a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0M1.200 3.500a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0" fill={c} />;
  if (rarity === 'rare') return <path d="M-10 6a10 10 0 0 1 20 0M-6 6a6 6 0 0 1 12 0M-2 6a2 2 0 0 1 4 0" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />;
  if (rarity === 'epic')
    return (
      <>
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-5.800" r="4" fill={c} transform={`rotate(${a})`} />)}
        <circle r="2.300" fill={PAPER.epic} />
      </>
    );
  if (rarity === 'legendary') return <path d="M0-11L5-5.500L0 0L-5-5.500zM0 0L5 5.500L0 11L-5 5.500zM-6-5.500L-1 0L-6 5.500L-11 0zM6-5.500L11 0L6 5.500L1 0z" fill={c} />;
  return (
    <>
      <path d="M2-10.500A10.500 10.500 0 1 0 10.500 3A8.500 8.500 0 0 1 2-10.500z" fill={c} />
      <circle cx="6.500" cy="-4.500" r="2.400" fill={c} />
    </>
  );
}

/** The crest on its round paper, as on the wheel: it ties a slice to its line in the table. */
export const Crest = ({ rarity, className }: { rarity: Rarity; className?: string }) => (
  <svg viewBox="-15.500 -15.500 31 31" aria-hidden="true" className={className}>
    <circle r="14.500" fill={PAPER[rarity]} stroke={INK} strokeWidth="1.300" />
    <Mark rarity={rarity} />
  </svg>
);

export function Umbrella({ slices, ref, style }: { slices: Rarity[]; ref: React.Ref<SVGSVGElement>; style: React.CSSProperties }) {
  const t = useT();
  const step = 360 / slices.length;
  /** A line from rib to rib, sagging towards the middle as stretched paper does. */
  const hem = (i: number, r: number, dip: number) => `${at(i * step, r)}Q${at((i + 0.5) * step, r - dip)} ${at((i + 1) * step, r)}`;
  return (
    <svg ref={ref} viewBox="0 0 200 200" role="img" aria-label={t('The lucky wheel', 'Vòng quay may mắn')} className="block w-full overflow-visible" style={style}>
      {slices.map((r, i) => (
        <g key={i}>
          <path d={`M100 100L${hem(i, 97, 11)}z`} fill={PAPER[r]} stroke={INK} strokeWidth="1.800" strokeLinejoin="round" />
          <path d={`M${hem(i, 89, 10)}`} fill="none" stroke={CREAM} strokeWidth="3.500" />
          <path d={`M${hem(i, 38, 3)}`} fill="none" stroke={CREAM} strokeWidth="2.500" />
          {[1, 2, 3].map((k) => <path key={k} d="M100 82V14" stroke={INK} strokeOpacity="0.38" strokeWidth="0.800" transform={`rotate(${(i + k / 4) * step} 100 100)`} />)}
          <g transform={`rotate(${(i + 0.5) * step} 100 100) translate(100 39) scale(1.05)`}>
            <circle r="14.500" fill={PAPER[r]} stroke={INK} strokeWidth="1.200" />
            <Mark rarity={r} />
          </g>
        </g>
      ))}
      {slices.map((_, i) => (
        <g key={i} transform={`rotate(${i * step} 100 100)`}>
          <path d="M100 84V3" stroke={INK} strokeWidth="3.600" />
          <path d="M100 84V4" stroke="#d9b06a" strokeWidth="1.800" />
          <circle cx="100" cy="3.500" r="2.800" fill="#a8321b" stroke={INK} />
        </g>
      ))}
      <circle cx="100" cy="100" r="18" fill={INK} />
      <circle cx="100" cy="100" r="13" fill="none" stroke="#d9b06a" strokeWidth="1.500" />
      <circle cx="100" cy="100" r="6.500" fill="#a8321b" stroke="#d9b06a" strokeWidth="1.500" />
    </svg>
  );
}
