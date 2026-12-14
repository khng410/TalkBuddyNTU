import { Empty } from '@/components/empty';
import { ErrorBanner } from '@/components/error-banner';
import { Gull } from '@/components/gull';
import { PearlIcon } from '@/components/icons';
import { Branch, Fish } from '@/components/ocean-scene';
import { Shell, Starfish } from '@/components/sea-strip';
import { ShopArt } from '@/components/shop-art';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { pointsShort } from '@/lib/sea';
import { balance, buy, equip, listItems, owned, type Item, type Role } from '@/lib/shop';
import { cn } from '@/lib/utils';
import { act, signedIn } from '@/lib/web';

async function purchase(itemId: string) {
  'use server';
  await act('/shop', async () => buy((await requireUser()).id, itemId));
}
async function wear(itemId: string) {
  'use server';
  await act('/shop', async () => equip((await requireUser()).id, itemId));
}

/** One thing for sale, floating in its bubble above the text. The words sit on the card, so the water never dims them. */
function Tile({ item, have, points, delay }: { item: Item; have?: { equipped: boolean }; points: number; delay: number }) {
  const short = pointsShort(item.price, points);
  return (
    <div className={`bg-card text-card-foreground flex min-w-0 flex-col items-center gap-2 rounded-2xl border px-1.5 py-3 text-center sm:px-3 shadow-lg transition hover:-translate-y-1 ${have?.equipped ? 'ring-cta ring-4' : ''}`}>
      <div className="sea-float relative" style={{ animationDelay: `${-delay * 0.8}s` }}>
        {/* the bubble: a soft rim and a glint */}
        <div className="bg-secondary border-highlight relative grid size-24 place-items-center rounded-full border-2 p-2 shadow-[inset_0_-8px_16px_-6px_var(--highlight)] sm:size-28">
          <span aria-hidden="true" className="absolute top-2.5 left-4 h-2 w-5 -rotate-30 rounded-full bg-white/80 dark:bg-white/25" />
          {item.type === 'frame' ? (
            // the frame as worn, with Gió inside it
            <span className="bg-card grid place-items-center rounded-xl border-[6px] p-1" style={{ borderColor: item.look }}>
              <Gull pose="wait" className="size-12 sm:size-14" />
            </span>
          ) : (
            <ShopArt look={item.look} className="size-16 sm:size-20" />
          )}
        </div>
      </div>
      <h3 className="m-0 w-full text-base leading-snug wrap-anywhere">{item.name}</h3>
      <div className="mt-auto grid w-full justify-items-center gap-1">
        {!have && (
          <form action={purchase.bind(null, item.id)} className="m-0 justify-items-center">
            <SubmitButton look="cta" disabled={short > 0} className={cn('gap-1 px-2 sm:gap-1.5 sm:px-4', short > 0 && 'disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100')}>
              <PearlIcon className="size-5 max-[359px]:hidden sm:size-6" />
              Buy for {item.price}
              <span className="sr-only"> points</span>
            </SubmitButton>
          </form>
        )}
        {!have && short > 0 && <p className="text-muted-foreground m-0 text-xs font-medium">Need {short} more points</p>}
        {have && item.type === 'priority_booking' && <Badge variant="secondary" className="h-10 px-4 text-sm">Yours</Badge>}
        {have && item.type !== 'priority_booking' &&
          (have.equipped ? (
            <Badge className="h-10 px-4 text-sm">Wearing</Badge>
          ) : (
            <form action={wear.bind(null, item.id)} className="m-0">
              <SubmitButton look="quiet">Wear</SubmitButton>
            </form>
          ))}
      </div>
    </div>
  );
}

export default async function Shop({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { error } = await searchParams;
  const [items, mine] = await Promise.all([listItems(), owned(user.id)]);
  const shops: Role[] = user.tutorStatus === 'approved' ? ['student', 'tutor'] : ['student'];

  return (
    <>
      <h1>Shop</h1>
      <ErrorBanner error={error} />
      {await Promise.all(
        shops.map(async (role) => {
          const forSale = items.filter((i) => i.shop === role && (i.active || mine.some((o) => o.item_id === i.id)));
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
                {closed && <p className="error bg-card w-fit rounded-lg px-3 py-2">This shop is closed to you for now.</p>}
                {forSale.length === 0 ? (
                  <Empty title="Nothing here yet." />
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
                    {forSale.map((item, i) => (
                      <Tile key={item.id} item={item} have={mine.find((o) => o.item_id === item.id)} points={points} delay={i} />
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
