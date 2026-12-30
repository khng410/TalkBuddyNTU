import { getT } from '@/lib/lang-server';
import { Disc3 } from 'lucide-react';
import Link from 'next/link';
import { PageError } from '@/components/page-error';
import { ShopBrowser } from '@/components/shop-browser';
import { Button } from '@/components/ui/button';
import { activeItems, ownedWith, shopState, type Role } from '@/lib/shop';
import { signedIn } from '@/lib/web';
import { purchase, takeOff, wear } from './actions';

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getT();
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
        <h1>{t('Shop', 'Cửa hàng')}</h1>
        <Button asChild variant="outline" className="h-11 rounded-full px-4 font-semibold">
          <Link href="/wheel"><Disc3 aria-hidden="true" /> {t('Lucky wheel', 'Vòng quay may mắn')}</Link>
        </Button>
      </div>
      <PageError error={typeof error === 'string' ? error : undefined} />
      <ShopBrowser shops={shops} owned={state.owned.map((o) => ({ item_id: o.item_id, equipped: o.equipped }))} isTutor={isTutor} initial={initial} buy={purchase} wear={wear} takeOff={takeOff} />
    </>
  );
}
