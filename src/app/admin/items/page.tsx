import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { createItem, listItems, TYPES, updateItem } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function add(form: FormData) {
  'use server';
  const text = (key: string) => String(form.get(key) ?? '');
  await act('/admin/items', async () =>
    createItem((await requireOwner()).id, { shop: text('shop'), type: text('type'), name: text('name'), price: Number(text('price')), look: text('look') }),
  );
}
async function change(itemId: string, form: FormData) {
  'use server';
  await act('/admin/items', async () =>
    updateItem((await requireOwner()).id, itemId, { price: Number(form.get('price')), active: form.get('active') === 'on' }),
  );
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
              <span>{item.look} {item.name} ({item.shop} shop, {item.type.replace('_', ' ')})</span>
              <label>Price <input type="number" name="price" min={0} defaultValue={item.price} required /></label>
              <label><input type="checkbox" name="active" defaultChecked={item.active} /> Available in shop</label>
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
        <label>Price in points <input type="number" name="price" min={0} required /></label>
        <label>Look (an emoji for avatar or badge, a colour such as gold for a frame) <input name="look" maxLength={20} /></label>
        <SubmitButton>Add</SubmitButton>
      </form>
    </>
  );
}
