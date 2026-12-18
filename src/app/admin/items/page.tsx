import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { updateTag } from 'next/cache';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { ShopArt } from '@/components/shop-art';
import { RarityTag } from '@/components/shop-tile';
import { RARITIES, rarityRange } from '@/lib/rarity';
import { createItem, listItems, TYPES, updateItem } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function add(form: FormData) {
  'use server';
  const text = (key: string) => String(form.get(key) ?? '');
  await act('/admin/items', async () => {
    await createItem((await requireOwner()).id, { shop: text('shop'), type: text('type'), name: text('name'), rarity: text('rarity'), look: text('look') });
    updateTag('items'); // the shop's cached list
  });
}
const luckyPriceOf = (v: FormDataEntryValue | null) => (String(v ?? '').trim() === '' ? null : Number(v));
async function change(itemId: string, form: FormData) {
  'use server';
  await act('/admin/items', async () => {
    await updateItem((await requireOwner()).id, itemId, { rarity: String(form.get('rarity')), active: form.get('active') === 'on', onWheel: form.get('onWheel') === 'on', luckyPrice: luckyPriceOf(form.get('luckyPrice')) });
    updateTag('items'); // the shop's cached list
  });
}

export default async function Items({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await signedIn()).adminLevel !== 'owner') notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>Shop items</h1>
      <ErrorBanner error={error} />
      <ul>
        {(await listItems()).map((item) => (
          <li key={item.id} className="list-none">
            <form action={change.bind(null, item.id)} className="bg-card text-card-foreground mb-3 grid gap-3 rounded-2xl border p-3 shadow-md sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full ${item.active ? 'bg-secondary' : 'bg-muted opacity-60'}`}>
                  <ShopArt look={item.look} className="size-8" />
                </span>
                <div className="min-w-0">
                  <p className="m-0 font-bold wrap-anywhere">{item.name}</p>
                  <p className="text-muted-foreground m-0 flex flex-wrap items-center gap-x-2 text-xs">
                    <RarityTag rarity={item.rarity} /> {item.shop} shop · {item.type.replace('_', ' ')} · {item.price} points
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-x-4 gap-y-2 text-sm">
                <label className="grid gap-1 font-semibold">Rarity <select name="rarity" defaultValue={item.rarity} className="bg-background rounded-md border px-2 py-1.5">{RARITIES.map((r) => <option key={r} value={r}>{r} ({rarityRange(r)})</option>)}</select></label>
                <label className="flex items-center gap-1.5 pb-1.5"><input type="checkbox" name="active" defaultChecked={item.active} /> In the shop</label>
                <label className="flex items-center gap-1.5 pb-1.5"><input type="checkbox" name="onWheel" defaultChecked={item.on_wheel} /> On the wheel</label>
                <label className="grid gap-1 font-semibold">Lucky price <input type="number" name="luckyPrice" min={1} step={1} placeholder="not sold" defaultValue={item.lucky_price ?? ''} className="bg-background w-28 rounded-md border px-2 py-1.5" /></label>
                <SubmitButton>Save</SubmitButton>
              </div>
            </form>
          </li>
        ))}
      </ul>
      <h2>Add an item</h2>
      <form action={add}>
        <label>Shop <select name="shop"><option value="student">Student</option><option value="tutor">Tutor</option></select></label>
        <label>Kind <select name="type">{TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></label>
        <label>Name <input name="name" maxLength={60} required /></label>
        <label>Rarity (picks the price) <select name="rarity">{RARITIES.map((r) => <option key={r} value={r}>{r} ({rarityRange(r)})</option>)}</select></label>
        <label>Look (an emoji for avatar, hat or badge, a colour such as gold for a frame) <input name="look" maxLength={20} /></label>
        <SubmitButton>Add</SubmitButton>
      </form>
    </>
  );
}
