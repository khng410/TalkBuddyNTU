import Link from 'next/link';
import { RARITIES } from '@/lib/rarity';
import { SORTS } from '@/lib/shop-view';
import type { Role } from '@/lib/shop';
import { PriceSlider } from './price-slider';
import { SubmitButton } from './submit';

const field = 'bg-card text-card-foreground rounded-md border px-2 py-1.5 text-sm';

/** Search, rarity, price range and sort for the shop. A plain GET form; `shop` and `kind` ride along. */
export function ShopFilter({ shop, kind, values }: { shop: Role; kind: string; values: { q: string; rarity: string; min: string; max: string; sort: string } }) {
  const clear = `/shop?shop=${shop}${kind === 'all' ? '' : `&kind=${kind}`}`;
  return (
    <form action="/shop" className="bg-card text-card-foreground mb-4 flex flex-wrap items-end gap-3 rounded-2xl border p-3 shadow-md">
      <input type="hidden" name="shop" value={shop} />
      <input type="hidden" name="kind" value={kind} />
      <label className="grid gap-1 text-sm font-semibold">
        Name
        <input type="search" name="q" defaultValue={values.q} placeholder="Search items" className={`${field} w-44`} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Rarity
        <select name="rarity" defaultValue={values.rarity} className={field}>
          <option value="">All</option>
          {RARITIES.map((r) => (
            <option key={r} value={r}>
              {r[0].toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Sort by
        <select name="sort" defaultValue={values.sort} className={field}>
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <PriceSlider key={`${values.min}-${values.max}`} min={values.min} max={values.max} />
      <SubmitButton>Apply</SubmitButton>
      <Link href={clear} className="py-2 text-sm">
        Clear
      </Link>
    </form>
  );
}
