import { kindOf } from '@/components/kind-tabs';
import { requireUser } from '@/lib/auth';
import { photoOf, removePhoto, savePhoto, usePhoto } from '@/lib/photo';
import { paged } from '@/lib/paging';
import { equip, listItems, looksFor, owned, takeOff as takeOffItem } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { Item } from '@/lib/shop';
import { ProfileView } from './view';

/** The rarest thing someone wears: it lights up their card. */
const rarest = (worn: (Item | undefined)[]): Rarity => RARITIES[Math.max(0, ...worn.map((i) => (i ? RARITIES.indexOf(i.rarity) : 0)))];

/** The address of one page of one kind of item. The buttons send both back from the browser, so they are read again here, never taken as given. */
const place = (kind: string, page: number) => `/profile?kind=${kindOf(kind)}&page=${Math.floor(Number(page)) || 1}`;
const run = (change: (userId: string) => Promise<unknown>, back = '/profile') => act(back, async () => change((await requireUser()).id));
async function wear(kind: string, page: number, itemId: string) {
  'use server';
  await run((id) => equip(id, itemId), place(kind, page));
}
async function takeOff(kind: string, page: number, itemId: string) {
  'use server';
  await run((id) => takeOffItem(id, itemId), place(kind, page));
}
async function upload(form: FormData) {
  'use server';
  const file = form.get('photo');
  await run(async (id) => savePhoto(id, file instanceof File ? Buffer.from(await file.arrayBuffer()) : Buffer.alloc(0)));
}
async function photoOn() {
  'use server';
  await run((id) => usePhoto(id, true));
}
async function photoOff() {
  'use server';
  await run((id) => usePhoto(id, false));
}
async function deletePhoto() {
  'use server';
  await run(removePhoto);
}
async function noBuy() {
  'use server';
}

export default async function Profile({ searchParams }: { searchParams: Promise<{ error?: string; kind?: string; page?: string }> }) {
  const user = await signedIn();
  const { error, kind: asked, page: askedPage } = await searchParams;
  const kind = kindOf(asked);
  const [items, mine, look, photo] = await Promise.all([listItems(), owned(user.id), looksFor([user.id]), photoOf(user.id)]);
  const have = items.filter((i) => i.type !== 'priority_booking' && mine.some((o) => o.item_id === i.id));
  const worn = Object.fromEntries(['hat', 'avatar', 'frame', 'badge'].map((type) => [type, have.find((i) => i.type === type && mine.find((o) => o.item_id === i.id)?.equipped)]));
  // 12 fills whole rows at 2, 3 and 4 columns
  const { rows: shown, page, pages } = paged(have.filter((i) => kind === 'all' || i.type === kind), askedPage, 12);

  return (
    <ProfileView
      fullName={user.fullName}
      email={user.email}
      tutor={user.tutorStatus === 'approved'}
      rarity={rarest(Object.values(worn))}
      look={look[user.id]}
      photo={photo}
      worn={worn}
      shown={shown}
      page={page}
      pages={pages}
      hasItems={have.length > 0}
      have={Object.fromEntries(mine.map((o) => [o.item_id, { equipped: o.equipped }]))}
      kind={kind}
      error={error}
      wear={wear.bind(null, kind, page)}
      takeOff={takeOff.bind(null, kind, page)}
      buy={noBuy}
      upload={upload}
      photoOn={photoOn}
      photoOff={photoOff}
      deletePhoto={deletePhoto}
    />
  );
}
