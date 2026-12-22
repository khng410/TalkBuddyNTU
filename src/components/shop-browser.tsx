'use client';
import { useEffect, useState } from 'react';
import { Empty } from '@/components/empty';
import { PearlIcon } from '@/components/icons';
import { KINDS } from '@/components/kind-tabs';
import { Fish } from '@/components/ocean-scene';
import { Pager } from '@/components/pager';
import { PriceSlider } from '@/components/price-slider';
import { ShopTile } from '@/components/shop-tile';
import { RARITIES } from '@/lib/rarity';
import type { Item, Role } from '@/lib/shop';
import { browse, readChoices, SORTS, writeChoices, type Choices } from '@/lib/shop-view';
import { cn } from '@/lib/utils';

type Act = (choices: string, itemId: string) => Promise<void>;
type ShopData = { role: Role; items: Item[]; points: number; closed: boolean };

const field = 'bg-card text-card-foreground rounded-md border px-2 py-1.5 text-sm';
const pill = 'bg-card text-card-foreground mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-full border p-1 shadow-md';
const choice = (on: boolean) => cn('rounded-full px-3 py-1 text-sm font-semibold max-[26rem]:px-2', on ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary');

/**
 * The shop for one person: every item they may see arrives once, and paging, filtering, sorting and switching shop happen here, in the
 * browser, so none of those clicks asks the server for anything. The address is kept in step so links, refresh and Back still work.
 * Buying and wearing are server actions; they get the choices as text and rebuild the return address themselves.
 */
export function ShopBrowser({ shops, owned, isTutor, initial, buy, wear, takeOff }: { shops: ShopData[]; owned: { item_id: string; equipped: boolean }[]; isTutor: boolean; initial: string; buy: Act; wear: Act; takeOff: Act }) {
  const [c, setC] = useState(() => readChoices(initial, isTutor));
  const [filters, setFilters] = useState(false); // phones only
  const [restart, setRestart] = useState(0); // a new slider when the price was changed by something other than the slider
  const shop = shops.find((s) => s.role === c.shop) ?? shops[0];
  const here = writeChoices(c, isTutor);

  const go = (next: Choices, how: 'pushState' | 'replaceState') => {
    setC(next);
    const query = writeChoices(next, isTutor);
    history[how](null, '', location.pathname + (query ? `?${query}` : ''));
  };
  /** A filter, sort or kind changed: both shops go back to page 1, since the filters are shared. */
  const filter = (patch: Partial<Choices>, how: 'pushState' | 'replaceState' = 'pushState') => go({ ...c, ...patch, pages: { student: 1, tutor: 1 } }, how);

  useEffect(() => {
    const back = () => {
      setC(readChoices(location.search.slice(1), isTutor));
      setRestart((n) => n + 1);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [isTutor]);

  const view = browse(shop.items, c);
  const filtering = c.kind !== 'all' || !!(c.q.trim() || c.rarity || c.min || c.max);
  const clear = () => {
    setRestart((n) => n + 1);
    filter({ q: '', rarity: '', min: '', max: '', sort: 'price-asc' });
  };

  return (
    <section className="my-6">
      <h2 className={isTutor ? 'mt-0' : 'sr-only'}>{c.shop === 'student' ? 'Student shop' : 'Tutor shop'}</h2>
      {/* the reef: water with a few fish and bubbles */}
      <div className="sea-scene relative isolate overflow-hidden rounded-3xl bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] px-3 pt-4 pb-4 sm:px-5 sm:pb-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {[3, 31, 66, 96].map((left, i) => (
            <span key={left} className="sea-bubble absolute bottom-10 rounded-full border border-white/60" style={{ left: `${left}%`, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, animationDelay: `${-i * 2.1}s` }} />
          ))}
          <div className="sea-drift absolute inset-0 [animation-duration:28s]">
            <Fish className="top-5 left-[55%] w-9 -scale-x-100" colour="#ffb627" />
            <Fish className="top-10 left-[50%] w-6 -scale-x-100" colour="#ff8f73" />
          </div>
        </div>

        <p className="bg-card text-card-foreground mt-0 mb-4 flex w-fit items-center gap-2 rounded-full py-1.5 pr-5 pl-3 shadow-md">
          <PearlIcon className="size-9" />
          <span>
            <strong className="text-2xl font-extrabold">{shop.points}</strong> {shop.points === 1 ? 'point' : 'points'}{' '}
            <a href="/about#faq" className="inline-block py-3 text-sm font-semibold">How to earn</a>
          </span>
        </p>

        {isTutor && (
          <nav aria-label="Which shop" className={pill}>
            {(['student', 'tutor'] as const).map((role) => (
              <button key={role} type="button" data-slot="tab" aria-current={role === c.shop ? 'page' : undefined} onClick={() => go({ ...c, shop: role }, 'pushState')} className={choice(role === c.shop)}>
                {role === 'student' ? 'Student shop' : 'Tutor shop'}
              </button>
            ))}
          </nav>
        )}
        <nav aria-label="Kind of item" className={pill}>
          {KINDS.map(([kind, label]) => (
            <button key={kind} type="button" data-slot="tab" aria-current={kind === c.kind ? 'page' : undefined} onClick={() => filter({ kind })} className={choice(kind === c.kind)}>
              {label}
            </button>
          ))}
        </nav>

        <button type="button" aria-expanded={filters} onClick={() => setFilters((o) => !o)} className="bg-card text-card-foreground mb-4 min-h-11 rounded-full border px-4 py-2 text-sm font-semibold shadow-md sm:hidden">
          {filters ? 'Hide filters' : 'Search and filter'}
          {!filters && filtering && ' •'}
        </button>
        <div role="search" data-open={filters} className="bg-card text-card-foreground mb-4 flex flex-wrap max-sm:data-[open=false]:hidden items-end gap-3 rounded-2xl border p-3 shadow-md">
          <label className="grid gap-1 text-sm font-semibold">
            Name
            <input type="search" value={c.q} onChange={(e) => filter({ q: e.target.value }, 'replaceState')} placeholder="Search items" className={`${field} w-44`} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Rarity
            <select value={c.rarity} onChange={(e) => filter({ rarity: e.target.value })} className={field}>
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
            <select value={c.sort} onChange={(e) => filter({ sort: e.target.value as Choices['sort'] })} className={field}>
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <PriceSlider key={restart} min={c.min} max={c.max} onChange={(min, max) => filter({ min, max }, 'replaceState')} />
          <button type="button" onClick={clear} className="text-primary cursor-pointer py-2 text-sm font-semibold hover:underline" data-slot="clear">
            Clear
          </button>
        </div>

        {shop.closed && <p className="error bg-card w-fit rounded-lg px-3 py-2">This shop is closed to you for now.</p>}
        {view.total === 0 && !filtering ? (
          <Empty title="Nothing here yet." />
        ) : view.total === 0 ? (
          <Empty title="Nothing matches.">
            <button type="button" data-slot="clear" onClick={clear} className="text-primary cursor-pointer font-semibold hover:underline">
              Clear the filters
            </button>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {view.rows.map((item) => (
              <ShopTile key={item.id} item={item} have={owned.find((o) => o.item_id === item.id)} points={shop.points} buy={buy.bind(null, here)} wear={wear.bind(null, here)} takeOff={takeOff.bind(null, here)} />
            ))}
          </div>
        )}
        <Pager base="" page={view.page} pages={view.pages} onGo={(page) => go({ ...c, pages: { ...c.pages, [c.shop]: page } }, 'pushState')} />
      </div>
    </section>
  );
}
