'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { spinAction, type SpinOutcome } from '@/app/wheel/actions';
import { PearlIcon } from '@/components/icons';
import { ShopArt } from '@/components/shop-art';
import { RarityTag } from '@/components/shop-tile';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { Role } from '@/lib/shop';

// The picture is for show: ten slices, each in the colour of a rarity. The real chances are the list under the wheel.
const SLICES: Rarity[] = ['normal', 'rare', 'normal', 'epic', 'normal', 'rare', 'normal', 'legendary', 'normal', 'mythic'];
const COLOUR: Record<Rarity, string> = { normal: '#cbd5e1', rare: '#0ea5e9', epic: '#9333ea', legendary: '#fbbf24', mythic: '#ec4899' };
const STEP = 360 / SLICES.length;
const SPIN_MS = 4000;

// rounded, because the server and the browser do not agree on the last digits of a sine, which React reports as a mismatch
const point = (deg: number, r: number) => [50 + r * Math.sin((deg * Math.PI) / 180), 50 - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(3));
const slice = (i: number) => {
  const [x1, y1] = point(i * STEP, 48);
  const [x2, y2] = point((i + 1) * STEP, 48);
  return `M50 50 L${x1} ${y1} A48 48 0 0 1 ${x2} ${y2} Z`;
};

type Props = { role: Role; points: number; lucky: number; closed: boolean; on: boolean; cost: number; odds: Record<Rarity, number> };

export function Wheel({ role, points, lucky, closed, on, cost, odds }: Props) {
  const router = useRouter();
  const turned = useRef(0);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [outcome, setOutcome] = useState<SpinOutcome | null>(null);

  const why = !on ? 'The wheel is resting for now.' : closed ? 'This shop is closed to you for now.' : points < cost ? `You need ${cost - points} more points to spin.` : '';

  async function spin() {
    setSpinning(true);
    setOutcome(null);
    let result: SpinOutcome;
    try {
      result = await spinAction(role);
    } catch {
      // a network or database failure: say so, and let the person try again instead of leaving the button stuck
      result = { error: 'Something went wrong. Please try again.' };
    }
    if ('error' in result) {
      setOutcome(result);
      setSpinning(false);
      return;
    }
    // turn to a slice of the rarity that was won, a few full turns first
    const options = SLICES.flatMap((r, i) => (r === result.prize.rarity ? [i] : []));
    const target = options[Math.floor(Math.random() * options.length)];
    const jitter = (Math.random() - 0.5) * (STEP * 0.6);
    turned.current += 360 * 5 + ((360 - ((target * STEP + STEP / 2 + jitter) % 360)) - (turned.current % 360));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setAngle(turned.current);
    await new Promise((done) => setTimeout(done, still ? 0 : SPIN_MS + 150));
    setOutcome(result);
    setSpinning(false);
    router.refresh(); // new balances, now that the wheel has stopped
  }

  return (
    <div className="bg-card text-card-foreground grid justify-items-center gap-4 rounded-3xl border p-5 shadow-md">
      <div className="relative w-full max-w-72">
        <span aria-hidden="true" className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-3xl leading-none text-rose-600 drop-shadow">▼</span>
        <svg viewBox="0 0 100 100" role="img" aria-label="The lucky wheel" className="w-full" style={{ transform: `rotate(${angle}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.17, 0.67, 0.12, 1)` : 'none' }}>
          <circle cx="50" cy="50" r="49.5" fill="#fff" />
          {SLICES.map((r, i) => (
            <path key={i} d={slice(i)} fill={COLOUR[r]} stroke="#fff" strokeWidth="0.6" />
          ))}
          <circle cx="50" cy="50" r="6" fill="#fff" />
        </svg>
      </div>

      <button type="button" onClick={spin} disabled={!!why || spinning} className="bg-cta text-cta-foreground hover:bg-cta/85 disabled:bg-muted disabled:text-muted-foreground inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-lg font-bold shadow-md disabled:cursor-not-allowed">
        <PearlIcon className="size-6" />
        {spinning ? 'Spinning…' : `Spin for ${cost}`}
        <span className="sr-only"> points</span>
      </button>
      {why && <p className="text-muted-foreground m-0 text-sm">{why}</p>}

      <div aria-live="polite" className="min-h-16 text-center">
        {outcome && 'error' in outcome && <p className="error m-0">{outcome.error}</p>}
        {outcome && 'prize' in outcome && (
          <div className="grid justify-items-center gap-1">
            {outcome.prize.type === 'frame' ? (
              <span className="grid place-items-center rounded-lg border-4 p-2" style={{ borderColor: outcome.prize.look }}>🖼️</span>
            ) : (
              <ShopArt look={outcome.prize.look} className="size-14" />
            )}
            <p className="m-0 font-bold">
              {outcome.prize.duplicate ? `You already have ${outcome.prize.name}.` : `You won ${outcome.prize.name}!`} <RarityTag rarity={outcome.prize.rarity} />
            </p>
            <p className="text-muted-foreground m-0 text-sm">
              +{outcome.prize.luckyGained} lucky {outcome.prize.luckyGained === 1 ? 'point' : 'points'}
              {outcome.prize.duplicate ? ' for a duplicate' : ''}
            </p>
          </div>
        )}
      </div>

      <p className="m-0 text-sm font-semibold">
        You have {lucky} lucky {lucky === 1 ? 'point' : 'points'}. Every spin gives 1.
      </p>
      <details className="w-full max-w-72 text-sm">
        <summary className="cursor-pointer font-semibold">The chances</summary>
        <ul className="m-0 mt-2 list-none space-y-1 p-0">
          {RARITIES.map((r) => (
            <li key={r} className="flex items-center justify-between gap-2">
              <RarityTag rarity={r} />
              <span>{odds[r]}%</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
