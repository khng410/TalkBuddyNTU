import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { updateTag } from 'next/cache';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { readItemChoices, writeItemChoices } from '@/lib/items-view';
import { AdminItems } from '@/components/admin-items';
import { RARITIES, rarityRange } from '@/lib/rarity';
import { adminItems, changeItems, createItem, deleteItems, TYPES, type ItemPatch } from '@/lib/shop';
import { act, answer, signedIn } from '@/lib/web';

async function add(form: FormData) {
  'use server';
  const text = (key: string) => String(form.get(key) ?? '');
  // back to the list as it was filtered; only what the filters can parse is kept from the address
  const from = (await headers()).get('referer');
  const query = from ? writeItemChoices(readItemChoices(new URL(from).search)) : '';
  await act(query ? `/admin/items?${query}` : '/admin/items', async () => {
    await createItem((await requireOwner()).id, { shop: text('shop'), type: text('type'), name: text('name'), rarity: text('rarity'), look: text('look') });
    updateTag('items'); // the shop's cached list
  });
}
async function change(ids: string[], patch: ItemPatch) {
  'use server';
  return answer('/admin/items', async () => {
    const count = await changeItems((await requireOwner()).id, ids, patch);
    updateTag('items'); // the shop's cached list
    return `${count} changed`;
  });
}
async function remove(ids: string[]) {
  'use server';
  return answer('/admin/items', async () => {
    const { deleted, hidden } = await deleteItems((await requireOwner()).id, ids);
    updateTag('items');
    return `${deleted} deleted, ${hidden} hidden`;
  });
}

export default async function Items({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await signedIn()).adminLevel !== 'owner') notFound();
  const { error, ...rest } = await searchParams;
  const initial = new URLSearchParams(Object.entries(rest).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : []))).toString();
  return (
    <>
      <h1>Shop items</h1>
      <ErrorBanner error={typeof error === 'string' ? error : undefined} />
      <AdminItems items={await adminItems()} initial={initial} change={change} remove={remove} />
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
