'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { PointerVars } from '@/components/pointer-vars';
import { SeaFloor, SeaField, type Phase } from '@/components/wheel-sea';
import { WheelGio } from '@/components/wheel-gio';
import { spinAction, type SpinOutcome } from '@/app/wheel/actions';
import { LuckyIcon, PearlIcon } from '@/components/icons';
import { fancy, glow, ItemArt } from '@/components/item-art';
import { RarityTag } from '@/components/shop-tile';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { Role } from '@/lib/shop';
import { cn } from '@/lib/utils';

// The picture is for show: ten slices, each in a rarity's colour. The real chances are in the table under the wheel.
const SLICES: Rarity[] = ['normal', 'rare', 'normal', 'epic', 'normal', 'rare', 'normal', 'legendary', 'normal', 'mythic'];
const FILL: Record<Rarity, [string, string]> = {
  normal: ['#eef6fa', '#c9dde8'],
  rare: ['#38bdf8', '#0284c7'],
  epic: ['#a78bfa', '#6d28d9'],
  legendary: ['#fcd34d', '#d97706'],
  mythic: ['#f472b6', '#7c3aed'],
};
const FLASH: Partial<Record<Rarity, string>> = { epic: '#c4b5fd', legendary: '#fde68a', mythic: '#f5d0fe' };
const STEP = 360 / SLICES.length;
const SPIN_MS = 4200;

// rounded, because the server and the browser do not agree on the last digits of a sine, which React reports as a mismatch
const at = (deg: number, r: number) => [60 + r * Math.sin((deg * Math.PI) / 180), 60 - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(3));
const slice = (i: number) => {
  const [x1, y1] = at(i * STEP, 46);
  const [x2, y2] = at((i + 1) * STEP, 46);
  return `M60 60 L${x1} ${y1} A46 46 0 0 1 ${x2} ${y2} Z`;
};

