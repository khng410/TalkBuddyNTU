'use client';
import { useState } from 'react';
import { RarityTag } from '@/components/shop-tile';
import { SubmitButton } from '@/components/submit';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { WheelConfig } from '@/lib/wheel-rules';

const BAR: Record<Rarity, string> = { normal: 'bg-slate-300', rare: 'bg-sky-500', epic: 'bg-purple-600', legendary: 'bg-amber-400', mythic: 'bg-fuchsia-500' };
const field = 'bg-background rounded-md border px-2 py-1.5 text-sm tabular-nums';

/** The wheel's settings. The chances add up as you type, so the total is never a surprise after saving. */
export function WheelSettingsForm({ config, action }: { config: WheelConfig; action: (form: FormData) => void | Promise<void> }) {
  const [odds, setOdds] = useState(() => Object.fromEntries(RARITIES.map((r) => [r, String(config.odds[r])])) as Record<Rarity, string>);
  const hundredths = (r: Rarity) => Math.round((Number(odds[r]) || 0) * 100);
  const total = RARITIES.reduce((sum, r) => sum + hundredths(r), 0) / 100;
  const ok = total === 100;

  return (
    <form action={action} className="bg-card text-card-foreground grid gap-4 rounded-2xl border p-4 shadow-md">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="on" defaultChecked={config.on} className="size-5" /> The wheel is on
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Points a spin costs
          <input type="number" name="cost" min={0} defaultValue={config.cost} required className={`${field} w-32`} />
        </label>
      </div>

      <div>
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <h3 className="m-0 text-base">Chances and duplicate bonuses</h3>
          <p role="status" className={`m-0 text-sm font-bold ${ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive'}`}>
            {ok ? 'Adds up to 100' : `Adds up to ${total}, needs 100`}
          </p>
        </div>
        <div aria-hidden="true" className="mb-3 flex h-3 overflow-hidden rounded-full border">
          {RARITIES.map((r) => (
            <div key={r} className={BAR[r]} style={{ width: `${Math.min(100, Math.max(0, hundredths(r) / 100))}%` }} />
          ))}
        </div>
        <table className="w-full border-collapse text-sm max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5">
          <thead>
            <tr className="text-muted-foreground text-left text-xs">
              <th className="pb-1 font-semibold">Rarity</th>
              <th className="pb-1 font-semibold">Chance, %</th>
              <th className="pb-1 font-semibold">Extra lucky points for a duplicate</th>
            </tr>
          </thead>
          <tbody>
            {RARITIES.map((r) => (
              <tr key={r} className="border-t">
                <td className="py-2"><RarityTag rarity={r} /></td>
                <td className="py-2">
                  <input aria-label={`${r} chance in percent`} type="number" name={`odds_${r}`} min={0} max={100} step={0.01} value={odds[r]} onChange={(e) => setOdds({ ...odds, [r]: e.target.value })} required className={`${field} w-20 sm:w-24`} />
                </td>
                <td className="py-2">
                  <input aria-label={`${r} duplicate bonus`} type="number" name={`dup_${r}`} min={0} defaultValue={config.dup[r]} required className={`${field} w-20 sm:w-24`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-muted-foreground mt-2 mb-0 text-xs">Every spin also gives 1 lucky point.</p>
      </div>

      <div>
        <SubmitButton disabled={!ok}>Save the wheel</SubmitButton>
      </div>
    </form>
  );
}
