'use client';
import { useT } from '@/components/lang';
import { count } from '@/lib/count';
import { useState } from 'react';
import { pointsAt, positionOf, TOP } from '@/lib/price-scale';
import { rarityName } from '@/lib/rarity';

/** Where each rarity's prices start on the track. */
const MARKS = [
  ['normal', 0],
  ['rare', 400],
  ['epic', 900],
  ['legendary', 5000],
  ['mythic', TOP],
] as const;

const THUMB = 24; // px, the handle's width; native handles sit inset by half of it

/** Where a handle's middle is, for something that must line up with it. */
const at = (position: number) => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${position / 100})`;

// data-slot keeps the global input styling off the range inputs
const grab =
  'pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent outline-none ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md ' +
  'focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-ring/50';

/** A points box that follows its handle, and lets a price be typed exactly. */
function Points({ label, value, onCommit }: { label: string; value: number; onCommit: (points: number) => void }) {
  const [typing, setTyping] = useState<string | null>(null);
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={TOP}
      aria-label={label}
      value={typing ?? value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setTyping(e.target.value);
        if (/^\d+$/.test(e.target.value)) onCommit(Math.min(TOP, Number(e.target.value)));
      }}
      onBlur={() => setTyping(null)}
      className="bg-card text-card-foreground w-24 rounded-md border px-2 py-1.5 text-center text-sm font-semibold"
    />
  );
}

/** What a handle is worth, in a bubble above it; kept inside the box at either end. */
const Bubble = ({ position, points }: { position: number; points: number }) => (
  <span className="bg-foreground text-background pointer-events-none absolute -top-8 -translate-x-1/2 rounded-md px-2 py-0.5 text-xs font-bold" style={{ left: `clamp(1.5rem, ${at(position)}, calc(100% - 1.5rem))` }}>
    {points}
  </span>
);

/**
 * Two handles on one track pick a price range; the boxes under it can be typed in. A value at its end means no limit, reported as ''.
 * It starts from `min` and `max` (points as text); to start it over from new values, give it a new `key`.
 */
export function PriceSlider({ min, max, onChange }: { min: string; max: string; onChange: (min: string, max: string) => void }) {
  const t = useT();
  const [low, setLow] = useState(/^\d+$/.test(min) ? Math.min(TOP, Number(min)) : 0);
  const [high, setHigh] = useState(/^\d+$/.test(max) ? Math.min(TOP, Number(max)) : TOP);
  const [lowAt, highAt] = [positionOf(low), positionOf(high)];
  const tell = (lo: number, hi: number) => onChange(lo === 0 ? '' : String(lo), hi === TOP ? '' : String(hi));
  const setLowSafe = (n: number) => {
    const next = Math.min(n, high);
    setLow(next);
    tell(next, high);
  };
  const setHighSafe = (n: number) => {
    const next = Math.max(n, low);
    setHigh(next);
    tell(low, next);
  };

  return (
    <fieldset className="m-0 grid w-full min-w-0 gap-2 border-0 p-0">
      <legend className="mb-1 p-0 text-sm font-semibold">{t('Price, in points', 'Giá, tính bằng điểm')}</legend>
      <div className="relative mt-9 h-6">
        {/* the track, and the stretch between the handles */}
        <div className="bg-muted absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-full">
          <div className="bg-primary absolute inset-y-0" style={{ left: at(lowAt), right: `calc(100% - ${at(highAt)})` }} />
        </div>
        <Bubble position={lowAt} points={low} />
        <Bubble position={highAt} points={high} />
        {/* when both handles sit at the right end the low one must be on top, or it could never be pulled back */}
        <input type="range" data-slot="slider" min={0} max={100} value={lowAt} aria-label={t('Lowest price', 'Giá thấp nhất')} aria-valuetext={t(count(low, 'point'), `${low} điểm`)} onChange={(e) => setLowSafe(pointsAt(Number(e.target.value)))} className={grab} style={{ zIndex: lowAt > 90 ? 2 : 1 }} />
        <input type="range" data-slot="slider" min={0} max={100} value={highAt} aria-label={t('Highest price', 'Giá cao nhất')} aria-valuetext={t(count(high, 'point'), `${high} điểm`)} onChange={(e) => setHighSafe(pointsAt(Number(e.target.value)))} className={grab} />
      </div>
      {/* where each rarity starts, so the curve explains itself */}
      <div className="text-muted-foreground relative h-10 text-xs leading-tight font-semibold" aria-hidden="true">
        {MARKS.map(([name, points]) => (
          <span key={name}>
            <span className="bg-border absolute top-0 h-2 w-px" style={{ left: at(positionOf(points)) }} />
            <span className="absolute top-2.5 first-letter:uppercase" style={points === 0 ? { left: 0 } : points === TOP ? { right: 0 } : { left: at(positionOf(points)), transform: 'translateX(-50%)' }}>
              {rarityName(name, t)}
            </span>
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {t('From', 'Từ')} <Points label={t('Lowest price', 'Giá thấp nhất')} value={low} onCommit={setLowSafe} /> {t('to', 'đến')} <Points label={t('Highest price', 'Giá cao nhất')} value={high} onCommit={setHighSafe} /> {t('points', 'điểm')}
      </div>
    </fieldset>
  );
}
