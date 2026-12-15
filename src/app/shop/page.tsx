import { Empty } from '@/components/empty';
import { KindTabs, kindOf } from '@/components/kind-tabs';
import { ErrorBanner } from '@/components/error-banner';
import { PearlIcon } from '@/components/icons';
import { Branch, Fish } from '@/components/ocean-scene';
import { Shell, Starfish } from '@/components/sea-strip';
import { ShopTile } from '@/components/shop-tile';
import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { balance, buy, equip, listItems, owned, takeOff as takeOffItem, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function purchase(itemId: string) {
  'use server';
  await act('/shop', async () => buy((await requireUser()).id, itemId));
}
async function takeOff(itemId: string) {
  'use server';
  await act('/shop', async () => takeOffItem((await requireUser()).id, itemId));
}
async function wear(itemId: string) {
  'use server';
  await act('/shop', async () => equip((await requireUser()).id, itemId));
}

export default async function Shop({ searchParams }: { searchParams: Promise<{ error?: string; kind?: string }> }) {
  const user = await signedIn();
  const { error, kind: asked } = await searchParams;
  const kind = kindOf(asked);
  const [items, mine] = await Promise.all([listItems(), owned(user.id)]);
  const shops: Role[] = user.tutorStatus === 'approved' ? ['student', 'tutor'] : ['student'];

  return (
    <>
      <h1>Shop</h1>
      <ErrorBanner error={error} />
      {await Promise.all(
        shops.map(async (role) => {
          const forSale = items.filter((i) => i.shop === role && (i.active || mine.some((o) => o.item_id === i.id)) && (kind === 'all' || i.type === kind));
          const [points, closed] = await Promise.all([balance(user.id, role), shopClosed(user.id, role)]);
          return (
            <section key={role} className="my-6">
              {/* always there for the heading order, shown only when there are two shops to tell apart */}
              <h2 className={shops.length > 1 ? 'mt-0' : 'sr-only'}>{role === 'student' ? 'Student shop' : 'Tutor shop'}</h2>
              {/* the reef: water, a few fish and bubbles, sand and coral underneath */}
              <div className="sea-scene relative isolate overflow-hidden rounded-3xl bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] px-3 pt-4 pb-24 sm:px-5">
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
                <KindTabs base="/shop" current={kind} />
                {closed && <p className="error bg-card w-fit rounded-lg px-3 py-2">This shop is closed to you for now.</p>}
                {forSale.length === 0 ? (
                  <Empty title="Nothing here yet." />
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {forSale.map((item) => (
                      <ShopTile
                        key={item.id}
                        item={item}
                        have={mine.find((o) => o.item_id === item.id)}
                        points={points}
                        buy={purchase}
                        wear={wear}
                        takeOff={takeOff}
                      />
                    ))}
                  </div>
                )}

                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24">
                  <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute bottom-0 h-10 w-full fill-[var(--sand)]">
                    <path d="M0 16q150-22 320-4t330 3t300-6t250 4V40H0z" />
                  </svg>
                  <Branch className="bottom-4 left-[3%] h-16" colour="#ff7a59" />
                  <Branch className="bottom-3 left-[14%] h-10" colour="#ffb627" delay="-2s" />
                  <Shell className="bottom-2 left-[34%] w-7" />
                  <Starfish className="right-[30%] bottom-2 w-7 rotate-12" />
                  <Branch className="right-[12%] bottom-3 h-11" colour="#c86bd1" delay="-1s" />
                  <Branch className="right-[3%] bottom-4 h-[4.5rem]" colour="#ff5d8f" delay="-3s" />
                </div>
              </div>
            </section>
          );
        }),
      )}
    </>
  );
}