/** A small drawing for each rarity, laid on the top of the slice (the slice is then turned into place). */
function Mark({ rarity }: { rarity: Rarity }) {
  const ink = rarity === 'normal' ? '#5b7f94' : '#fff';
  if (rarity === 'normal') return <circle cx="60" cy="24" r="3.600" fill="none" stroke={ink} strokeWidth="1.800" />;
  if (rarity === 'rare') return <path d="M54 29c0-7 12-7 12 0M56 29c0-5 8-5 8 0M60 18v4" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />;
  if (rarity === 'epic') return <path d="M60 17l2.700 5.600 6.100.8-4.500 4.200 1.200 6L60 30.700 54.500 33.600l1.200-6-4.500-4.200 6.100-.8z" fill={ink} />;
  if (rarity === 'legendary') return <path d="M60 16l7 9-7 10-7-10z" fill={ink} stroke="#b45309" strokeWidth="1" strokeLinejoin="round" />;
  return (
    <>
      <circle cx="60" cy="25" r="6" fill={ink} />
      <path d="M60 14v-3M60 39v-3M49 25h-3M74 25h-3" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

type Props = {
  role: Role;
  points: number;
  lucky: number;
  closed: boolean;
  on: boolean;
  cost: number;
  odds: Record<Rarity, number>;
  dup: Record<Rarity, number>;
  goal: { name: string; price: number } | null;
};

const pill = 'bg-card text-card-foreground mt-0 mb-0 flex w-full items-center gap-2 rounded-full py-1 pr-3 pl-2 shadow-md sm:w-fit sm:py-1.5 sm:pr-5 sm:pl-3';

export function Wheel({ role, points, lucky, closed, on, cost, odds, dup, goal }: Props) {
  const router = useRouter();
  const turned = useRef(0);
  const wheelEl = useRef<SVGSVGElement>(null);
  const pointerEl = useRef<SVGSVGElement>(null);
  const gioEl = useRef<HTMLSpanElement>(null);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [outcome, setOutcome] = useState<SpinOutcome | null>(null);
  const [flash, setFlash] = useState(0);
  const [wins, setWins] = useState(0);
  const [gust, setGust] = useState(0);

  const why = !on ? 'The wheel is resting for now.' : closed ? 'This shop is closed to you for now.' : points < cost ? `You need ${cost - points} more points to spin.` : '';
  const prize = outcome && 'prize' in outcome ? outcome.prize : null;
  const phase: Phase = spinning ? 'spin' : prize ? 'win' : 'idle';

  // between spins the wind blows now and then; it is a light-mode thing, like Gió's flight, and still without motion
  useEffect(() => {
    if (spinning) return;
    const t = setTimeout(() => {
      if (!document.documentElement.classList.contains('dark') && !matchMedia('(prefers-reduced-motion: reduce)').matches) setGust((n) => n + 1);
    }, 6000 + Math.random() * 5000);
    return () => clearTimeout(t);
  }, [spinning, gust]);

  /** While it turns, the pointer flicks and Gió bobs each time a slice goes by, as the pointer of a real wheel does. */
  function ticks() {
    let last = -1;
    let frame = 0;
    const look = () => {
      const el = wheelEl.current;
      if (el) {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        const deg = (Math.atan2(m.b, m.a) * 180) / Math.PI;
        const slice = Math.floor((((-deg % 360) + 360) % 360) / STEP);
        if (last >= 0 && slice !== last) {
          pointerEl.current?.animate([{ rotate: '0deg' }, { rotate: '-26deg' }, { rotate: '0deg' }], { duration: 120 });
          gioEl.current?.animate([{ translate: '0 0' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 120 });
        }
        last = slice;
      }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }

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
    const stop = still ? () => {} : ticks();
    await new Promise((done) => setTimeout(done, still ? 0 : SPIN_MS + 150));
    stop();
    setOutcome(result);
    setWins((n) => n + 1);
    if (fancy(result.prize.rarity)) setFlash((n) => n + 1);
    setSpinning(false);
    router.refresh(); // new balances, now that the wheel has stopped
  }

  return (
    <div className="grid gap-4">
      <section aria-label="The wheel" className="sea-scene relative isolate overflow-hidden rounded-3xl bg-[var(--sky-top)]">
        <PointerVars />
        <div key={flash} aria-hidden="true" data-on={flash > 0} className="wheel-flash" style={{ '--flash': (prize && FLASH[prize.rarity]) || undefined } as React.CSSProperties} />

        <div className="relative z-10 grid grid-cols-2 items-start gap-2 px-3 pt-4 pb-3 sm:flex sm:justify-between sm:gap-3 sm:px-6">
          <p className={pill}>
            <PearlIcon className="size-7 shrink-0 sm:size-9" />
            <span className="min-w-0 text-sm sm:text-base">
              <strong className="text-xl font-extrabold sm:text-2xl">{points}</strong> {points === 1 ? 'point' : 'points'}
            </span>
          </p>
          <div className="grid gap-1.5 sm:justify-items-end">
            <p className={pill}>
              <LuckyIcon className="size-6 shrink-0 sm:size-8" />
              <span className="min-w-0 text-sm sm:text-base">
                <strong className="text-xl font-extrabold sm:text-2xl">{lucky}</strong> lucky
              </span>
            </p>
            {goal && (
              <div className="bg-card/90 text-card-foreground w-full rounded-xl px-2.5 py-1.5 text-[0.7rem] shadow-md sm:w-48 sm:px-3 sm:text-xs">
                <div role="progressbar" aria-label={`Lucky points toward ${goal.name}`} aria-valuemin={0} aria-valuemax={goal.price} aria-valuenow={Math.min(lucky, goal.price)} className="bg-secondary h-2 overflow-hidden rounded-full">
                  <div className="h-full rounded-full bg-amber-400 transition-[width] duration-700" style={{ width: `${Math.min(100, (lucky / goal.price) * 100)}%` }} />
                </div>
                <p className="m-0 mt-1 truncate font-semibold">{lucky >= goal.price ? `You can buy ${goal.name}!` : `${goal.price - lucky} more for ${goal.name}`}</p>
              </div>
            )}
          </div>
        </div>

        <SeaField phase={phase} rarity={prize?.rarity ?? null} win={wins} gust={gust}>
          <div className="absolute top-[var(--room)] left-1/2 z-10 w-[var(--w)] -translate-x-1/2">
            <WheelGio phase={phase} rarity={prize?.rarity ?? null} duplicate={!!prize?.duplicate} round={wins} gust={gust} bodyRef={gioEl} />
            <svg ref={pointerEl} aria-hidden="true" viewBox="0 0 28 34" className="absolute -top-2 left-1/2 z-10 w-7 origin-top -translate-x-1/2 drop-shadow-md">
              <path d="M14 33L2.500 9a13 13 0 0 1 23 0z" fill="#ff6b57" stroke="#fff" strokeWidth="2.500" strokeLinejoin="round" />
            </svg>
            <svg ref={wheelEl} viewBox="-6 -6 132 132" role="img" aria-label="The lucky wheel" className="w-full drop-shadow-xl" style={{ transform: `rotate(${angle}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.1, 1)` : 'none' }}>
              <defs>
                {RARITIES.map((r) => (
                  <linearGradient key={r} id={`wheel-${r}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={FILL[r][0]} />
                    <stop offset="1" stopColor={FILL[r][1]} />
                  </linearGradient>
                ))}
                <radialGradient id="wheel-pearl" cx="0.38" cy="0.32" r="0.8">
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="0.6" stopColor="#e6f3f7" />
                  <stop offset="1" stopColor="#9cc7d4" />
                </radialGradient>
              </defs>
              {/* the handles of a ship's wheel, then its rim */}
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x="57" y="-5" width="6" height="19" rx="3" fill="#c98a4b" stroke="#7a4a1d" strokeWidth="1" transform={`rotate(${i * 45} 60 60)`} />
              ))}
              <circle cx="60" cy="60" r="54" fill="#0e5560" />
              <circle cx="60" cy="60" r="54" fill="none" stroke="#7fd1d8" strokeWidth="1.200" strokeDasharray="2 4" />
              <circle cx="60" cy="60" r="48.500" fill="#fff" />
              {SLICES.map((r, i) => (
                <g key={i}>
                  <path d={slice(i)} fill={`url(#wheel-${r})`} stroke="#fff" strokeWidth="1" />
                  <g transform={`rotate(${i * STEP + STEP / 2} 60 60)`}>
                    <Mark rarity={r} />
                  </g>
                </g>
              ))}
              <circle cx="60" cy="60" r="10" fill="url(#wheel-pearl)" stroke="#0e5560" strokeWidth="2.500" />
            </svg>
          </div>
        </SeaField>

        <SeaFloor phase={phase}>
          <div className="grid justify-items-center gap-2">
            <button type="button" onClick={spin} disabled={!!why || spinning} className="bg-cta text-cta-foreground hover:bg-cta/85 disabled:bg-muted disabled:text-muted-foreground inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-8 py-3 text-lg font-bold shadow-lg transition active:translate-y-px disabled:cursor-not-allowed">
              <PearlIcon className="size-6" />
              {spinning ? 'Spinning…' : `Spin for ${cost}`}
              <span className="sr-only"> points</span>
            </button>
            {why && <p className="bg-card text-card-foreground m-0 rounded-full px-3 py-1 text-sm font-medium shadow">{why}</p>}
          </div>

          <div aria-live="polite" className="mt-2 min-h-4">
            {outcome && 'error' in outcome && <p className="error bg-card mx-auto mt-3 w-fit rounded-lg px-3 py-2">{outcome.error}</p>}
            {prize && (
              <div className={cn('prize-rise bg-card text-card-foreground mx-auto mt-4 grid w-full max-w-sm justify-items-center gap-2 rounded-2xl border-2 px-4 py-4 text-center shadow-xl', glow[prize.rarity])}>
                <ItemArt item={prize} />
                <h2 className="m-0 text-xl leading-snug wrap-anywhere">{prize.duplicate ? `You already have ${prize.name}` : `You won ${prize.name}!`}</h2>
                <RarityTag rarity={prize.rarity} className={fancy(prize.rarity) ? 'tag-sheen' : undefined} />
                <p className="text-muted-foreground m-0 flex items-center gap-1.5 text-sm font-semibold">
                  <LuckyIcon className="size-5" />+{prize.luckyGained} lucky {prize.luckyGained === 1 ? 'point' : 'points'}
                  {prize.duplicate ? ' for the duplicate' : ''}
                </p>
              </div>
            )}
          </div>
        </SeaFloor>
      </section>

      <section aria-labelledby="wheel-odds" className="bg-card text-card-foreground rounded-2xl border p-4 shadow-md">
        <h2 id="wheel-odds" className="mt-0 mb-1 text-lg">The chances</h2>
        <p className="text-muted-foreground mt-0 mb-3 text-sm">The picture of the wheel is for show. These are the real chances for every spin.</p>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-muted-foreground text-left text-xs">
              <th className="pb-1 font-semibold">Rarity</th>
              <th className="pb-1 font-semibold">Chance</th>
              <th className="pb-1 text-right font-semibold">Extra lucky points if you already have it</th>
            </tr>
          </thead>
          <tbody>
            {RARITIES.map((r) => (
              <tr key={r} className="border-t">
                <td className="py-1.5"><RarityTag rarity={r} /></td>
                <td className="py-1.5 font-semibold tabular-nums">{odds[r]}%</td>
                <td className="py-1.5 text-right tabular-nums">+{1 + dup[r]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
