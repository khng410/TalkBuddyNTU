import { ErrorBanner } from '@/components/error-banner';
import { ShopBrowser } from '@/components/shop-browser';
import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { activeItems, balance, buy, equip, owned, ownedWith, takeOff as takeOffItem, type Role } from '@/lib/shop';
import { readChoices, writeChoices } from '@/lib/shop-view';
import { act, signedIn } from '@/lib/web';

/**
 * Where the person goes back to after buying or wearing. The browser sends its choices as text; the address is built here from what
 * that text parses to, never taken as given, so it can only ever be /shop?... with the shop's own keys.
 */
async function backTo(choices: string) {
  const isTutor = (await requireUser()).tutorStatus === 'approved';
  const query = writeChoices(readChoices(choices, isTutor), isTutor);
  return query ? `/shop?${query}` : '/shop';
}
async function purchase(choices: string, itemId: string) {
  'use server';
  await act(await backTo(choices), async () => buy((await requireUser()).id, itemId));
}
async function takeOff(choices: string, itemId: string) {
  'use server';
  await act(await backTo(choices), async () => takeOffItem((await requireUser()).id, itemId));
}
async function wear(choices: string, itemId: string) {
  'use server';
  await act(await backTo(choices), async () => equip((await requireUser()).id, itemId));
}

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await signedIn();
  const { error, ...rest } = await searchParams;
  const isTutor = user.tutorStatus === 'approved';
  const roles: Role[] = isTutor ? ['student', 'tutor'] : ['student'];
  const [active, mine, states] = await Promise.all([
    activeItems(),
    owned(user.id),
    Promise.all(roles.map(async (role) => ({ role, points: await balance(user.id, role), closed: await shopClosed(user.id, role) }))),
  ]);
  const items = ownedWith(active, mine);
  const shops = states.map((s) => ({ ...s, items: items.filter((i) => i.shop === s.role) }));
  const initial = new URLSearchParams(Object.entries(rest).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : []))).toString();

  return (
    <>
      <h1>Shop</h1>
      <ErrorBanner error={typeof error === 'string' ? error : undefined} />
      <ShopBrowser shops={shops} owned={mine.map((o) => ({ item_id: o.item_id, equipped: o.equipped }))} isTutor={isTutor} initial={initial} buy={purchase} wear={wear} takeOff={takeOff} />
    </>
  );
}
