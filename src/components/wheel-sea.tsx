import { Jellyfish, Manta, Otter, Pufferfish, Seahorse, Shark, Shrimp } from '@/components/hero-animals';
import { InkSea } from '@/components/ink-sea';
import { Turtle } from '@/components/sea-banner';
import { RARITIES, type Rarity } from '@/lib/rarity';

/** Swims across the whole scene, over and over. The animals are drawn facing left; `right` turns them round. */
const Drift = ({ seconds, start, right, className, children }: { seconds: number; start: number; right?: boolean; className: string; children: React.ReactNode }) => (
  <div className={`sea-drift absolute inset-x-0 ${className}`} style={{ animationDuration: `${seconds}s`, animationDelay: `${-start}s`, animationDirection: right ? 'normal' : 'reverse' }}>
    <div className={right ? '-scale-x-100' : ''}>{children}</div>
  </div>
);
export const Swimmer = ({ className }: { className: string }) => (
  <svg viewBox="-42 -24 74 48" className={`absolute overflow-visible ${className}`}><Turtle at="" /></svg>
);

/** A great whale in the same print style, facing right, with a carved spout. */
export const Whale = ({ className }: { className: string }) => (
  <svg viewBox="0 -34 240 134" className={`overflow-visible ${className}`} stroke="#14213d" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
    <path d="M176 14C172 0 176-10 170-20C162-30 148-28 148-18C152-24 160-22 162-14M178 14C180-2 176-12 184-22C192-32 208-28 206-18C202-24 194-22 192-14" fill="none" stroke="#f4e9cf" strokeWidth="5" />
    <path d="M44 52C30 44 16 28 2 26C6 40 12 48 20 54C10 58 4 70 4 84C20 82 34 72 46 62z" fill="#1d3560" />
    <path d="M40 52C70 24 120 10 170 14C210 18 236 38 234 58C232 82 196 94 150 92C104 90 66 76 40 62z" fill="#2b4a7a" />
    <path d="M232 62C228 84 194 94 150 92C118 90 88 82 64 72C110 78 176 78 232 62z" fill="#f4e9cf" />
    <path d="M112 78C130 82 160 84 196 78M126 85C146 88 168 88 188 85" fill="none" strokeWidth="1.500" />
    <path d="M150 74C146 90 132 100 116 100C124 92 124 84 126 74z" fill="#1d3560" />
    <path d="M80 34C100 24 126 20 148 20M92 42C108 34 126 30 142 30" fill="none" stroke="#7fa3b0" strokeWidth="3" />
    <circle cx="200" cy="50" r="5" fill="#f4e9cf" />
    <circle cx="201.500" cy="50" r="2.600" fill="#14213d" />
  </svg>
);

/** Who swims by for a win: the better the prize, the bigger the visitor. Keyed by the win, so each one comes anew. */
function Guests({ rarity }: { rarity: Rarity }) {
  const rank = RARITIES.indexOf(rarity);
  return (
    <div className="absolute inset-0 z-[5]">
      {rank >= 1 && [0, 1, 2].map((i) => (
        <span key={i} className="ws-cross absolute block h-10 w-12" style={{ top: `${77 + (i % 2) * 6}%`, animationDelay: `${i * 0.35}s` }}>
          <Pufferfish name="guest" className="w-10 -scale-x-100" />
        </span>
      ))}
      {rank >= 2 && <span className="ws-cross absolute top-[56%] block h-16 w-36 [animation-delay:0.5s]"><Manta name="guest" className="w-32 -scale-x-100" /></span>}
      {rank >= 3 && <span className="ws-cross absolute top-[80%] block h-24 w-52 [animation-delay:0.9s]"><Shark name="guest" className="w-48 -scale-x-100" /></span>}
      {rank >= 4 && <span className="ws-cross absolute top-[50%] block w-56 [animation-delay:1.4s]"><Whale className="w-56" /></span>}
    </div>
  );
}

/**
 * The sea under the lucky wheel: the print sea of the Events page, rough while the wheel turns, and the woodblock animals
 * of the home page living in it. Decoration only.
 */
export function WheelSea({ rough, rarity, win }: { rough: boolean; rarity: Rarity | null; win: number }) {
  return (
    <>
      <InkSea rough={rough} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [&_svg]:pointer-events-none">
        {/* behind the wheel */}
        <div className="absolute inset-0 z-[1]">
          <Drift seconds={46} start={16} right className="top-[62%] h-20"><Shark name="shark" className="left-[30%] w-40 sm:w-56" /></Drift>
          <Drift seconds={58} start={40} className="top-[54%] h-16"><Manta name="manta" className="left-[20%] w-24 sm:w-36" /></Drift>
          <Otter name="otter" className="sea-float top-[43%] left-[1%] w-16 sm:left-[8%] sm:w-28" />
          <Swimmer className="sea-float top-[57%] right-[2%] w-16 [animation-delay:-2s] sm:right-[8%] sm:w-28" />
        </div>
        {/* in the near water, either side of the button */}
        <div className="absolute inset-0 z-[5]">
          <Jellyfish name="jelly" className="sea-jelly bottom-14 left-[5%] w-9 sm:left-[14%] sm:w-12" />
          <Seahorse name="seahorse" className="sea-float right-[6%] bottom-16 w-7 sm:right-[16%] sm:w-9" />
          <Drift seconds={34} start={8} className="bottom-14 h-10"><Pufferfish name="puffer" className="left-[40%] w-11" /></Drift>
          <Shrimp name="shrimp" className="sea-scuttle bottom-1 left-[17%] w-14 sm:left-[26%] sm:w-20" />
        </div>
        {win > 0 && rarity && <Guests key={win} rarity={rarity} />}
      </div>
    </>
  );
}
