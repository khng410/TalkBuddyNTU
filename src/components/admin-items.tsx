'use client';
import { count } from '@/lib/count';
import { done } from '@/components/done';
import { useState, useTransition } from 'react';
import { Empty } from '@/components/empty';
import { LookEditor, type Upload } from '@/components/look-editor';
import { ErrorBanner, SuccessBanner } from '@/components/error-banner';
import { Pager } from '@/components/pager';
import { ShopArt } from '@/components/shop-art';
import { RarityTag } from '@/components/shop-tile';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { browseItems, changedFields, ITEM_KINDS, readItemChoices, writeItemChoices, type ItemChoices } from '@/lib/items-view';
import { frameStyle } from '@/lib/look';
import { RARITIES, rarityRange } from '@/lib/rarity';
import type { AdminItem, ItemPatch } from '@/lib/shop';
import { SORTS, type Sort } from '@/lib/shop-view';
import { cn } from '@/lib/utils';

type Answer = Promise<{ error?: string; done?: string }>;
type Ask = { title: string; label: string; run: () => Answer; clear: boolean };

const field = 'bg-background text-foreground rounded-md border px-2 py-1.5 text-sm';
const card = 'bg-card text-card-foreground rounded-2xl border p-3 shadow-md';
const items_ = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

/**
 * The owner's list of shop items. Every item arrives once; filtering, sorting, paging and ticking happen in the browser, so ticks stay
 * while moving around. Changing and deleting are server actions, and the list comes back fresh with their answer.
 */
