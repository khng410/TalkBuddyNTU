import { Disc3 } from 'lucide-react';
import Link from 'next/link';
import { ErrorBanner } from '@/components/error-banner';
import { ShopBrowser } from '@/components/shop-browser';
import { Button } from '@/components/ui/button';
import { requireUser } from '@/lib/auth';
import { activeItems, buy, equip, ownedWith, shopState, takeOff as takeOffItem, type Role } from '@/lib/shop';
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
  // two reads, in parallel: the items everyone shares (cached), and this person's own state (one database call)
  const [active, state] = await Promise.all([activeItems(), shopState(user.id)]);
  const items = ownedWith(active, state.owned);
  const shops = roles.map((role) => ({ role, ...state[role], items: items.filter((i) => i.shop === role) }));
  const initial = new URLSearchParams(Object.entries(rest).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : []))).toString();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Shop</h1>
        <Button asChild variant="outline" className="h-11 rounded-full px-4 font-semibold">
          <Link href="/wheel"><Disc3 aria-hidden="true" /> Lucky wheel</Link>
        </Button>
      </div>
      <ErrorBanner error={typeof error === 'string' ? error : undefined} />
      <ShopBrowser shops={shops} owned={state.owned.map((o) => ({ item_id: o.item_id, equipped: o.equipped }))} isTutor={isTutor} initial={initial} buy={purchase} wear={wear} takeOff={takeOff} />
    </>
  );
}
