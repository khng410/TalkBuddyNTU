import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { kindOf } from '@/components/kind-tabs';
import { linkPersonal, unlinkPersonal } from '@/lib/accounts';
import { requireUser } from '@/lib/auth';
import { photoOf, removePhoto, savePhoto, usePhoto } from '@/lib/photo';
import { setRemindByEmail } from '@/lib/reminders';
import { equip, listItems, looksFor, owned, takeOff as takeOffItem } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { Item } from '@/lib/shop';
import { LinkCard } from './link-card';
import { ReminderCard } from './reminder-card';
import { StreakCard } from './streak-card';
import { ProfileView } from './view';

/** The rarest thing someone wears: it lights up their card. */
const rarest = (worn: (Item | undefined)[]): Rarity => RARITIES[Math.max(0, ...worn.map((i) => (i ? RARITIES.indexOf(i.rarity) : 0)))];

const run = (change: (userId: string) => Promise<unknown>) => act('/profile', async () => change((await requireUser()).id));
async function wear(itemId: string) {
  'use server';
  await run((id) => equip(id, itemId));
}
async function takeOff(itemId: string) {
  'use server';
  await run((id) => takeOffItem(id, itemId));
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
async function link() {
  'use server';
  const origin = (await headers()).get('origin')!;
  await run(async () => redirect(await linkPersonal(origin)));
}
async function unlink() {
  'use server';
  await run(unlinkPersonal);
}
async function remind(form: FormData) {
  'use server';
  await run((id) => setRemindByEmail(id, form.get('remind') === 'on'));
}
async function noBuy() {
  'use server';
}

export default async function Profile({ searchParams }: { searchParams: Promise<{ error?: string; kind?: string }> }) {
  const user = await signedIn();
  const { error, kind: asked } = await searchParams;
  const kind = kindOf(asked);
  const [items, mine, look, photo] = await Promise.all([listItems(), owned(user.id), looksFor([user.id]), photoOf(user.id)]);
  const have = items.filter((i) => i.type !== 'priority_booking' && mine.some((o) => o.item_id === i.id));
  const worn = Object.fromEntries(['hat', 'avatar', 'frame', 'badge'].map((type) => [type, have.find((i) => i.type === type && mine.find((o) => o.item_id === i.id)?.equipped)]));

  return (
    <ProfileView
      fullName={user.fullName}
      email={user.email}
      tutor={user.tutorStatus === 'approved'}
      rarity={rarest(Object.values(worn))}
      look={look[user.id]}
      photo={photo}
      worn={worn}
      shown={have.filter((i) => kind === 'all' || i.type === kind)}
      hasItems={have.length > 0}
      have={Object.fromEntries(mine.map((o) => [o.item_id, { equipped: o.equipped }]))}
      kind={kind}
      error={error}
      wear={wear}
      takeOff={takeOff}
      buy={noBuy}
      upload={upload}
      photoOn={photoOn}
      photoOff={photoOff}
      deletePhoto={deletePhoto}
      gift={<StreakCard days={user.streak} />}
      keep={
        <>
          <LinkCard personalEmail={user.personalEmail} link={link} unlink={unlink} />
          <ReminderCard on={user.remindByEmail} save={remind} />
        </>
      }
    />
  );
}