export function AdminItems({ items, initial, change, remove, upload }: { items: AdminItem[]; initial: string; upload: Upload; change: (ids: string[], patch: ItemPatch) => Answer; remove: (ids: string[]) => Answer }) {
  const [c, setC] = useState(() => readItemChoices(initial));
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  // the item as it was when its form opened: the form shows it, and a save is compared with it
  const [editing, setEditing] = useState<AdminItem | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [said, setSaid] = useState<{ error?: string; done?: string }>({});
  const [busy, start] = useTransition();
  const [rarity, setRarity] = useState<string>('rare');
  const [lucky, setLucky] = useState('');

  const view = browseItems(items, c);
  const ticked = items.filter((i) => selected.has(i.id)); // deleted ones drop out by themselves
  const ids = ticked.map((i) => i.id);
  const unseen = ticked.length - view.matching.filter((i) => selected.has(i.id)).length;
  const allTicked = view.matching.length > 0 && view.matching.every((i) => selected.has(i.id));

  const go = (patch: Partial<ItemChoices>) => {
    const next = { ...c, page: 1, ...patch };
    setC(next);
    const query = writeItemChoices(next);
    history.replaceState(null, '', location.pathname + (query ? `?${query}` : ''));
  };
  const tick = (which: string[], on: boolean) => {
    const next = new Set(selected);
    for (const id of which) if (on) next.add(id); else next.delete(id);
    setSelected(next);
  };
  /** Runs an action; `after` happens only when it worked, so a refusal leaves the ticks and the form as they were. */
  const run = (action: () => Answer, after: () => void) =>
    start(async () => {
      setSaid({});
      // a lost connection must not take the ticks and typed text with it
      const answer: Awaited<Answer> = await action().catch(() => ({ error: 'Could not reach the server. Check the list before trying again.' }));
      setSaid(answer);
      if (!answer.error) {
        after();
        done();
      }
    });

  /** Says in the confirm box how many of the items are not in the list right now. */
  const outOfSight = (which: AdminItem[]) => {
    const n = which.filter((i) => !view.matching.some((m) => m.id === i.id)).length;
    return n ? ` ${n} of them ${n === 1 ? 'is' : 'are'} not shown by the filters.` : '';
  };
  const bulk = (verb: string, patch: ItemPatch) => setAsk({ title: `${verb} ${items_(ids.length)}?${outOfSight(ticked)}`, label: 'Change', run: () => change(ids, patch), clear: true });
  /** `clear` empties the ticks afterwards: for the bulk button, not for one row's button. */
  const askDelete = (which: AdminItem[], clear: boolean) => {
    const owned = which.filter((i) => i.owners > 0).length;
    const kept = owned ? ` ${owned} ${owned === 1 ? 'is' : 'are'} owned by people and will be hidden instead.` : '';
    const gone = owned < which.length ? ' Deleting cannot be undone.' : '';
    setAsk({ title: `Delete ${which.length === 1 ? `“${which[0].name}”` : items_(which.length)}?${outOfSight(which)}${kept}${gone}`, label: 'Delete', run: () => remove(which.map((i) => i.id)), clear });
  };

  const save = (item: AdminItem, form: FormData) => {
    const price = String(form.get('luckyPrice') ?? '').trim();
    const patch = changedFields(item, {
      name: String(form.get('name')),
      look: String(form.get('look')),
      rarity: String(form.get('rarity')),
      active: form.get('active') === 'on',
      onWheel: form.get('onWheel') === 'on',
      luckyPrice: price === '' ? null : Number(price),
      gift: form.get('gift') === 'on',
    });
    if (Object.keys(patch).length === 0) return setEditing(null);
    // another form may have been opened while this one was saving
    run(() => change([item.id], patch), () => setEditing((open) => (open?.id === item.id ? null : open)));
  };

  return (
    <section className="my-4">
      <nav aria-label="Rarity" className="bg-card text-card-foreground mb-3 flex w-fit max-w-full flex-wrap gap-1 rounded-3xl border p-1 shadow-md">
        {(['', ...RARITIES] as const).map((r) => (
          <button key={r} type="button" aria-pressed={c.rarity === r} onClick={() => go({ rarity: r })} className={cn('cursor-pointer rounded-full px-3 py-1 text-sm font-semibold capitalize', c.rarity === r ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}>
            {r || 'All'} {view.counts[r || 'all']}
          </button>
        ))}
      </nav>

      <div className={cn(card, 'mb-3 flex flex-wrap items-center gap-2')}>
        <select aria-label="Shop" value={c.shop} onChange={(e) => go({ shop: e.target.value as ItemChoices['shop'] })} className={field}>
          <option value="">Both shops</option>
          <option value="student">Student shop</option>
          <option value="tutor">Tutor shop</option>
        </select>
        <select aria-label="Kind" value={c.kind} onChange={(e) => go({ kind: e.target.value })} className={field}>
          <option value="all">All kinds</option>
          {ITEM_KINDS.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
        </select>
        <select aria-label="Shown or hidden" value={c.shown} onChange={(e) => go({ shown: e.target.value as ItemChoices['shown'] })} className={field}>
          <option value="">Shown and hidden</option>
          <option value="shown">In the shop</option>
          <option value="hidden">Hidden</option>
        </select>
        <select aria-label="Sort" value={c.sort} onChange={(e) => go({ sort: e.target.value as Sort })} className={field}>
          {SORTS.map(([sort, label]) => <option key={sort} value={sort}>{label}</option>)}
        </select>
        <input type="search" aria-label="Search by name" placeholder="Search by name" value={c.q} onChange={(e) => go({ q: e.target.value })} className={cn(field, 'm-0 min-w-0 flex-1')} />
      </div>

      {/* stays in sight below the site header while scrolling; not on a phone, where it would cover much of the screen */}
      <div className="z-20 mb-3 sm:sticky sm:top-16">
        {/* on a phone the answer floats at the bottom, so the list stays where it was; a tap puts it away */}
        <div onClick={() => setSaid({})} className="max-sm:bg-card max-sm:fixed max-sm:right-20 max-sm:left-3 max-sm:bottom-20 max-sm:z-40 max-sm:rounded-lg max-sm:shadow-xl max-sm:empty:hidden max-sm:*:my-0">
          <ErrorBanner error={said.error} />
          {said.done && <SuccessBanner>{said.done}</SuccessBanner>}
        </div>
      <div className={cn(card, 'flex flex-wrap items-center gap-2 text-sm')}>
        <label className="m-0 flex items-center gap-1.5 font-semibold">
          <input type="checkbox" checked={allTicked} disabled={view.matching.length === 0} onChange={(e) => tick(view.matching.map((i) => i.id), e.target.checked)} />
          Select all {view.matching.length}
        </label>
        {ids.length > 0 && (
          <>
            <span role="status">
              {ids.length} selected{unseen > 0 && ` (${unseen} not shown by the filters)`}
            </span>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk('Show', { active: true })}>Show</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk('Hide', { active: false })}>Hide</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk('Put on the wheel', { onWheel: true })}>Wheel on</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk('Take off the wheel', { onWheel: false })}>Wheel off</Button>
            <span className="flex items-center gap-1">
              <select aria-label="New rarity" value={rarity} onChange={(e) => setRarity(e.target.value)} className={field}>
                {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk(`Make ${rarity} (new prices):`, { rarity })}>Set rarity</Button>
            </span>
            <span className="flex items-center gap-1">
              <input type="number" min={1} step={1} aria-label="Lucky price, empty to not sell" placeholder="not sold" value={lucky} onChange={(e) => setLucky(e.target.value)} className={cn(field, 'm-0 w-24')} />
              <Button size="sm" variant="outline" disabled={busy} onClick={() => bulk(lucky.trim() ? `Set lucky price ${lucky} on` : 'Remove from the lucky shop:', { luckyPrice: lucky.trim() ? Number(lucky) : null })}>Set lucky price</Button>
            </span>
            <Button size="sm" variant="destructive" disabled={busy} onClick={() => askDelete(ticked, true)}>Delete</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
          </>
        )}
      </div>
      </div>

      {view.rows.length === 0 && <Empty title="No item matches." />}
      <ul className="m-0 p-0">
        {view.rows.map((item) => (
          <li key={item.id} className={cn(card, 'mb-2 list-none')}>
            <div className="flex flex-wrap items-center gap-3">
              <label className="m-0 grid size-11 shrink-0 cursor-pointer place-items-center">
                <input type="checkbox" aria-label={`Select ${item.name}`} checked={selected.has(item.id)} onChange={(e) => tick([item.id], e.target.checked)} />
              </label>
              <span aria-hidden="true" className={cn('grid size-12 shrink-0 place-items-center rounded-full', item.active ? 'bg-secondary' : 'bg-muted opacity-60')}>
                {item.type === 'frame' ? (
                  <span className="bg-card block size-7 rounded-md border-4" style={frameStyle(item.look, 4)} />
                ) : (
                  <ShopArt look={item.look} className="size-8" emojiClass="text-2xl leading-none" />
                )}
              </span>
              <div className="min-w-40 flex-1">
                <p className="m-0 font-bold wrap-anywhere">{item.name}</p>
                <p className="text-muted-foreground m-0 flex flex-wrap items-center gap-x-2 text-xs">
                  <RarityTag rarity={item.rarity} />
                  <span>{item.shop} {item.type.replace('_', ' ')}</span>
                  <span>{count(item.price, 'point')}</span>
                  <span>{item.owners} {item.owners === 1 ? 'owns' : 'own'} it</span>
                  {!item.active && <strong>{item.gift ? '30-day gift' : 'Hidden'}</strong>}
                  {item.on_wheel && <span>on the wheel</span>}
                  {item.lucky_price !== null && <span>{item.lucky_price} lucky</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" aria-expanded={editing?.id === item.id} onClick={() => setEditing(editing?.id === item.id ? null : item)}>Edit</Button>
                <Button size="sm" variant="destructive" disabled={busy} onClick={() => askDelete([item], false)}>Delete</Button>
              </div>
            </div>
            {editing?.id === item.id && (
              // onSubmit, not action: the form keeps what was typed when the server refuses it
              <form onSubmit={(e) => { e.preventDefault(); save(editing, new FormData(e.currentTarget)); }} className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2 border-t pt-3 text-sm">
                <label className="m-0 grid gap-1 font-semibold">Name <input name="name" defaultValue={editing.name} maxLength={60} required className={field} /></label>
                <LookEditor type={editing.type} initial={editing.look} upload={upload} />
                <label className="m-0 grid gap-1 font-semibold">Rarity <select name="rarity" defaultValue={editing.rarity} className={field}>{RARITIES.map((r) => <option key={r} value={r}>{r} ({rarityRange(r)})</option>)}</select></label>
                <label className="m-0 flex items-center gap-1.5 pb-1.5"><input type="checkbox" name="active" defaultChecked={editing.active} /> In the shop</label>
                <label className="m-0 flex items-center gap-1.5 pb-1.5"><input type="checkbox" name="onWheel" defaultChecked={editing.on_wheel} /> On the wheel</label>
                <label className="m-0 grid gap-1 font-semibold">Lucky price <input type="number" name="luckyPrice" min={1} step={1} placeholder="not sold" defaultValue={editing.lucky_price ?? ''} className={cn(field, 'w-28')} /></label>
                {editing.type !== 'priority_booking' && (
                  <label className="m-0 flex items-center gap-1.5 pb-1.5"><input type="checkbox" name="gift" defaultChecked={editing.gift} /> 30-day gift (leaves the shop)</label>
                )}
                <Button type="submit" size="sm" disabled={busy}>Save</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <Pager base="/admin/items" page={view.page} pages={view.pages} onGo={(page) => go({ page })} />

      <ConfirmDialog open={ask !== null} onOpenChange={(open) => !open && setAsk(null)} title={ask?.title ?? ''} confirmLabel={ask?.label ?? ''} onConfirm={() => ask && run(ask.run, () => ask.clear && setSelected(new Set()))} />
    </section>
  );
}
