import { Empty } from '@/components/empty';
import { ErrorBanner } from '@/components/error-banner';
import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { balance, buy, equip, listItems, owned, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function purchase(itemId: string) {
  'use server';
  await act('/shop', async () => buy((await requireUser()).id, itemId));
}
async function wear(itemId: string) {
  'use server';
  await act('/shop', async () => equip((await requireUser()).id, itemId));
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
          return (
            <Section key={role} title={role === 'student' ? 'Student shop' : 'Tutor shop'}>
              <p className="bg-secondary text-secondary-foreground inline-block rounded-full px-4 py-1.5 font-bold">{await balance(user.id, role)} points</p>
              {(await shopClosed(user.id, role)) && <p className="error">This shop is closed to you for now.</p>}
              {forSale.length === 0 && <Empty title="Nothing here yet." />}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {forSale.map((item) => {
                  const have = mine.find((o) => o.item_id === item.id);
                  return (
                    <div key={item.id} className="grid justify-items-center gap-2 rounded-xl border p-4 text-center transition hover:-translate-y-1 hover:shadow-md">
                      {item.type === 'frame' ? (
                        <span className="my-2" style={{ border: `2px solid ${item.look}`, borderRadius: 6, padding: '0 0.3rem' }}>{item.name}</span>
                      ) : (
                        <>
                          <span className="text-4xl">{item.look}</span>
                          <span className="font-semibold">{item.name}</span>
                        </>
                      )}
                      {!have && <form action={purchase.bind(null, item.id)}><SubmitButton look="cta">Buy for {item.price}</SubmitButton></form>}
                      {have && item.type === 'priority_booking' && <Badge variant="secondary">Yours</Badge>}
                      {have && item.type !== 'priority_booking' &&
                        (have.equipped ? <Badge>Wearing</Badge> : <form action={wear.bind(null, item.id)}><SubmitButton look="quiet">Wear</SubmitButton></form>)}
                    </div>
                  );
                })}
              </div>
            </Section>
          );
        }),
      )}
    </>
  );
}
