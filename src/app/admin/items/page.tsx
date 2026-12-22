import { ErrorBanner } from '@/components/error-banner';
import { AddItem } from '@/components/look-editor';
import { updateTag } from 'next/cache';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { readItemChoices, writeItemChoices } from '@/lib/items-view';
import { AdminItems } from '@/components/admin-items';
import { savePicture } from '@/lib/photo';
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

async function upload(form: FormData) {
  'use server';
  return answer('/admin/items', async () => {
    await requireOwner();
    const file = form.get('photo');
    return savePicture(file instanceof File ? Buffer.from(await file.arrayBuffer()) : Buffer.alloc(0));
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
      <AdminItems items={await adminItems()} initial={initial} change={change} remove={remove} upload={upload} />
      <h2>Add an item</h2>
      <AddItem add={add} upload={upload} types={TYPES} />
    </>
  );
}
