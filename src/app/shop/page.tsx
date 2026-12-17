import Link from 'next/link';
import { Empty } from '@/components/empty';
import { KindTabs, kindOf } from '@/components/kind-tabs';
import { ErrorBanner } from '@/components/error-banner';
import { PearlIcon } from '@/components/icons';
import { Pager } from '@/components/pager';
import { ShopFilter } from '@/components/shop-filter';
import { ShopSwitch } from '@/components/shop-switch';
import { Fish } from '@/components/ocean-scene';
import { ShopTile } from '@/components/shop-tile';
import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { balance, buy, equip, owned, searchItems, takeOff as takeOffItem, type Role } from '@/lib/shop';
import { type ShopQuery } from '@/lib/shop-view';
import { act, signedIn } from '@/lib/web';

/** An address in the shop with the given choices; empty ones are left out. */
const shopAddress = (choices: Record<string, string | undefined>) => {
  const query = new URLSearchParams(Object.entries(choices).filter((e): e is [string, string] => !!e[1]));
  return query.size ? `/shop?${query}` : '/shop';
};

export default async function Shop({ searchParams }: { searchParams: Promise<ShopQuery & { error?: string; shop?: string; student_page?: string; tutor_page?: string }> }) {
  const user = await signedIn();
  const { error, shop: askedShop, student_page, tutor_page, ...asked } = await searchParams;
  const kind = kindOf(asked.kind);
  const isTutor = user.tutorStatus === 'approved';
  const role: Role = isTutor && askedShop === 'tutor' ? 'tutor' : 'student';
  const pageOf = { student: student_page, tutor: tutor_page };
  const [mine, points, closed] = await Promise.all([owned(user.id), balance(user.id, role), shopClosed(user.id, role)]);
  const view = await searchItems(role, mine.map((o) => o.item_id), { ...asked, kind, page: pageOf[role] });
  const { q = '', rarity = '', min = '', max = '' } = asked;
  const filters = { rarity, q, min, max, sort: asked.sort };
  const withShop = isTutor ? role : undefined;
  const filtering = kind !== 'all' || !!(q || rarity || min || max);
  // each shop keeps its own page in the address, so a tutor who switches away finds the other shop where they left it
  const pages = { student_page: pageOf.student, tutor_page: pageOf.tutor };
  const shown = { shop: withShop, kind: kind === 'all' ? undefined : kind, ...filters };
  const here = shopAddress({ ...shown, ...pages, [`${role}_page`]: view.page > 1 ? String(view.page) : undefined });
  // after buying or wearing, the person comes back to the same shop, page and filters
  async function purchase(itemId: string) {
    'use server';
    await act(here, async () => buy((await requireUser()).id, itemId));
  }
  async function takeOff(itemId: string) {
    'use server';
    await act(here, async () => takeOffItem((await requireUser()).id, itemId));
  }
  async function wear(itemId: string) {
    'use server';
    await act(here, async () => equip((await requireUser()).id, itemId));
  }

  return (
    <>
      <h1>Shop</h1>
      <ErrorBanner error={error} />
      <section className="my-6">
        {/* always there for the heading order, shown only when there are two shops to tell apart */}
        <h2 className={isTutor ? 'mt-0' : 'sr-only'}>{role === 'student' ? 'Student shop' : 'Tutor shop'}</h2>
        {/* the reef: water with a few fish and bubbles */}
        <div className="sea-scene relative isolate overflow-hidden rounded-3xl bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] px-3 pt-4 pb-4 sm:px-5 sm:pb-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            {[3, 31, 66, 96].map((left, i) => (
              <span key={left} className="sea-bubble absolute bottom-10 rounded-full border border-white/60" style={{ left: `${left}%`, width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, animationDelay: `${-i * 2.1}s` }} />
            ))}
            <div className="sea-drift absolute inset-0 [animation-duration:28s]">
              <Fish className="top-5 left-[55%] w-9 -scale-x-100" colour="#ffb627" />
              <Fish className="top-10 left-[50%] w-6 -scale-x-100" colour="#ff8f73" />
            </div>
          </div>

          <p className="bg-card text-card-foreground mt-0 mb-4 flex w-fit items-center gap-2 rounded-full py-1.5 pr-5 pl-3 shadow-md">
            <PearlIcon className="size-9" />
            <span>
              <strong className="text-2xl font-extrabold">{points}</strong> points
            </span>
          </p>
          {isTutor && <ShopSwitch current={role} base={shopAddress({ kind: shown.kind, ...filters, ...pages, [`${role}_page`]: view.page > 1 ? String(view.page) : undefined })} />}
          <KindTabs base={shopAddress({ shop: withShop, ...filters })} current={kind} />
          <ShopFilter shop={role} kind={kind} values={{ q, rarity, min, max, sort: view.sort }} />
          {closed && <p className="error bg-card w-fit rounded-lg px-3 py-2">This shop is closed to you for now.</p>}
          {view.total === 0 && !filtering ? (
            <Empty title="Nothing here yet." />
          ) : view.total === 0 ? (
            <Empty title="Nothing matches.">
              <Link href={shopAddress({ shop: withShop })}>Clear the filters</Link>
            </Empty>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {view.rows.map((item) => (
                <ShopTile key={item.id} item={item} have={mine.find((o) => o.item_id === item.id)} points={points} buy={purchase} wear={wear} takeOff={takeOff} />
              ))}
            </div>
          )}
          <Pager base={shopAddress({ ...shown, ...pages, [`${role}_page`]: undefined })} param={`${role}_page`} page={view.page} pages={view.pages} />
        </div>
      </section>
    </>
  );
}
