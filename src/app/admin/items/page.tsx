import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { updateTag } from 'next/cache';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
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
          <li key={item.id}>
            <form action={change.bind(null, item.id)} className="row">
              <span>{item.look} {item.name} ({item.shop} shop, {item.type.replace('_', ' ')}) <RarityTag rarity={item.rarity} /> {item.price} points</span>
              <label>Rarity <select name="rarity" defaultValue={item.rarity}>{RARITIES.map((r) => <option key={r} value={r}>{r} ({rarityRange(r)})</option>)}</select></label>
              <label><input type="checkbox" name="active" defaultChecked={item.active} /> Available in shop</label>
              <label><input type="checkbox" name="onWheel" defaultChecked={item.on_wheel} /> On the wheel</label>
              <label>Lucky-shop price (empty: not sold) <input type="number" name="luckyPrice" min={1} step={1} defaultValue={item.lucky_price ?? ''} /></label>
              <SubmitButton>Save</SubmitButton>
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
